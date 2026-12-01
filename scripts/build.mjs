#!/usr/bin/env node
/** Build the two DSH entry points from this checkout with the locked toolchain. */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'rolldown'

const root = fileURLToPath(new URL('../', import.meta.url))
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
const src = join(root, 'src')
const lib = join(root, 'lib')
const clientDir = join(src, 'client')
const hash = createHash('sha256')
for (const file of (await readdir(clientDir)).filter(file => /\.tsx?$/.test(file)).sort()) {
  hash.update(file).update('\0').update(await readFile(join(clientDir, file)))
}
const buildId = hash.digest('hex').slice(0, 8)

await rm(lib, { recursive: true, force: true })
await mkdir(lib, { recursive: true })
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc')
for (const project of ['tsconfig.build.json', 'tsconfig.client.json']) {
  execFileSync(process.execPath, [tsc, '-p', project], { cwd: root, stdio: 'inherit' })
}

// Only the plugin source is bundled. DSH supplies the allowed external modules.
const hostModules = ['node:crypto', 'node:fs', 'node:fs/promises', 'node:os', 'node:path', '@deepseek-ai/schemastery']
const clientModules = ['react', 'react/jsx-runtime', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives']
async function bundle(entry, platform, external, transform) {
  const { output } = await build({
    input: join(src, entry),
    platform,
    external,
    transform,
    write: false,
    output: { format: platform === 'node' ? 'esm' : 'cjs' },
  })
  const [chunk] = output
  if (output.length !== 1 || chunk?.type !== 'chunk') throw new Error('expected one plugin entry')
  for (const id of chunk.moduleIds) {
    // Rolldown may emit virtual Oxc helpers when lowering client syntax.
    if (id === 'rolldown:runtime' || id === '\0rolldown/runtime' || id.startsWith('\0@oxc-project+runtime@')) continue
    const path = relative(src, id)
    if (isAbsolute(path) || path === '..' || path.startsWith(`..${sep}`)) {
      throw new Error(`unexpected bundled module: ${id}`)
    }
  }
  if (chunk.dynamicImports.length || chunk.imports.some(id => !external.includes(id))) {
    throw new Error(`unexpected runtime import in ${entry}`)
  }
  return chunk.code
}

const host = await bundle('index.ts', 'node', hostModules, { target: 'es2024' })
await writeFile(join(lib, 'index.js'), host)

const client = await bundle('client/index.ts', 'browser', clientModules, {
  target: 'es2020',
  jsx: 'react-jsx',
  define: {
    __DSH_REWIND_VERSION__: JSON.stringify(pkg.version),
    __DSH_REWIND_BUILD__: JSON.stringify(buildId),
  },
})
await writeFile(join(lib, 'client.js'), [
  '/* Generated from src/client by scripts/build.mjs. */',
  'window.__ModuleLoader__.load({',
  `  id: ${JSON.stringify(pkg.name)},`,
  '  factory: (require) => {',
  '    const module = { exports: {} };',
  '    const exports = module.exports;',
  client,
  '    return module.exports;',
  '  }',
  '});',
  '',
].join('\n'))
console.log('Built the host, client and type declarations in lib/.')
