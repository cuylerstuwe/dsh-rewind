/** Build a committed checkout, validate it and install its tarball through DSH. */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, realpath, rename, rm } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const { values: { profile, update } } = parseArgs({ options: {
  profile: { type: 'string', default: 'web' },
  update: { type: 'boolean', default: false },
} })
if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(profile)) throw new Error('Invalid DSH profile name.')
const npm = process.env.npm_execpath
if (!npm) throw new Error('Run this command through npm run install:profile.')
const checkout = fileURLToPath(new URL('../', import.meta.url))
const git = (...args) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8', windowsHide: true }).trim()
const run = (program, args, cwd, env = process.env) =>
  execFileSync(program, args, { cwd, env, stdio: 'inherit', windowsHide: true })

if (git('status', '--porcelain')) throw new Error('Commit or move local changes before installing.')
if (update) {
  const origin = git('remote', 'get-url', 'origin')
  if (!/^(?:https:\/\/github\.com\/|git@github\.com:)cuylerstuwe\/dsh-rewind(?:\.git)?$/i.test(origin)) {
    throw new Error('Updating requires the cuylerstuwe/dsh-rewind origin.')
  }
  if (git('branch', '--show-current') !== 'main') throw new Error('Check out main before updating.')
  git('fetch', '--no-tags', 'origin', 'main')
  const head = git('rev-parse', 'FETCH_HEAD')
  git('merge-base', '--is-ancestor', 'HEAD', head)
  git('merge', '--ff-only', head)
}
const revision = git('rev-parse', 'HEAD')
const dataHome = process.platform === 'win32' ? process.env.LOCALAPPDATA : process.env.XDG_DATA_HOME
const cache = join(dataHome || join(homedir(), '.local', 'share'), 'dsh-rewind')
await mkdir(cache, { recursive: true })
const cacheRoot = await realpath(cache)
const stage = await mkdtemp(join(cacheRoot, 'build-'))
try {
  // Each invocation checks and packs the same revision in its own clean directory.
  const source = join(stage, 'source')
  run('git', ['clone', '--quiet', '--no-local', '--no-checkout', '--no-tags', checkout, source], stage)
  run('git', ['checkout', '--quiet', '--detach', revision], source)
  const { name, version } = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'))
  if (name !== 'dsh-rewind-plugin' || !/^[0-9A-Za-z.+-]+$/.test(version)) throw new Error('Unexpected package manifest.')
  run(process.execPath, [npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund'], source)
  run(process.execPath, [npm, 'run', 'check'], source)
  run(process.execPath, [npm, 'pack', '--ignore-scripts', '--silent', '--pack-destination', stage], source)

  const filename = name + '-' + version + '.tgz'
  const packed = join(stage, filename)
  const digest = data => createHash('sha256').update(data).digest('hex')
  const hash = digest(await readFile(packed))
  const dir = join(cacheRoot, 'packages', hash)
  await mkdir(dir, { recursive: true })
  const archive = join(dir, filename)
  try {
    if (digest(await readFile(archive)) !== hash) throw new Error('Cached tarball failed its integrity check.')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    await rename(packed, archive)
  }

  if (process.platform === 'win32') {
    // The Windows launcher is a .cmd. Pass data separately from the fixed command.
    run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      '& dsh.cmd plugin --profile $env:REWIND_INSTALL_PROFILE add --offline --ignore-scripts $env:REWIND_INSTALL_ARCHIVE; exit $LASTEXITCODE'],
    checkout, { ...process.env, REWIND_INSTALL_PROFILE: profile, REWIND_INSTALL_ARCHIVE: archive })
  } else {
    run('dsh', ['plugin', '--profile', profile, 'add', '--offline', '--ignore-scripts', archive], checkout)
  }
  console.log('Installed ' + name + ' ' + version + ' from ' + revision + ' in DSH profile ' + profile + '.')
} finally {
  const ownedStage = await realpath(stage)
  if (ownedStage !== stage || dirname(ownedStage) !== cacheRoot) throw new Error('Unexpected build directory.')
  await rm(ownedStage, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 })
}
