// node tools/visual-review/blind-server.mjs <packet-folder> [port]
// One reusable review page for scenes, objects, faces, lighting and motion.
// Packet: <folder>/blind/<pair>/X.(png|jpg|webp|mp4|webm) and Y.*, optional reference.* per pair or in blind/,
// optional <folder>/refs/* shared references, optional blind/review.json {"questions": [...]}.
// Serves only blind/ and refs/ on 127.0.0.1, so the key, raw images and notes stay hidden.
// Writes feedback-draft.json (autosave), feedback.json (quick comments) and review-answers.json (full review) into the folder.
import { createServer } from 'node:http'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { inbox, storeJSON } from './feedback.mjs'
import { join, resolve, extname, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const folder = resolve(process.argv[2] || '.'), port = Number(process.argv[3] || 5311)
const box = inbox(folder)
const packetId = createHash('sha256').update(folder).digest('hex')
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
  // review.py uses one random assignment across all frames in a flat folder.
  if (!pairs.length) {
    for (const a of readdirSync(blind).sort()) {
      if (!a.startsWith('A-') || !media.test(a)) continue
      const b = 'B-' + a.slice(2)
      if (!existsSync(join(blind, b))) continue
      const id = a.slice(2, -extname(a).length)
      pairs.push({ id, title: id, A: 'blind/' + a, B: 'blind/' + b })
    }
  }
  const target = pick(blind, 'target')
  if (target) refs.unshift({ name: 'Likeness target', file: 'blind/' + target })
  let criteria
  const rubric = join(blind, 'review.json')
  if (existsSync(rubric)) {
    const config = JSON.parse(readFileSync(rubric, 'utf8'))
    if (config.questions?.length) questions = config.questions.map(x => typeof x === 'string' ? x : x.text || x.question || x.id)
    if (config.criteria) {
      criteria = Object.keys(config.criteria)
      questions = criteria.map(key => config.criteria[key].question)
    }
  }
  return { title: 'Review: ' + basename(folder), packet: basename(folder), packetId, pairs, refs, reference: gref ? 'blind/' + gref : null, questions, criteria }
}

createServer((req, res) => {
  const url = (req.url || '/').split('?')[0]
  res.setHeader('Cache-Control', 'no-store')
  const host = '127.0.0.1:' + req.socket.localPort
  if (req.headers.host !== host || (req.method === 'POST' && req.headers.origin !== 'http://' + host)) {
    res.statusCode = 403
    return res.end('Local review only')
  }
  if (req.method === 'GET' && url === '/status') return res.end(JSON.stringify(box.status()))
  if (req.method === 'POST') {
    const name = { '/draft': 'feedback-draft.json', '/export/quick': 'feedback.json', '/export/full': 'review-answers.json' }[url]
    if (!name) { res.statusCode = 404; return res.end('no') }
    req.setEncoding('utf8')
    let body = ''
    req.on('data', c => { body += c; if (body.length > 5e6) req.destroy() })
    req.on('end', () => {
      try {
        const data = JSON.parse(body)
        if (req.headers['x-review-packet'] !== packetId) {
          res.statusCode = 409
          return res.end('Packet changed')
        }
        storeJSON(join(folder, name), data)
        let revision
        if (url === '/draft' && data.mode === 'quick') {
          const pairs = Object.entries(data.state.pairs).map(([id, s]) =>
            ({ id, vote: s.vote, unlike: s.unlike, notes: s.notes }))
          revision = box.save(basename(folder), pairs)
        }
        res.end(JSON.stringify({ revision }))
      } catch {
        res.statusCode = 400
        res.end('Could not save')
      }
    })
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
}).listen(port, '127.0.0.1', function () {
  console.log('review at http://127.0.0.1:' + this.address().port + '/')
})
