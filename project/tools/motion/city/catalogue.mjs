import assert from 'node:assert/strict'
import { plan } from './route.mjs'
import { errand } from './errand.mjs'
import { rooms } from './rooms.mjs'
import { shops } from './shops.mjs'
import { pavement } from './pavement.mjs'
import { market } from './market.mjs'
import { neighbours } from './neighbours.mjs'

const sets = { errand, rooms, shops, pavement, market, neighbours }
export function catalogue(group) {
  const { add, routes, beats } = plan()
  if (group) {
    assert.ok(Object.hasOwn(sets, group), 'Choose one of ' + Object.keys(sets).join(', '))
    sets[group](add)
  } else {
    Object.values(sets).forEach(fill => fill(add))
  }
  return { routes, beats }
}
