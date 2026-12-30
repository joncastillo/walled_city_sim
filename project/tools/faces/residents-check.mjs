// From project/, run node tools/faces/residents-check.mjs.
// Move the residents off their original floors and away from every old seat.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stage } from '../motion/open.mjs'

const seats = JSON.parse(readFileSync('components/characters/faces/seats.json', 'utf8'))
const tiers = process.argv.slice(2)
for (const tier of tiers.length ? tiers : ['high', 'mid', 'low']) {
  const query = '?textures=' + tier + (tier === 'low' ? '&safe=1' : '')
  const { page, errors, close } = await stage(query, 'clinic-stage.html')
  try {
    const moved = await page.evaluate(async () => {
      const { T } = window.stage
      const { uses, furniture } = await import('/world/kowloon/buildings/mei-building/layout.ts')
      const { floorY } = await import('/world/kowloon/buildings/mei-building/plan.ts')
      const { stand } = await import('/world/kowloon/interiors/furnishing.ts')
      const { roomPeople } = await import('/components/characters/room-people/index.ts')
      const { loadPeople } = await import('/components/characters/people/index.ts')
      await loadPeople(true)
      const found = {}
      for (let floor = 1; floor <= uses.length; floor++) {
        for (const item of furniture(floor).reverse()) {
          const [name, x, z, , , , , look, id] = item
          const kind = look ?? name
          if (!roomPeople[kind]) continue
          if (!id) throw Error('No identity for ' + kind + ' on floor ' + floor)
          const key = kind + '@' + x.toFixed(2) + ',' + z.toFixed(2) + '@' + Math.round(floorY(floor))
          const parent = new T.Group()
          parent.position.set(-6, 1, -2)
          parent.rotation.y = 1.27
          item[1] += 18.42
          item[2] -= 8.35
          item[3] = item[3] === 's' ? 'w' : 's'
          stand(parent, floorY(floor) + 4.08, [item])
          const names = []
          parent.traverse(o => {
            if (o.isSkinnedMesh && o.name.endsWith('Head')) names.push(o.userData.face)
          })
          if (names.length !== 1 || names[0] !== id) throw Error(key + ' expected ' + id + ', saw ' + names)
          found[key] = names[0]
        }
      }
      return found
    })
    assert.deepEqual(moved, seats)
    assert.deepEqual(errors, [])
    console.log(tier, Object.keys(moved).length, 'portraits followed their residents')
  } finally {
    await close()
  }
}
