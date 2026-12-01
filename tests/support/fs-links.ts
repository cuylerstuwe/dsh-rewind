import { mkdtemp, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Windows file symlinks require Developer Mode or the symlink privilege. */
export async function canCreateFileSymlinks(): Promise<boolean> {
  if (process.platform !== 'win32') return true
  const dir = await mkdtemp(join(tmpdir(), 'rewind-link-check-'))
  try {
    await symlink(join(dir, 'target'), join(dir, 'link'), 'file')
    return true
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'EPERM' || code === 'EACCES') return false
    throw error
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
