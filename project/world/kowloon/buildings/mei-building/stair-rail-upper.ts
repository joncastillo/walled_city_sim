// The rail of the upper flights, which have no modelled one: a pipe polished by hands, square uprights welded between
// it and a flat bar, posts on bolted plates, and one broken bar made good with bamboo and wire. All of it is inferred.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { floorY, stair } from './plan'

type Kit = { iron: T.BufferGeometry[], polish: T.BufferGeometry[], cane: T.BufferGeometry[], tie: T.BufferGeometry[] }
const up = new T.Vector3(0, 1, 0)
let oxide: T.MeshStandardMaterial | undefined

// Old brown paint breaking into orange rust, in small freckles.
function rust() {
  if (oxide) return oxide
  const r = random(19)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#5a4236'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['#8a4a22aa', '#a8683088', '#33241ca0', '#7a6050aa'][Math.floor(r() * 4)]
      c.beginPath(); c.arc(r() * 128, r() * 128, .5 + r() * r() * 5, 0, 7); c.fill()
    }
  })
  oxide = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .62, metalness: .4 })
  return oxide
}

// A round or square bar from a to b.
function bar(a: T.Vector3, b: T.Vector3, radius: number, sides = 4) {
  const along = b.clone().sub(a), shape = new T.CylinderGeometry(radius, radius, along.length(), sides)
  if (sides === 4) shape.rotateY(Math.PI / 4)
  // The rust keeps one scale whatever the bar's length and girth.
  const uv = shape.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * radius * 14, uv.getY(i) * along.length() * 2.2)
  shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, along.normalize()))
  return shape.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
}

// One flight from x0, climbing in 'way' along x. 'base' is its foot's floor, 'foot' what stands on each tread there.
function flight(kit: Kit, x0: number, way: 1 | -1, base: number, rise: number, z: number, foot: number, seed: number) {
  const t = stair.tread, r = random(seed), run = 8 * t
  const at = (d: number, high: number) => new T.Vector3(x0 + way * d, base + rise + d / t * rise + high, z)
  const tread = (d: number) => base + (Math.min(7, Math.floor(d / t)) + 1) * rise + foot
  const rail = .73, low = .14
  kit.iron.push(bar(at(0, rail), at(run, rail), .022, 10))
  kit.polish.push(bar(at(.02, rail + .0198), at(run - .02, rail + .0198), .004, 6))
  kit.iron.push(bar(at(0, low), at(run, low), .011))
  const broken = 5 + Math.floor(r() * 5)
  for (let i = 0, d = .07; d < run - .04; i++, d += .131) {
    const top = at(d, rail - .015), bottom = at(d, low)
    if (i === broken) {
      // Sawn-off stubs, and a length of bamboo tied on in their place.
      kit.iron.push(bar(bottom, at(d, low + .1), .0075), bar(at(d, rail - .09), top, .0075))
      const a = at(d + .024, low - .03), b = at(d + .012, rail + .01)
      kit.cane.push(bar(a, b, .013, 9))
      for (const s of [.08, .5, .92]) {
        const node = a.clone().lerp(b, s), ring = new T.TorusGeometry(.0135, .0022, 5, 12).rotateX(Math.PI / 2)
        kit.cane.push(ring.translate(node.x, node.y, node.z))
      }
      for (const s of [.11, .14, .87, .9]) {
        const node = a.clone().lerp(b, s), loop = new T.TorusGeometry(.021, .0028, 5, 12).rotateX(Math.PI / 2)
        kit.tie.push(loop.translate(node.x - way * .012, node.y, node.z))
      }
      continue
    }
    // Kicked and leaned on: a few are bowed out of line.
    if (r() < .16) {
      const knee = bottom.clone().lerp(top, .35 + r() * .2).add(new T.Vector3((r() - .5) * .05, 0, (r() - .5) * .04))
      kit.iron.push(bar(bottom, knee, .0075), bar(knee, top, .0075))
    } else kit.iron.push(bar(bottom, top, .0075))
  }
  for (const d of [.035, run / 2 + .02, run - .035]) {
    const y = tread(d), x = x0 + way * d
    kit.iron.push(bar(new T.Vector3(x, y, z), at(d, rail), .017))
    kit.iron.push(new T.BoxGeometry(.075, .007, .07).translate(x, y + .0035, z))
    for (const a of [-.027, .027]) for (const b of [-.024, .024])
      kit.iron.push(new T.CylinderGeometry(.0055, .0055, .007, 6).translate(x + a, y + .01, z + b))
  }
}

export function upperRail(g: T.Group, n: number, entry: number) {
  const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16, half = low + h / 2, { turn, mid } = stair
  const kit: Kit = { iron: [], polish: [], cane: [], tie: [] }
  // The first flight stands its posts on the broken rendered kerb, the second straight on its treads.
  flight(kit, entry, -1, low, rise, mid - .09, .084, 200 + n)
  flight(kit, turn, 1, half, rise, mid + .09, n >= 9 ? .018 : .002, 300 + n)
  // The newel where the flights turn, its cap rubbed bright, and the level lengths that join the two rails to it.
  kit.iron.push(bar(new T.Vector3(turn, half, mid), new T.Vector3(turn, half + .95, mid), .03, 10))
  for (const side of [-1, 1]) {
    const from = new T.Vector3(turn, half + .9, mid + side * .09)
    kit.iron.push(bar(from, new T.Vector3(turn, half + .9, mid), .022, 10))
    kit.iron.push(new T.SphereGeometry(.022, 10, 8).translate(from.x, from.y, from.z))
  }
  kit.polish.push(new T.SphereGeometry(.043, 16, 10).scale(1, .7, 1).translate(turn, half + .97, mid))
  const skins: [T.BufferGeometry[], T.Material][] = [
    [kit.iron, rust()],
    [kit.polish, new T.MeshStandardMaterial({ color: '#87705a', roughness: .34, metalness: .55 })],
    [kit.cane, new T.MeshStandardMaterial({ color: '#a08a4e', roughness: .55 })],
    [kit.tie, new T.MeshStandardMaterial({ color: '#3d342a', roughness: .5, metalness: .6 })],
  ]
  for (const [parts, finish] of skins) {
    const mesh = new T.Mesh(mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)), finish)
    mesh.userData.excludeFromBake = true
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  }
}
