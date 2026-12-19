// node tools/visual-review/blind-server.mjs <folder> [port]
// Serves <folder>/review.html, blind/ and refs/ on 127.0.0.1 only, and writes every click to <folder>/verdict.json.
// Nothing else in the folder is served, so key.json, raw/ and issues.md stay hidden from the page.
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve, extname } from 'node:path'
const folder = resolve(process.argv[2] || '.'), port = Number(process.argv[3] || 5311)
const types = { '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' }
createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0])
  if (req.method === 'POST' && url === '/save') {
    let body = ''
    req.on('data', c => { body += c; if (body.length > 1e6) req.destroy() })
    req.on('end', () => { try { JSON.parse(body); writeFileSync(join(folder, 'verdict.json'), body); res.end('ok') } catch { res.statusCode = 400; res.end('bad') } })
    return
  }
  const path = url === '/' ? '/review.html' : url
  const allowed = path === '/review.html' || /^\/(blind|refs)\/[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)?$/.test(path)
  const file = join(folder, path)
  if (!allowed || path.includes('..') || !existsSync(file)) { res.statusCode = 404; res.end('not found'); return }
  res.setHeader('content-type', types[extname(file)] || 'application/octet-stream')
  res.end(readFileSync(file))
}).listen(port, '127.0.0.1', () => console.log('review at http://127.0.0.1:' + port + '/'))
