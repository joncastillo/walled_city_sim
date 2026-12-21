// Existing Git hooks call this path. A project can supply its own publisher.
import { existsSync } from 'node:fs'

const publisher = new URL('../tools-project/publish.mjs', import.meta.url)
if (existsSync(publisher)) await import(publisher.href)
