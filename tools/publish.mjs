// Existing Git hooks call this path. A project can supply its own publisher.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const project = new URL('../project/', import.meta.url)
const publisher = new URL('tools/publish.mjs', project)
if (existsSync(publisher)) {
  process.chdir(fileURLToPath(project))
  await import(publisher.href)
} else {
  const legacy = new URL('../tools/publish.mjs', import.meta.url)
  if (existsSync(legacy)) await import(legacy.href)
}
