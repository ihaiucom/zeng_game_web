import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'

// Content keys let a release reuse unchanged pictures and recordings offline.
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 20)
const manifest = {}
for (const item of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!item.isFile() || ['sw.js', 'latest.html', 'release.json'].includes(item.name)) continue
  const file = (item.parentPath + '/' + item.name).replaceAll('\\', '/').slice(5)
  manifest[file] = digest(await readFile('dist/' + file))
}
const worker = await readFile('src/offline-worker.js', 'utf8')
const version = digest(JSON.stringify(Object.entries(manifest).sort()) + worker).slice(0, 10)
const page = (await readFile('dist/index.html', 'utf8')).replace(
  'data-release="dev"',
  `data-release="${version}"`,
)
manifest['index.html'] = digest(page)
// These two network-only URLs are intentionally outside the offline manifest.
// latest.html also lets a browser with a pre-update worker open the new shell.
await writeFile('dist/latest.html', page)
await writeFile('dist/release.json', JSON.stringify({ version }))
await writeFile('dist/index.html', page)
await writeFile(
  'dist/sw.js',
  `const release = '${version}'\nconst revisions = ${JSON.stringify(manifest)}\n` + worker,
)
