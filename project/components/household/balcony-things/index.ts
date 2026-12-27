// What a family keeps on a caged balcony: pot plants in terracotta and old tins, a tray of drying peel, a crate,
// a mop and strings of wind-dried sausage. Each stands on y = 0 or hangs from y = 0. All inferred.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { printed, solid, plain, worn } from '../cloth/print'
import { basket } from '../../street/market-stall/stock'

type XYZ = [number, number, number]

function add(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}
const tube = (g: T.Object3D, points: XYZ[], radius: number, material: T.Material) =>
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 6, radius, 6), material)
const turned = (profile: number[][]) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 24)

const clay = () => printed('pot-clay', 128, 128, (c, r) => {
  c.fillStyle = '#9c5636'; c.fillRect(0, 0, 128, 128)
  // Lime from the watering and moss round the foot.
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(226,214,190,.18)' : 'rgba(60,40,24,.3)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 7, 1 + r() * 3) }
  for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(70,88,40,.35)'; c.beginPath(); c.arc(r() * 128, 128 - r() * r() * 40, 1 + r() * 4, 0, 7); c.fill() }
}, .9)
const milkTin = () => printed('milk-tin', 256, 128, (c, r) => {
  c.fillStyle = '#c9c4ae'; c.fillRect(0, 0, 256, 128)
  c.fillStyle = '#31598a'; c.fillRect(0, 26, 256, 70)
  c.fillStyle = '#efe6c8'; c.textAlign = 'center'; c.font = 'bold 36px Georgia,serif'
  for (const x of [64, 192]) c.fillText('MILK', x, 74, 100)
  for (let i = 0; i < 180; i++) { c.fillStyle = 'rgba(128,66,26,' + (.2 + r() * .6) + ')'; c.fillRect(r() * 256, r() < .6 ? 100 + r() * 28 : r() * 128, 1 + r() * 7, 1 + r() * 5) }
  worn(c, r, 256, 128, 1.5)
}, .5)
const leafSkin = () => printed('pot-leaf', 64, 128, (c, r) => {
  c.fillStyle = '#3f6a2a'; c.fillRect(0, 0, 64, 128)
  c.strokeStyle = '#9fba6c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(32, 128); c.lineTo(32, 6); c.stroke()
  c.lineWidth = 1; for (let y = 112; y > 20; y -= 14) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32, y); c.lineTo(32 + s * 27, y - 18); c.stroke() }
  for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? 'rgba(196,180,70,.3)' : 'rgba(12,32,8,.3)'; c.fillRect(r() * 64, r() * 128, 3, 3) }
}, .55)

function leaf(length: number, width: number) {
  const g = new T.PlaneGeometry(width, length, 4, 8), at = g.attributes.position
  for (let i = 0; i < at.count; i++) {
    const v = at.getY(i) / length + .5, u = at.getX(i) * Math.sin(Math.min(1, v * .93 + .05) * Math.PI) ** .8
    at.setXYZ(i, u, v * length, Math.abs(u) * .4 - v * v * length * .25)
  }
  g.computeVertexNormals()
  return g
}

// A pot with its soil and one of three plants: a leafy shrub, spring onions or an aloe.
export function potPlant(kind: 'leafy' | 'onions' | 'aloe', seed: number) {
  const g = new T.Group(), r = random(seed), tin = kind === 'onions'
  const radius = tin ? .065 : .09, high = tin ? .13 : .14
  if (tin) add(g, new T.CylinderGeometry(radius, radius, high, 24, 1, true), milkTin(), [0, high / 2, 0]).rotation.y = r() * 6
  else {
    add(g, turned([[0, 0], [radius * .7, 0], [radius * .95, high * .85], [radius * 1.08, high * .86], [radius * 1.08, high], [radius * .9, high], [radius * .88, high * .9]]), clay())
  }
  add(g, new T.CircleGeometry(radius * .9, 20).rotateX(-Math.PI / 2), plain('#3a2a1c', .1), [0, high * .9, 0])
  const skin = leafSkin()
  if (kind === 'leafy') {
    const blade = leaf(.1, .06), stem = solid('#56702f', .7)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, reach = .04 + r() * .09, rise = .14 + r() * .2
      const tip: XYZ = [Math.cos(a) * reach, high + rise, Math.sin(a) * reach]
      tube(g, [[0, high * .85, 0], [tip[0] * .35, high + rise * .65, tip[2] * .35], tip], .0035, stem)
      for (let k = 0; k < 5; k++) {
        const t = .45 + k * .13
        const one = add(g, blade, skin, [tip[0] * t * t, high * .85 + (rise + high * .15) * t, tip[2] * t * t])
        one.rotation.set(.9 + r() * .5, a + k * 2.1, 0, 'YXZ')
        one.scale.setScalar(.65 + r() * .5)
      }
    }
  } else if (kind === 'onions') {
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.28, d = r() * radius * .7, x = Math.cos(a) * d, z = Math.sin(a) * d, rise = .12 + r() * .17, lean = (r() - .5) * .09
      tube(g, [[x, high * .88, z], [x * 1.2, high + rise * .5, z * 1.2], [x * 1.5 + lean, high + rise, z * 1.5]], .0038, i % 3 ? solid('#4f7c2c', .5) : solid('#6f9440', .5))
      tube(g, [[x, high * .88, z], [x * 1.04, high + .025, z * 1.04]], .0048, solid('#d9d6b8', .5))
    }
  } else {
    const thick = new T.ConeGeometry(.018, .2, 7, 5), at = thick.attributes.position
    for (let i = 0; i < at.count; i++) { const v = at.getY(i) / .2 + .5; at.setXYZ(i, at.getX(i), v * .2, at.getZ(i) * .45 + v * v * .045) }
    thick.computeVertexNormals()
    for (let i = 0; i < 10; i++) {
      const one = add(g, thick, solid('#5f7e58', .45), [0, high * .86, 0])
      one.rotation.set(.15 + (i % 3) * .24, i * 2.4, 0, 'YXZ')
      one.scale.setScalar(.7 + r() * .5)
    }
  }
  return g
}

// A round cane tray with tangerine peel drying on it, the old people's seasoning.
export function peelTray(seed = 3) {
  const g = basket(.17, .035), r = random(seed)
  const curl = new T.SphereGeometry(.03, 10, 6, 0, 2.4, .5, .9)
  const skins = [solid('#c4681e', .7), solid('#8f4a1c', .8), solid('#a85a20', .75)]
  for (const m of skins) m.side = T.DoubleSide
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4, d = Math.sqrt((i + .5) / 24) * .13
    add(g, curl, skins[i % 3], [Math.cos(a) * d, .012 + r() * .008, Math.sin(a) * d]).rotation.set((r() - .5) * .7, r() * 6, (r() - .5) * .7)
  }
  return g
}

// A slatted wooden fruit crate, nailed, stencilled by weather.
export function crate() {
  const g = new T.Group()
  const deal = printed('crate-deal', 256, 64, (c, r) => {
    c.fillStyle = '#8a6c46'; c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 50; i++) { c.strokeStyle = 'rgba(60,38,18,.35)'; c.beginPath(); const y = r() * 64; c.moveTo(0, y); c.bezierCurveTo(80, y + r() * 8 - 4, 170, y + r() * 8 - 4, 256, y); c.stroke() }
    for (const x of [9, 247]) for (const y of [16, 48]) { c.fillStyle = '#2e2218'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill() }
    worn(c, r, 256, 64, 2)
  }, .85)
  for (const y of [.03, .1, .17]) {
    for (const z of [-.12, .12]) add(g, new T.BoxGeometry(.34, .052, .012), deal, [0, y, z])
    for (const x of [-.164, .164]) add(g, new T.BoxGeometry(.012, .052, .228), deal, [x, y, 0])
  }
  for (const x of [-.15, .15]) for (const z of [-.106, .106]) add(g, new T.BoxGeometry(.026, .2, .016), deal, [x, .1, z])
  for (const z of [-.07, 0, .07]) add(g, new T.BoxGeometry(.33, .01, .055), deal, [0, .008, z])
  // Rags and a bundle of old newspapers kept in it.
  add(g, new T.BoxGeometry(.27, .09, .18, 6, 2, 4), plain('#7d8a92', .2), [0, .075, 0]).rotation.y = .05
  add(g, new T.BoxGeometry(.2, .045, .15), plain('#c8bd98', .2), [.03, .14, .01]).rotation.y = -.2
  return g
}

// Wind-dried sausages in pairs on red string, hung from a hook at y = 0.
export function sausages(seed = 5) {
  const g = new T.Group(), r = random(seed)
  const meat = printed('lap-cheong', 64, 128, (c, q) => {
    c.fillStyle = '#6e241a'; c.fillRect(0, 0, 64, 128)
    for (let i = 0; i < 150; i++) { c.fillStyle = q() < .4 ? 'rgba(226,190,150,.55)' : 'rgba(50,10,6,.4)'; c.beginPath(); c.arc(q() * 64, q() * 128, 1 + q() * 3, 0, 7); c.fill() }
  }, .28)
  const string = solid('#a8322a', .8)
  tube(g, [[-.06, -.05, 0], [0, .002, 0], [.06, -.05, 0]], .0022, string)
  for (let i = 0; i < 6; i++) {
    const x = -.06 + i * .024, long = .15 + r() * .05, z = (i % 2) * .016 - .008
    tube(g, [[-.06 + (i < 3 ? 0 : .12), -.05, 0], [x, -.07, z]], .0018, string)
    add(g, new T.CapsuleGeometry(.0105, long, 4, 10), meat, [x, -.07 - long / 2, z]).rotation.z = (r() - .5) * .12
  }
  return g
}

// A string mop left head up to dry, its handle leaning. Stands on its handle's foot.
export function mop(seed = 8) {
  const g = new T.Group(), r = random(seed)
  tube(g, [[0, 0, 0], [0, .92, 0]], .012, solid('#8a6a40', .6))
  add(g, new T.CylinderGeometry(.022, .022, .05, 10), solid('#6d6c66', .4, .7), [0, .93, 0])
  const cords = [plain('#8d877a', .1), plain('#a59e8c', .1)]
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.28, d = .03 + r() * .06, drop = .1 + r() * .14
    tube(g, [[0, .95, 0], [Math.cos(a) * d * .7, .985, Math.sin(a) * d * .7], [Math.cos(a) * d, .93, Math.sin(a) * d], [Math.cos(a) * d * 1.15, .95 - drop, Math.sin(a) * d * 1.15]], .0042, cords[i % 2])
  }
  return g
}
