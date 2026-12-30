import test from 'node:test'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { NOTES } from '../progress/site-notes.js'
import worker from './site-worker.js'
import { readFileSync } from 'node:fs'

test('the website serves every narrated scene and its photos independently of the simulation', async () => {
  const guide = name => readFileSync(new URL('../progress/how-to-help.' + name, import.meta.url), 'utf8')
  const scenes = JSON.parse(guide('json')), html = guide('html')
  assert.deepEqual([...html.matchAll(/data-scene="([a-z-]+)"/g)].map(match => match[1]), scenes.map(row => row.id))
  const files = [...scenes.map(row => row.id + '.mp3'), 'shelf-1.jpg', 'shelf-2.jpg', 'shelf-3.jpg']
  for (const file of files) {
    assert.ok(readFileSync(new URL('../public/help-film/' + file, import.meta.url)).length > 1000)
    const path = '/help-film/' + file
    const response = await worker.fetch(new Request('https://example.test' + path + '?v=20261229'), {
      ASSETS: { fetch: request => new Response(new URL(request.url).pathname) },
      GAME: { fetch: () => assert.fail('Guide request escaped to the simulation') },
    })
    assert.equal(await response.text(), path)
  }
})

test('developer notes and public updates describe the project without addressing the reader', async () => {
  const log = await readFile(new URL('../progress/index.html', import.meta.url), 'utf8')
  const notes = [...log.matchAll(/<article\b[^>]*\bdata-note-date="([^"]+)"[^>]*>([\s\S]*?)<\/article>/gi)]
  assert.ok(notes.length > 0)
  const directAddress = /\byou(?:r|rs|rself|rselves)?\b/i
  for (const [, date, body] of notes) assert.doesNotMatch(body, directAddress, date)
  for (const { title, words } of NOTES) assert.doesNotMatch(title + ' ' + words, directAddress, title)
})

test('chapter films support the initial byte probe, a seek and end-of-file ranges', async t => {
  // Cloudflare provides this stream in production. Check its length contract in Node.
  if (!globalThis.FixedLengthStream) {
    globalThis.FixedLengthStream = class extends TransformStream {
      constructor(expected) {
        let written = 0
        super({
          transform(chunk, controller) { written += chunk.byteLength; controller.enqueue(chunk) },
          flush() { assert.equal(written, expected) },
        })
      }
    }
    t.after(() => { delete globalThis.FixedLengthStream })
  }
  const path = '/site-assets/kwc-match-abc123.mp4'
  const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7])
  const env = {
    ASSETS: { fetch: request => {
      if (new URL(request.url).pathname === '/site-video-sizes.json') return Response.json({ [path]: bytes.length })
      assert.equal(request.headers.has('range'), false)
      return new Response(bytes, { headers: { 'content-type': 'video/mp4' } })
    } },
    GAME: { fetch: () => assert.fail('Film request escaped to the simulation') },
  }
  for (const [range, start, end] of [['0-1', 0, 1], ['3-5', 3, 5], ['-3', 5, 7], ['5-', 5, 7]]) {
    const response = await worker.fetch(new Request('https://example.test' + path, { headers: { range: 'bytes=' + range } }), env)
    assert.equal(response.status, 206)
    assert.equal(response.headers.get('content-range'), 'bytes ' + start + '-' + end + '/8')
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes.slice(start, end + 1))
  }
  const beyond = await worker.fetch(new Request('https://example.test' + path, { headers: { range: 'bytes=8-' } }), env)
  assert.equal(beyond.status, 416)
  assert.equal(beyond.headers.get('content-range'), 'bytes */8')
})

const news = method => worker.fetch(new Request('https://example.test/progress/news.json', { method }), {})

test('the Unreal feed shares the public notes and strips website markup', async () => {
  const response = await news('GET')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /application\/json/)
  const { notes } = await response.json()
  const expected = NOTES.filter(note => ['news', 'status', 'priority'].includes(note.id))
  assert.equal(notes.length, expected.length)
  for (const note of expected) {
    const item = notes.find(one => one.title === note.title)
    assert.ok(item.text.length > 0)
    assert.doesNotMatch(item.text, /<|href=|>/)
    assert.equal(item.text, note.words.replace(/<[^>]+>/g, '').trim())
  }
})

test('the news feed is read only and stays out of the game and accounts services', async () => {
  const head = await news('HEAD')
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
  assert.equal(head.headers.get('cache-control'), 'public, max-age=60')
  const write = await news('POST')
  assert.equal(write.status, 405)
  assert.equal(write.headers.get('allow'), 'GET, HEAD')
})

test('scene progress exposes the published feed through a read-only route', async () => {
  const url = 'https://example.test/progress/scene-progress.json'
  const saved = { generated: '2026-12-31T00:00:00Z', days: {} }
  const env = { FILES: { get(key) {
    assert.equal(key, 'work/scene-progress.json')
    return { body: JSON.stringify(saved) }
  } } }
  const response = await worker.fetch(new Request(url), env)
  assert.deepEqual(await response.json(), saved)
  assert.equal(response.headers.get('cache-control'), 'public, max-age=60')
  assert.equal(await (await worker.fetch(new Request(url, { method: 'HEAD' }), env)).text(), '')
  assert.equal((await worker.fetch(new Request(url, { method: 'PUT' }), {})).status, 405)
  assert.equal((await worker.fetch(new Request(url), { FILES: { get: () => null } })).status, 404)
})

test('visits count welcome and game documents once and skip asset requests', async () => {
  const writes = []
  const pending = []
  const ctx = { waitUntil: work => pending.push(work) }
  const html = () => new Response('<p>Page</p>', { headers: { 'content-type': 'text/html; charset=utf-8' } })
  const env = {
    ASSETS: { fetch: html },
    GAME: { fetch: request => new URL(request.url).pathname === '/play' ? html() : new Response('asset') },
    VISITS: { prepare: () => ({ bind: (...args) => ({ run: () => writes.push(args) }) }) },
  }
  const visit = (path, init) => worker.fetch(new Request('https://kowloon.joncastillo.dev' + path, init), env, ctx)
  assert.equal((await visit('/')).status, 200)
  assert.equal((await visit('/play?area=lane')).status, 200)
  await visit('/ready/model.bin')
  await visit('/play', { method: 'HEAD' })
  await visit('/play', { headers: { 'sec-purpose': 'prefetch' } })
  await visit('/play', { headers: { 'sec-fetch-dest': 'image' } })
  assert.equal((await visit('/progress')).status, 308)
  await Promise.all(pending)
  assert.deepEqual(writes.map(row => [row[0], row[6]]), [
    ['kowloon.joncastillo.dev', '/'],
    ['kowloon.joncastillo.dev', '/play'],
  ])
})
