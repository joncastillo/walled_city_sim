import test from 'node:test'
import assert from 'node:assert/strict'
import './extension/captions.js'

const { match } = globalThis.kowloonCaptions

test('marks the one relevant slide in a mixed caption and keeps the set length', () => {
  const hit = match('Maps. 1. Hong Kong 2. Tokyo 3. Pacific 4. Museum 5. Kowloon Walled City, 1989. 6. Timetable')
  assert.deepEqual(hit, { kind: 'city', numbered: 6, slides: [{ number: 5, kind: 'city' }] })
})

test('locates several views without attributing a whole-set tag to the last slide', () => {
  const hit = match('Kai Tak and Walled City. 1. Plane 2. Walled City aerials\n3. Walled-City foreground 4. Walled City roof 5. Kai Tak 6. Jet #KowloonWalledCity')
  assert.deepEqual(hit.slides.map(s => s.number), [2, 3, 4])
})

test('keeps Cantonese, variant spellings, invisible breaks and hashtags', () => {
  for (const name of ['#KOWLOONWALLEDCITY', 'Walled\u2011City', 'walled\u200bCity', '#kwc', '\u4e5d\u9f8d\u57ce\u5be8', '\u4e5d\u9f99\u57ce\u7826']) {
    assert.equal(match(name)?.kind, 'city', name)
  }
  for (const name of ['Kowloon Tong', '#Kowloon', '\u4e5d\u9f8d', '\u4e5d\u9f99']) {
    assert.equal(match(name)?.kind, 'district')
  }
})

test('ignores routine book credits and keeps explicit location evidence', () => {
  assert.equal(match('Seoul. Link to books in bio: American Stopover City of Darkness Revisited HK:PM'), null)
  assert.equal(match('Link to books in bio. City of Darkness. Walled City 1989').kind, 'city')
  assert.equal(match('From City of Darkness Revisited').kind, 'book')
  assert.equal(match('Tokyo. 1989.'), null)
})

test('avoids guessing an index from a year, a partial list or a mismatched list', () => {
  for (const caption of ['1989. Walled City', '5. Walled City', '1. Plane 3. Walled City', 'Walled City in 1989. 1. Street 2. Door']) {
    assert.deepEqual(match(caption).slides, [])
  }
  assert.deepEqual(match('1) Pier (2) Kowloon 3: Walled City').slides, [
    { number: 2, kind: 'district' }, { number: 3, kind: 'city' },
  ])
})
