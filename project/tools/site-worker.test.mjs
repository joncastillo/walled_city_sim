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

const news = method => worker.fetch(new Request('https://example.test/progress/news.json', { method }), {})

test('the Unreal feed shares the public notes and strips website markup', async () => {
  const response = await news('GET')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /application\/json/)
  const { notes } = await response.json()
  assert.equal(notes.length, 3)
  for (const id of ['news', 'status', 'priority']) {
    const note = NOTES.find(one => one.id === id)
    const item = notes.find(one => one.title === note.title)
    assert.ok(item.text.length > 0)
    assert.doesNotMatch(item.text, /<|href=|>/)
    assert.equal(item.text, note.words.replace(/<\/?a[^>]*>/g, '').trim())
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
