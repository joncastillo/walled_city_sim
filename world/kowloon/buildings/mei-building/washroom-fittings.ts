import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// What hangs on the walls of every shared wash room above the street, painted or tiled: a switch by the door, a shaving
// mirror by the basin, rust bled from the cistern's fixings, a string bag and an enamel wash basin on its nail.
// All inferred. 'faces' are the wall surfaces the room shows, not the toilet's outer lines.
type Faces = { west: number, east: number, north: number, south: number }

const made = new Map<string, T.Material>()
const once = (key: string, make: () => T.Material) => {
  if (!made.has(key)) made.set(key, make())
  return made.get(key)!
}
const solid = (color: string, roughness: number, metalness = 0) =>
  once(color + roughness, () => new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide }))

// Silvering gone black in from the edges, under a film of soap splashes.
const glass = () => once('mirror', () => new T.MeshStandardMaterial({ metalness: .55, roughness: .16, map: canvasMap(128, 192, c => {
  const r = random(19), fall = c.createLinearGradient(0, 0, 128, 192)
  fall.addColorStop(0, '#aab4b2'); fall.addColorStop(.45, '#707c7c'); fall.addColorStop(.55, '#98a2a0'); fall.addColorStop(1, '#4c5654')
  c.fillStyle = fall; c.fillRect(0, 0, 128, 192)
  for (let i = 0; i < 260; i++) {
    const side = r() < .5, x = side ? (r() < .5 ? r() * r() * 22 : 128 - r() * r() * 22) : r() * 128, y = side ? r() * 192 : 192 - r() * r() * 40
    c.fillStyle = `rgba(28,24,16,${.25 + r() * .6})`
    c.beginPath(); c.arc(x, y, .5 + r() * r() * 5, 0, 7); c.fill()
  }
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(226,224,206,${r() * .35})`; c.beginPath(); c.arc(r() * 128, 110 + r() * 82, r() * 2, 0, 7); c.fill() }
}) }))

// Rust carried down the wall by drips: a dark seed at the fixing, then thinning tails.
const rustRun = () => once('rust-run', () => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .7,
  polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(64, 256, c => {
    const r = random(53)
    for (let i = 0; i < 46; i++) {
      let x = 32 + (r() - .5) * 26 * r()
      const long = 30 + r() * r() * 220, wide = 1 + r() * 4
      for (let y = 4; y < long; y += 3) {
        x += (r() - .5) * 1.2
        c.fillStyle = `rgba(${96 + r() * 50 | 0},${44 + r() * 24 | 0},12,${.34 * (1 - y / long)})`
        c.fillRect(x, y, wide * (1 - .6 * y / long), 3.5)
      }
    }
  }) }))

export function washroomFittings(parent: T.Object3D, faces: Faces, floor: number, seed: number, squat: boolean) {
  const g = new T.Group(), { west, east, north, south } = faces, mid = (west + east) / 2
  const add = (geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geo, material)
    m.position.set(x, y, z)
    m.receiveShadow = true
    g.add(m)
    return m
  }
  const bakelite = solid('#2e1d12', .35), cream = solid('#bdb49c', .45), tin = solid('#77756a', .45, .65), nail = solid('#4a3a2a', .6, .5)

  // North: the switch on its wooden block beside the frame, its flex cleated up to the ceiling.
  const sx = east - .062, sy = floor + 1.52
  box(g, [sx, sy, north + .008], [.075, .095, .016], '#4c3623')
  add(new T.CylinderGeometry(.027, .03, .022, 18).rotateX(Math.PI / 2), bakelite, sx, sy, north + .027)
  rod(g, [sx, sy - .004, north + .036], [sx, sy + .018, north + .052], .0045, '#8d7040', 8)
  wire(g, [[sx, sy + .046, north + .012], [sx + .004, sy + .5, north + .008], [sx, floor + 2.52, north + .01]], .0042, '#1d1915')
  for (const y of [sy + .2, sy + .55, sy + .86]) box(g, [sx + .002, y, north + .01], [.022, .012, .014], '#b9b2a0')
  // East: a shaving mirror in a tin frame above the things by the basin, hung on a nail by a loop of wire.
  const mz = north + .14, my = floor + 1.5
  add(new T.PlaneGeometry(.128, .19), glass(), east - .014, my, mz).rotation.y = -Math.PI / 2
  box(g, [east - .007, my, mz], [.008, .2, .138], '#5d5a50')
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(.012, .012, .148), tin, east - .012, my + s * .1, mz)
    add(new T.BoxGeometry(.012, .2, .012), tin, east - .012, my, mz + s * .068)
  }
  wire(g, [[east - .006, my + .1, mz - .04], [east - .006, my + .15, mz], [east - .006, my + .1, mz + .04]], .0016, '#8a877c')
  rod(g, [east, my + .148, mz], [east - .014, my + .152, mz], .004, '#4a3a2a', 6)

  // South: rust bled from the cistern's brackets, or from the low tank's fixings.
  const top = floor + (squat ? 1.12 : .7), long = squat ? .5 : .4
  for (const [i, x] of (squat ? [mid - .175, mid + .175] : [mid - .2, mid + .2]).entries())
    add(new T.PlaneGeometry(.085, long * (i ? .8 : 1)), rustRun(), x, top - long * (i ? .4 : .5), south - .0025).rotation.y = Math.PI

  // South too: a string bag of bath things on a nail in the corner past the cistern.
  const hx = east - .1, hy = floor + 1.9, out = (d: number) => south - d
  rod(g, [hx, hy, south], [hx, hy + .006, out(.04)], .005, '#4a3a2a', 6)
  for (const s of [-1, 1]) wire(g, [[hx, hy + .004, out(.032)], [hx + s * .03, hy - .1, out(.04)], [hx + s * .04, hy - .2, out(.036)]], .002, '#8d3428')
  for (let k = -2; k <= 2; k++) wire(g, [[hx - .042, hy - .2, out(.036)], [hx + k * .019, hy - .29, out(.04 + (2 - Math.abs(k)) * .018)], [hx + .042, hy - .2, out(.036)]], .0016, '#8d3428')
  add(new T.BoxGeometry(.055, .032, .03), solid('#c79a4a', .35), hx - .008, hy - .25, out(.032)).rotation.z = .3
  add(new T.SphereGeometry(.024, 10, 8).scale(1.1, .8, .8), solid('#b8aa86', .95), hx + .012, hy - .222, out(.032))

  // West: the household's enamel wash basin, hung by its rim, its foot to the room.
  const bz = north + .7, by = floor + 1.95, ware = solid(['#a9b4ac', '#b9b29a', '#8f3a2e'][seed % 3], .2)
  const bowl = new T.LatheGeometry([[.001, .062], [.098, .06], [.108, .066], [.118, .055], [.15, .012], [.17, .004]].map(([r, h]) => new T.Vector2(r, h)), 32)
  add(bowl.rotateZ(-Math.PI / 2), ware, west + .004, by, bz)
  add(new T.TorusGeometry(.168, .006, 8, 40).rotateY(Math.PI / 2), solid('#27395c', .3), west + .01, by, bz)
  // Chips through to the black iron along the rim.
  const r = random(seed * 17 + 5)
  for (let i = 0; i < 5; i++) {
    const a = r() * Math.PI * 2
    add(new T.SphereGeometry(.004 + r() * .004, 8, 6).scale(.45, 1, 1), nail, west + .016, by + Math.sin(a) * .168, bz + Math.cos(a) * .168)
  }
  rod(g, [west, by + .178, bz], [west + .028, by + .182, bz], .005, '#4a3a2a', 6)
  wire(g, [[west + .012, by + .166, bz - .02], [west + .022, by + .188, bz], [west + .012, by + .166, bz + .02]], .002, '#8a877c')
  // The streak its drips have left below.
  add(new T.PlaneGeometry(.07, .34), rustRun(), west + .002, by - .33, bz + .02).rotation.y = Math.PI / 2
  // Cream china knobs finish the nails.
  for (const [x, y, z] of [[hx, hy + .007, south - .044], [east - .018, my + .153, mz]]) add(new T.SphereGeometry(.007, 8, 6), cream, x, y, z)
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
