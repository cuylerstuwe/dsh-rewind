/**
 * Filesystem primitives for the checkpoint store.
 *
 * Atomic file writes, streaming comparisons, location pins and file type checks
 * used by the checkpoint store.
 *
 * @module dsh-rewind/snapshot-fs
 */

import { randomUUID } from 'node:crypto'
import { constants, type Stats } from 'node:fs'
import { lstat, open, readdir, realpath, rename, rm, type FileHandle } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'

const CHUNK_BYTES = 64 * 1024

/** True for a missing filesystem entry. */
export function isEnoent(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT'
}

/** Reject redirected store members, including Windows directory junctions. */
export async function checkStoreDirectory(path: string): Promise<void> {
  const info = await lstat(path).catch(error => {
    if (!isEnoent(error)) throw error
  })
  if (info && !info.isDirectory()) throw new Error('snapshot store requires a real directory')
}

/** Validate the opened object as well as the name. Never open a known special file. */
async function openRegular(path: string): Promise<FileHandle> {
  const named = await lstat(path)
  if (!named.isFile() || named.nlink !== 1) throw new Error('expected a single regular file')
  const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
  const handle = await open(path, flags)
  try {
    const actual = await handle.stat()
    if (!actual.isFile() || actual.nlink !== 1 || actual.dev !== named.dev || actual.ino !== named.ino) {
      throw new Error('file changed while opening')
    }
    return handle
  } catch (error) {
    await handle.close()
    throw error
  }
}

export async function readStoreText(path: string, maxBytes?: number): Promise<string> {
  const handle = await openRegular(path)
  try {
    if (maxBytes === undefined) return await handle.readFile('utf8')
    const buffer = Buffer.alloc(maxBytes + 1)
    let length = 0
    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length)
      if (bytesRead === 0) return buffer.toString('utf8', 0, length)
      length += bytesRead
    }
    throw new Error('snapshot metadata is too large')
  } finally {
    await handle.close()
  }
}

/** Streaming byte equality of two regular files. */
export async function sameFileBytes(aPath: string, bPath: string): Promise<boolean> {
  const a = await openRegular(aPath)
  try {
    const b = await openRegular(bPath)
    try {
      const [sa, sb] = await Promise.all([a.stat(), b.stat()])
      if (sa.size !== sb.size) return false
      const left = Buffer.allocUnsafe(CHUNK_BYTES)
      const right = Buffer.allocUnsafe(CHUNK_BYTES)
      for (let offset = 0; offset < sa.size;) {
        const length = Math.min(CHUNK_BYTES, sa.size - offset)
        const [ra, rb] = await Promise.all([a.read(left, 0, length, offset), b.read(right, 0, length, offset)])
        if (!ra.bytesRead || ra.bytesRead !== rb.bytesRead) return false
        if (!left.subarray(0, ra.bytesRead).equals(right.subarray(0, rb.bytesRead))) return false
        offset += ra.bytesRead
      }
      return (await a.stat()).size === sa.size && (await b.stat()).size === sb.size
    } finally {
      await b.close()
    }
  } finally {
    await a.close()
  }
}

// Windows may require its read-only attribute to be cleared before replacement.
// Change that attribute through a verified handle and roll it back if the rename fails.
async function replaceFile(temp: string, target: string): Promise<void> {
  try {
    await rename(temp, target)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (process.platform !== 'win32' || (code !== 'EPERM' && code !== 'EACCES')) throw error
    const previous = await openRegular(target)
    let original: Stats
    try {
      original = await previous.stat()
      if (original.mode & 0o200) throw error
      await previous.chmod(original.mode | 0o200)
    } finally {
      // On Windows even this read handle can prevent the destination rename.
      await previous.close()
    }
    try {
      await rename(temp, target)
    } catch (retryError) {
      const current = await openRegular(target)
      try {
        const info = await current.stat()
        if (info.dev === original.dev && info.ino === original.ino) await current.chmod(original.mode)
      } finally {
        await current.close()
      }
      throw retryError
    }
  }
}

/** Write through a fresh owner-only sibling and remove only the file we created. */
async function writeAtomic<T>(path: string, populate: (file: FileHandle) => Promise<T>): Promise<T> {
  const temp = join(dirname(path), `.dsh-rewind-${randomUUID()}.tmp`)
  const file = await open(temp, 'wx', 0o600)
  try {
    let result: T
    try {
      result = await populate(file)
    } finally {
      await file.close()
    }
    await replaceFile(temp, path)
    return result
  } catch (error) {
    await rm(temp, { force: true })
    throw error
  }
}

export async function writeJsonAtomic(path: string, data: unknown): Promise<void> {
  await writeAtomic(path, file => file.writeFile(JSON.stringify(data), 'utf8'))
}

/** Copy from a pinned descriptor, enforcing the size bound throughout the copy. */
export async function copyRegularAtomic(
  source: string, dest: string,
  options: { maxBytes?: number; expectedSize?: number; mode?: number; beforeRename?: () => Promise<void> },
): Promise<number> {
  const input = await openRegular(source)
  try {
    const { size } = await input.stat()
    if ((options.maxBytes !== undefined && options.maxBytes > 0 && size > options.maxBytes)
      || (options.expectedSize !== undefined && size !== options.expectedSize)) throw new Error('unexpected file size')
    return await writeAtomic(dest, async output => {
      const buffer = Buffer.allocUnsafe(Math.min(CHUNK_BYTES, size))
      let copied = 0
      while (copied < size) {
        const { bytesRead } = await input.read(buffer, 0, Math.min(buffer.length, size - copied), null)
        if (!bytesRead) throw new Error('file was truncated during copy')
        await output.writeFile(buffer.subarray(0, bytesRead))
        copied += bytesRead
      }
      if ((await input.stat()).size !== size) throw new Error('file changed size during copy')
      await options.beforeRename?.()
      if (options.mode !== undefined) await output.chmod(options.mode & 0o777)
      return copied
    })
  } finally {
    await input.close()
  }
}

/**
 * True when the path is not a single regular file: a symlink, a hard link
 * (`nlink > 1`), a directory, a FIFO or a device. None is ever written,
 * created or read through on restore — a symlink redirects the operation, a
 * hard link clobbers every other name of the inode (e.g. pnpm-installed
 * files), and a FIFO or device either blocks the read or streams forever.
 */
export async function isUnsafeTarget(path: string): Promise<boolean> {
  try {
    const st = await lstat(path)
    // A symlink is not a regular file under lstat, so the first test covers it.
    return !st.isFile() || st.nlink > 1
  } catch (error) {
    // An absent final component is safe to create; an undecidable probe is not.
    return !isEnoent(error)
  }
}

/**
 * The nearest ancestor of `dir` (inclusive) that exists on disk, or undefined
 * when even the root is gone. Used to decide whether a MISSING parent chain can
 * be recreated safely (see {@link parentStillMatches}).
 */
async function nearestExistingAncestor(dir: string): Promise<string | undefined> {
  let current = dir
  for (;;) {
    const st = await lstat(current).catch(() => undefined)
    if (st !== undefined) return current
    const parent = dirname(current)
    if (parent === current) return undefined
    current = parent
  }
}

/**
 * Where `path`'s directory resolved when the row was captured — the location
 * pin. A directory that does not exist (or does not exist any more) pins where
 * it WOULD resolve: the `realpath` of its nearest surviving ancestor plus the
 * missing segments. A link created there later therefore cannot pass as the
 * same location. Undefined only when nothing at all resolves.
 */
export async function locationPin(path: string): Promise<string | undefined> {
  const dir = dirname(path)
  try {
    return await realpath(dir)
  } catch (error) {
    if (!isEnoent(error)) return undefined
  }
  const ancestor = await nearestExistingAncestor(dir)
  if (ancestor === undefined) return undefined
  try {
    return join(await realpath(ancestor), relative(ancestor, dir))
  } catch {
    return undefined
  }
}

export async function parentStillMatches(path: string, recorded: string | undefined): Promise<boolean> {
  return recorded !== undefined && await locationPin(path) === recorded
}

/**
 * Walk one directory tree and compute the total size (regular files only) and
 * the newest stamp (max `lstat.mtimeMs` over every member, directories
 * included). `lstat` never follows a symlink, so a hostile symlink inside the
 * store cannot escape the root or inflate the measurement; a symlink is
 * counted as one file's own metadata and not descended into. Atomic-write
 * temp leftovers are skipped; every other member (including legacy snapshot
 * members) counts toward the session's footprint and activity.
 */
export async function dirSizeAndLastActive(dir: string): Promise<{ size: number; lastActiveMs: number }> {
  let size = 0
  let lastActiveMs = 0
  const visit = async (current: string): Promise<void> => {
    let st: Stats
    try {
      st = await lstat(current)
    } catch {
      return // already gone or unreadable: skip
    }
    if (st.mtimeMs > lastActiveMs) lastActiveMs = st.mtimeMs
    if (!st.isDirectory()) {
      size += st.size
      return
    }
    let names: string[]
    try {
      names = await readdir(current)
    } catch {
      return
    }
    for (const name of names) {
      if (name.endsWith('.tmp')) continue
      await visit(join(current, name))
    }
  }
  await visit(dir)
  return { size, lastActiveMs }
}
