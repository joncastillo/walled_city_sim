// node tools/visual-review/blind-server.mjs <packet-folder> [port]
// One reusable review page for scenes, objects, faces, lighting and motion.
// Packet: <folder>/blind/<pair>/X.(png|jpg|webp|mp4|webm) and Y.*, optional reference.* per pair or in blind/,
// optional <folder>/refs/* shared references, optional blind/review.json {"questions": [...]}.
// Serves only blind/ and refs/ on 127.0.0.1, so the key, raw images and notes stay hidden.
// Writes feedback-draft.json (autosave), feedback.json (quick comments) and review-answers.json (full review) into the folder.
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve, extname, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const folder = resolve(process.argv[2] || '.'), port = Number(process.argv[3] || 5311)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm' }
const media = /\.(png|jpe?g|webp|mp4|webm)$/i
const pick = (dir, stem) => existsSync(dir) ? readdirSync(dir).find(f => f.replace(/\.[^.]+$/, '') === stem && media.test(f)) : undefined

function manifest() {
  const blind = join(folder, 'blind')
  const pairs = readdirSync(blind, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort().map(id => {
    const dir = join(blind, id), a = pick(dir, 'X'), b = pick(dir, 'Y'), r = pick(dir, 'reference')
    return a && b ? { id, title: id, A: 'blind/' + id + '/' + a, B: 'blind/' + id + '/' + b, reference: r ? 'blind/' + id + '/' + r : null } : null
  }).filter(Boolean)
  const gref = pick(blind, 'reference'), refs = existsSync(join(folder, 'refs')) ? readdirSync(join(folder, 'refs')).filter(f => media.test(f)).sort().map(f => ({ name: f, file: 'refs/' + f })) : []
  let questions = ['Scale and proportion', 'Material and surface', 'Light and shadow', 'Wear and variation', 'No visible artefacts']
  try { const q = JSON.parse(readFileSync(join(blind, 'review.json'), 'utf8')).questions; if (Array.isArray(q) && q.length) questions = q.map(x => typeof x === 'string' ? x : x.text || x.question || x.id) } catch {}
  return { title: 'Review: ' + basename(folder), packet: basename(folder), pairs, refs, reference: gref ? 'blind/' + gref : null, questions }
}

createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0])
  if (req.method === 'POST') {
    const name = { '/draft': 'feedback-draft.json', '/export/quick': 'feedback.json', '/export/full': 'review-answers.json' }[url]
    if (!name) { res.statusCode = 404; return res.end('no') }
    let body = ''
    req.on('data', c => { body += c; if (body.length > 5e6) req.destroy() })
    req.on('end', () => { try { JSON.parse(body); writeFileSync(join(folder, name), body); res.end('ok') } catch { res.statusCode = 400; res.end('bad') } })
    return
  }
  const send = (file, type) => { res.setHeader('content-type', type); res.end(readFileSync(file)) }
  if (url === '/' || url === '/index.html') return send(join(here, 'viewer.html'), types['.html'])
  if (url === '/viewer.js' || url === '/viewer.css') return send(join(here, url.slice(1)), types[extname(url)])
  if (url === '/manifest.json') { try { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(manifest())) } catch (e) { res.statusCode = 500; return res.end(String(e.message)) } }
  const m = url.match(/^\/files\/((?:blind|refs)\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)?)$/)
  const file = m && join(folder, m[1])
  if (!file || m[1].includes('..') || !existsSync(file) || !statSync(file).isFile() || !media.test(file)) { res.statusCode = 404; return res.end('not found') }
  const size = statSync(file).size, range = req.headers.range
  res.setHeader('content-type', types[extname(file).toLowerCase()] || 'application/octet-stream'); res.setHeader('accept-ranges', 'bytes')
  if (range) { const [s, e] = range.replace('bytes=', '').split('-'), start = +s, end = e ? +e : size - 1; res.statusCode = 206; res.setHeader('content-range', 'bytes ' + start + '-' + end + '/' + size); res.setHeader('content-length', end - start + 1); return res.end(readFileSync(file).subarray(start, end + 1)) }
  res.end(readFileSync(file))
}).listen(port, '127.0.0.1', () => console.log('review at http://127.0.0.1:' + port + '/'))
