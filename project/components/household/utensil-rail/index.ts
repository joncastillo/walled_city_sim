import * as T from 'three'
import { paint, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { bend, turned } from '../fittings'
import { markCondition, type Condition } from '../../../materials/condition'
import { clothWear, dent, hardware, lash } from './wear'

// A 1.33 m rail below the shelf. Distances are metres from its left end.
// One slot per tool keeps the widest wok scoop away from its neighbours.
export function utensilRail(g: T.Group, x: number, y: number, z: number, seed: number, detailed = true,
  condition: Condition = 'used') {
  const first = g.children.length
  const r = random(Math.imul(seed, 2654435761))
  const steel = hardware(condition), black = hardware(condition, true)
  const width = 1.33
  const rail = rod(g, [x, y, z], [x + width, y, z], detailed ? .009 : .008, steel)
  rail.name = 'Utensil rail'
  for (const dx of [0, width]) rod(g, [x + dx, y, z], [x + dx, y + .07, z], .008, steel)
  // Each kitchen has a ladle, wok scoop and bamboo paddle. Spare hooks
  // carry the tools used most often in that household.
  const kit = ['Ladle', 'Wok scoop', 'Rice paddle', 'Small pan', 'Spatula blade']
  if (detailed) kit.push('Wire skimmer')
  else kit.push('Ladle', r() < .5 ? 'Rice paddle' : 'Small pan')
  if (r() < .58) kit.push(r() < .5 ? 'Ladle' : 'Spatula blade')
  for (let i = kit.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[kit[i], kit[j]] = [kit[j], kit[i]]
  }
  const slot = (detailed ? 1.016 : width) / kit.length
  for (const [i, kind] of kit.entries()) {
    const at = x + slot * (i + .5) + (r() - .5) * .008
    const bottom = y - .138 - r() * .076
    const mid = z + (detailed ? .012 : 0)
    const lacquer = ['#703523', '#393531', '#926034', '#526654', '#993e2b'][Math.floor(r() * 5)]
    const bamboo = kind === 'Rice paddle'
    const grip = condition === 'clean' ? '#993028' : condition === 'dirty' ? '#4f3424' : lacquer
    const wood = condition === 'clean' ? '#d6ac77' : condition === 'dirty' ? '#724520' : '#bc9058'
    if (detailed) {
      bend(g, 'S hook', [
        [at, y - .01, z - .011], [at, y + .012, z], [at, y, z + .013], [at, y - .029, mid],
      ], .0035, steel)
      rod(g, [at, y - .036, mid], [at, y - .118, mid], .012, bamboo ? wood : grip)
      rod(g, [at, y - .118, mid], [at, y - .127, mid], .012, steel)
    }
    rod(g, [at, detailed ? y - .029 : y, mid], [at, bottom, mid], bamboo ? .009 : .006,
      bamboo ? wood : detailed ? steel : grip, 6)
    if (condition === 'repaired' && (bamboo || kind === 'Small pan' || kind === 'Wok scoop'))
      lash(g, at, y, mid, detailed)
    // The snapped shaft stays on its hook. No detached blade hangs below it.
    if (condition === 'broken' && (bamboo || kind === 'Spatula blade')) {
      if (bamboo) rod(g, [at - .004, bottom, mid], [at - .004, bottom - .019, mid], .003, '#cbab7e', 5)
      continue
    }
    if (kind === 'Wire skimmer') {
      skimmer(g, at, bottom - .057, mid, steel)
    } else if (kind === 'Spatula blade') {
      const blade = new T.Mesh(new T.CylinderGeometry(.016, .052, .091, 8), steel)
      blade.position.set(at, bottom - .045, mid)
      blade.scale.z = .11
      blade.name = kind
      g.add(blade)
    } else if (bamboo) {
      const paddle = new T.Mesh(new T.SphereGeometry(.04, detailed ? 16 : 8, detailed ? 8 : 4), paint(wood))
      paddle.position.set(at, bottom - .052, mid)
      paddle.scale.set(1, 1.44, .15)
      paddle.name = kind
      g.add(paddle)
    } else {
      const radius = (kind === 'Ladle' ? .034 : kind === 'Wok scoop' ? .046 : .057) + r() * .009
      const finish = kind === 'Small pan' ? black : steel
      const cy = bottom - radius + .004
      if (detailed) {
        const dish = turned(g, kind, [at, cy, mid - .026], [
          [0, 0], [radius * .56, 0], [radius * .9, .014], [radius, .03],
          [radius - .004, .03], [radius * .84, .016], [radius * .5, .004], [0, .004],
        ], finish)
        dish.rotation.x = Math.PI / 2
        if (kind === 'Wok scoop') dish.scale.x = 1.15
        if (condition === 'damaged') dent(dish, radius)
      } else {
        const dish = rod(g, [at, cy, mid - .012], [at, cy, mid + .012], radius, finish, 12)
        if (kind === 'Wok scoop') dish.scale.x = 1.15
        if (condition === 'damaged') dent(dish, radius)
        dish.name = kind
      }
    }
  }
  if (detailed) teaTowel(g, x + 1.123, y, z, seed % 3, condition)
  const damage = condition === 'damaged' ? 'Dented cookware' : condition === 'broken' ? 'Snapped paddle and blade'
    : condition === 'repaired' ? 'Bound handles' : undefined
  for (const part of g.children.slice(first)) markCondition(part, condition, damage)
}

function skimmer(g: T.Group, x: number, y: number, z: number, finish: T.Material) {
  for (const radius of [.06, .044, .028, .012]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, .002, 5, 22), finish)
    ring.name = radius === .06 ? 'Wire skimmer' : 'Strainer mesh'
    ring.position.set(x, y, z)
    g.add(ring)
  }
  for (let j = 0; j < 4; j++) {
    const dx = .06 * Math.cos(j * Math.PI / 4), dy = .06 * Math.sin(j * Math.PI / 4)
    rod(g, [x - dx, y - dy, z], [x + dx, y + dy, z], .0018, finish, 5)
  }
}

const cotton = new Map<string, T.Material>()
function teaTowel(g: T.Group, x: number, y: number, z: number, style: number, condition: Condition) {
  const key = style + condition
  if (!cotton.has(key)) {
    const map = canvasMap(128, 256, c => {
      c.fillStyle = condition === 'clean' ? '#fff9e5' : '#d1c2a7'
      c.fillRect(0, 0, 128, 256)
      for (let i = 0; i < 256; i++) {
        c.fillStyle = i % 2 ? '#ddd9bc40' : '#855c2e25'
        c.fillRect(0, i, 128, 1)
        if (i % 22 < 3) {
          c.fillStyle = ['#8c342a80', '#234677a0', '#14634b96'][style]
          c.fillRect(i, 0, 1, 256)
          c.fillRect(0, i, 128, 1)
        }
      }
      clothWear(c, condition)
    })
    cotton.set(key, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  }
  const cloth = new T.PlaneGeometry(.198, 1, 20, 16)
  const pos = cloth.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i), u = pos.getX(i)
    const angle = T.MathUtils.clamp(t * Math.PI * 8, -Math.PI / 2, Math.PI / 2)
    const drop = Math.max(0, Math.abs(t) - .0625)
    const hem = drop * (t > 0 ? .65 : .44) * (1 + u * .74)
    const tear = condition === 'damaged' || condition === 'broken'
      ? Math.max(0, 1 - Math.abs(u - .025) * 31) * Math.max(0, t - .33) * .64 : 0
    pos.setY(i, Math.cos(angle) * .009 - hem + tear)
    pos.setZ(i, Math.sin(angle) * .009 + drop * (.024 + .022 * Math.sin(u * 104)))
  }
  cloth.computeVertexNormals()
  const towel = new T.Mesh(cloth, cotton.get(key))
  towel.name = 'Checked tea towel'
  towel.position.set(x, y, z)
  g.add(towel)
}
