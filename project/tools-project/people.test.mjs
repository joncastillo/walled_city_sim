import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { describe, onlyBody, people } from '../../engine/entities.ts'

// On 2026-12-25 the body inside a neighbour stayed on the list of people with no name. The talk code read the name
// of everyone near Mei, failed, and the game stood still.
test('the body inside a described figure is no person of its own', () => {
  const figure = new T.Group(), body = new T.Group()
  describe(body, 'person', 'barber')
  figure.add(body)
  onlyBody(body)
  describe(figure, 'person', 'barber')
  assert.deepEqual([...people], [figure])
  for (const person of people) assert.equal(person.userData.entity.name, 'barber')
})
