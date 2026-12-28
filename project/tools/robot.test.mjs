import { test } from 'node:test'
import assert from 'node:assert/strict'
import { face } from '../apps/faces.ts'
import { robot } from '../apps/robot.ts'

test('the fleet and the game show the same robot for a rental with or without its picture', () => {
  const nick = '(vast-astra-kr) Elephangaroo'
  const portrait = robot(nick)
  assert.deepEqual(face(nick), portrait)
  assert.deepEqual(face('robot:' + nick), portrait)
  assert.notDeepEqual(face('robot'), portrait)
  const portraits = ['Elephangaroo', 'Servaxolotl', 'Bintuyak'].map(name => face('(vast-astra-kr) ' + name))
  assert.equal(new Set(portraits.map(art => art.colour)).size, portraits.length)
  assert.equal(new Set(portraits.map(art => art.svg)).size, portraits.length)
})

test('a name only selects robot parts and never becomes markup', () => {
  const { svg } = face('robot:</svg><script>unsafe()</script>')
  assert.match(svg, /^<svg /)
  assert.doesNotMatch(svg, /<script|unsafe|robot:/)
})
