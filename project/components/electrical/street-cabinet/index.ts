import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../../engine/objects'

// Hardware for a sheet steel distribution cabinet. Metres; the origin is the carcass centre, the door faces +z
// and the open side faces -x. The carcass and its paint belong to the location.
export type CabinetSize = { width: number, height: number, depth: number, door: number }

function slab(p: T.Object3D, at: [number, number, number], size: [number, number, number], material: T.Material, round = .004) {
  const m = new T.Mesh(new RoundedBoxGeometry(...size, 2, Math.min(round, Math.min(...size) * .45)), material)
  m.position.set(...at)
  p.add(m)
  return m
}

function dangerPlate() {
  const map = canvasMap(256, 320, c => {
    c.fillStyle = '#cdbb76'; c.fillRect(0, 0, 256, 320)
    c.fillStyle = c.strokeStyle = '#8c1d12'; c.lineWidth = 12
    c.beginPath(); c.moveTo(128, 26); c.lineTo(226, 188); c.lineTo(30, 188); c.closePath(); c.stroke()
    c.beginPath(); c.moveTo(142, 72); c.lineTo(102, 134); c.lineTo(128, 132); c.lineTo(108, 178); c.lineTo(160, 112); c.lineTo(132, 114); c.closePath(); c.fill()
    c.textAlign = 'center'
    c.font = 'bold 66px "KaiTi", "Noto Serif CJK TC", serif'
    c.fillText('\u5371\u96aa', 128, 260)
    c.font = 'bold 34px Arial'; c.fillText('DANGER', 128, 304)
    const r = random(92)
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 4 ? '#4b36181f' : '#5b2a105c'; c.fillRect(r() * 256, r() * 320, 1 + r() * 4, 1 + r() * r() * 26) }
  })
  return new T.MeshStandardMaterial({ map, roughness: .42, metalness: .2 })
}

export function cabinetHardware(p: T.Object3D, at: [number, number, number], size: CabinetSize, shell: T.Material, steel: T.Material, rust: T.Material) {
  const g = new T.Group()
  g.position.set(...at)
  p.add(g)
  const w = size.width / 2, h = size.height / 2, d = size.depth / 2, front = size.door
  // A sloped rain hood with a turned down lip.
  const hood = slab(g, [-.008, h + .028, .012], [size.width + .06, .016, size.depth + .07], shell)
  hood.rotation.x = .045
  slab(g, [-.008, h + .008, d + .046], [size.width + .06, .034, .008], shell)
  // Folded rim round the door.
  for (const x of [-w + .022, w - .022]) slab(g, [x, 0, front], [.016, size.height - .06, .012], shell)
  for (const y of [-h + .03, h - .03]) slab(g, [0, y, front], [size.width - .05, .016, .012], shell)
  // Louvres pressed into the foot of the door.
  for (let i = 0; i < 6; i++) slab(g, [0, -h + .09 + i * .034, front + .004], [size.width * .64, .008, .016], shell).rotation.x = .55
  // Lift off hinges on the wall side, a hasp and a brass padlock on the other.
  for (const y of [-h + .2, 0, h - .2]) {
    rod(g, [w - .004, y - .05, front + .008], [w - .004, y + .05, front + .008], .011, rust, 12)
    for (const e of [-.053, .053]) rod(g, [w - .004, y + e - .004, front + .008], [w - .004, y + e + .004, front + .008], .014, steel, 12)
  }
  const lock = -w + .06
  slab(g, [lock, .08, front + .006], [.07, .028, .008], steel)
  wire(g, [[lock - .012, .08, front + .016], [lock - .013, .046, front + .017], [lock, .032, front + .017], [lock + .013, .046, front + .017], [lock + .012, .08, front + .016]], .0042, '#8d8a80')
  slab(g, [lock, .012, front + .019], [.042, .048, .018], new T.MeshStandardMaterial({ color: '#9b7b3e', metalness: .7, roughness: .34 }), .008)
  // Two bolted access panels on the side, each with its vent slots.
  for (const [y, tall] of [[.3, .66], [-.36, .5]]) {
    slab(g, [-w - .005, y, 0], [.012, tall, size.depth - .09], shell)
    for (const sy of [-1, 1]) for (const sz of [-1, 0, 1]) rod(g, [-w - .01, y + sy * (tall / 2 - .03), sz * (d - .08)], [-w - .018, y + sy * (tall / 2 - .03), sz * (d - .08)], .009, rust, 8)
  }
  for (let i = 0; i < 7; i++) slab(g, [-w - .015, -.52 + i * .036, 0], [.016, .008, size.depth * .56], shell).rotation.z = .55
  const plate = new T.Mesh(new T.PlaneGeometry(.17, .212), dangerPlate())
  plate.position.set(-w - .013, .42, .04)
  plate.rotation.set(.015, -Math.PI / 2, 0)
  g.add(plate)
  // Glands where the feeds leave the top, and a drop to the drain side.
  for (const [x, z] of [[-.154, .03], [.146, .03]]) {
    rod(g, [x, h, z], [x, h + .07, z], .033, steel, 12)
    rod(g, [x, h + .045, z], [x, h + .062, z], .042, rust, 6)
  }
}

// Angle iron feet with base plates and a tie rail.
export function cabinetStand(p: T.Object3D, xs: number[], z: number, foot: number, top: number, steel: T.Material) {
  for (const x of xs) {
    slab(p, [x, (foot + top) / 2, z], [.042, top - foot, .009], steel, .002)
    slab(p, [x - .017, (foot + top) / 2, z - .02375], [.009, top - foot - .004, .0385], steel, .002)
    slab(p, [x, foot - .005, z - .012], [.11, .012, .11], steel, .003)
  }
  rod(p, [xs[0], foot + .2, z], [xs[xs.length - 1], foot + .2, z], .012, steel, 8)
  rod(p, [xs[0], foot + .2, z], [xs[xs.length - 1], top - .04, z], .009, steel, 8)
}
