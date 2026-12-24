import * as T from 'three'
import { random, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { person, type Clothes, type Person, type PersonName } from '../../../../../components/characters/people'
import type { city4Spots } from './plan'

// The passers-by of public/references/city4.jpg and the man with the cart. Nobody is a real person.
type Put = <O extends T.Object3D>(model: O, spot: keyof typeof city4Spots, id: string, yaw?: number, y?: number) => O

// Lidded aluminium cans and pots roped on the cart's bed.
export function canLoad() {
  const g = new T.Group(), r = random(52)
  const zinc = new T.MeshStandardMaterial({ roughness: .34, metalness: .75, map: canvasMap(128, 128, c => {
    c.fillStyle = '#b4b6b2'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 400; i++) { c.fillStyle = r() < .55 ? '#4a463e30' : '#ffffff38'; c.fillRect(r() * 128, r() * 128, 1 + r() * 14, 1 + r() * 2) }
  }) })
  const turned = (points: [number, number][]) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 26)
  const can = turned([[0, 0], [.105, 0], [.115, .015], [.115, .25], [.07, .31], [.07, .345], [.085, .35], [.085, .375], [.02, .395], [0, .396]])
  const pot = turned([[0, 0], [.12, 0], [.13, .012], [.132, .17], [.142, .176], [.136, .19], [.05, .212], [0, .214]])
  const bed = .678
  for (const [x, z, tall, lift] of [[-.45, -.13, 1, 0], [-.45, .13, 1, 0], [-.18, -.12, 1, 0], [-.18, .14, 1, 0], [.1, -.11, 0, 0], [.1, .15, 0, 0], [.1, -.11, 0, .216], [.38, .02, 0, 0]]) {
    const item = new T.Mesh(tall ? can : pot, zinc)
    item.position.set(x, bed + lift, z)
    item.rotation.y = r() * 6
    g.add(item)
    if (tall) for (const s of [-1, 1]) wire(g, [[x + s * .11, bed + .22, z - .03], [x + s * .14, bed + .24, z], [x + s * .11, bed + .22, z + .03]], .006, zinc)
  }
  // A hemp rope over the load, tied off at the side rails.
  for (const x of [-.4, -.1]) wire(g, [[x, bed + .2, -.31], [x + .02, bed + .4, -.12], [x, bed + .34, 0], [x + .02, bed + .4, .13], [x, bed + .2, .31]], .008, '#9a855a')
  return g
}

// Heel first on one foot, up on the toe behind, arms swinging against the legs.
function stride(body: Person, lead: number) {
  const bones = body.bones
  bones.hipL.rotation.x = -.3 * lead; bones.hipR.rotation.x = .28 * lead
  bones[lead > 0 ? 'kneeR' : 'kneeL'].rotation.x = -.3
  bones.ankleL.rotation.x = lead > 0 ? .25 : -.06; bones.ankleR.rotation.x = lead > 0 ? -.06 : .25
  bones.armL.rotation.x = .22 * lead; bones.armR.rotation.x = -.2 * lead
  bones.elbowL.rotation.x = .22; bones.elbowR.rotation.x = .24
  bones.hips.position.y -= .022
  bones.torso.rotation.x = -.05
}

function printed(draw: (c: CanvasRenderingContext2D) => void, repeat: number) {
  const map = canvasMap(128, 128, draw)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeat, repeat)
  return map
}
// The check of a cheap summer shirt.
function plaid(c: CanvasRenderingContext2D) {
  c.fillStyle = '#cfc6ae'; c.fillRect(0, 0, 128, 128)
  for (const [at, wide, ink] of [[0, 34, '#5d6a5c80'], [62, 14, '#8a3a2a70'], [96, 5, '#2a2a3a90']] as const) {
    c.fillStyle = ink; c.fillRect(at, 0, wide, 128); c.fillRect(0, at, 128, wide)
  }
}

function wear(body: Person, part: string, map: T.Texture) {
  body.model.traverse(o => {
    if (o instanceof T.Mesh && o.name.endsWith(part)) {
      const m = o.material as T.MeshPhysicalMaterial
      m.map = map
      m.color.set('#ffffff')
    }
  })
}

// A knee length skirt with soft pleats, hung at the waist.
function skirt(color: string, waist: number, long: number) {
  const shape = new T.CylinderGeometry(.135, .215, long, 40, 6, true), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const down = .5 - at.getY(i) / long, a = Math.atan2(at.getZ(i), at.getX(i)), k = 1 + .07 * down * Math.sin(a * 14)
    at.setXYZ(i, at.getX(i) * k * 1.08, at.getY(i), at.getZ(i) * k * (.82 + down * .3))
  }
  shape.computeVertexNormals()
  const m = new T.Mesh(shape, new T.MeshStandardMaterial({ color, roughness: .92, side: T.DoubleSide }))
  m.position.y = waist - long / 2
  return m
}

// A white cloth shopping bag held by its two loops; origin in the fist.
function shoppingBag() {
  const g = new T.Group()
  const sack = new T.BoxGeometry(.11, .24, .27, 4, 6, 6), at = sack.attributes.position
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) / .24 + .5
    at.setXYZ(i, at.getX(i) * (1.15 - up * .7 + .12 * Math.sin(at.getZ(i) * 41)), at.getY(i), at.getZ(i) * (1 - .2 * up * up))
  }
  sack.computeVertexNormals()
  const cloth = new T.MeshStandardMaterial({ color: '#d8d3c4', roughness: .95 })
  const body = new T.Mesh(sack, cloth)
  body.position.y = -.27
  g.add(body)
  for (const x of [-.018, .018]) wire(g, [[x, -.155, -.07], [x * .3, -.01, -.012], [x * .3, -.01, .012], [x, -.155, .07]], .006, cloth)
  return g
}

export function city4People(g: T.Group, put: Put) {
  const walker = (spot: keyof typeof city4Spots, id: string, who: PersonName, clothes: Clothes, yaw: number, lead: number, scale = 1) => {
    const body = person(who, clothes), holder = new T.Group()
    holder.add(body.model)
    holder.scale.setScalar(scale)
    stride(body, lead)
    put(holder, spot, id, yaw)
    holder.updateMatrixWorld(true)
    body.update(0, .5)
    return { body, holder }
  }
  const east = -Math.PI / 2, west = Math.PI / 2
  const check = walker('plaid', 'road-walker-plaid', 'clerk', { top: '#d8d0bd', bottom: '#191a1c', rolled: true, ownSkin: true, shorts: true }, west + .25, 1)
  wear(check.body, 'Top', printed(plaid, 7))

  const yellow = walker('yellow-skirt', 'road-walker-yellow-skirt', 'mum', { top: '#2e4436', bottom: '#a87a62' }, east - .15, -1)
  yellow.holder.add(skirt('#d4ab3c', .99, .52))

  const girl = walker('girl', 'road-walker-girl', 'mum', { top: '#e6e3da', bottom: '#b58c74' }, west - .2, 1, .72)
  girl.holder.add(skirt('#dcdad2', .99, .46))
  const bag = shoppingBag()
  girl.body.close('R', .85)
  girl.body.bones.handR.add(bag)
  bag.position.set(0, -.08, -.005)
  girl.holder.updateMatrixWorld(true)
  bag.quaternion.copy(bag.parent!.getWorldQuaternion(new T.Quaternion()).invert()).multiply(girl.holder.getWorldQuaternion(new T.Quaternion()))

  walker('vest', 'road-walker-vest', 'mum', { top: '#e8e6de', bottom: '#8d8c86', vest: 'shorts', ownSkin: true }, west, -1)
  walker('white', 'road-walker-white', 'barber', { top: '#e9e6dc', bottom: '#5a5a54', rolled: true, ownSkin: true, shoes: '#211710' }, west - .1, 1)

  // The man pushing the cart: stripped to the waist, dark shorts, leaning his weight on the grips.
  const porter = walker('porter', 'road-porter-cart', 'porter', { top: '#1f2630', bottom: '#1f2630', vest: 'shorts', bare: true, ownSkin: true }, west, 1)
  porter.body.bones.torso.rotation.x = -.46
  porter.body.bones.neck.rotation.x = .3
  porter.holder.updateMatrixWorld(true)
  const [cx, cz] = [12.4, -.75]
  const base = g.getWorldPosition(new T.Vector3())
  for (const [side, dz] of [['L', .24], ['R', -.24]] as const) {
    porter.body.reach(side, new T.Vector3(cx + 1.12, .74, cz + dz).add(base))
    porter.body.close(side, .85)
  }
  porter.holder.updateMatrixWorld(true)
  porter.body.update(0, .5)
}
