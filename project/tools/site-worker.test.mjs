import test from 'node:test'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { NOTES } from '../progress/site-notes.js'
import worker from './site-worker.js'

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
