import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'

// Content keys let a release reuse unchanged pictures and recordings offline.
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 20)
const manifest = {}
for (const item of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!item.isFile() || item.name === 'sw.js') continue
  const file = (item.parentPath + '/' + item.name).replaceAll('\\', '/').slice(5)
  manifest[file] = digest(await readFile('dist/' + file))
}
const worker = await readFile('src/offline-worker.js', 'utf8')
await writeFile('dist/sw.js', 'const revisions = ' + JSON.stringify(manifest) + '\n' + worker)
