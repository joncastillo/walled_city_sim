// What a large family hangs out of reach from a pole under the ceiling: a woven nylon carrier in red, white and blue,
// a lidded rattan basket, and wind-dried sausages for the winter. Set on the 'mei-hungbags' piece, in its frame: the
// pole runs along x at y 0 of the bags' rail. Inferred from period homes.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../materials/canvas-map'
import { fine } from '../../materials/fine'
import { random } from '../../../engine/objects'

type V = [number, number, number]

let woven: T.MeshStandardMaterial | undefined, cane: T.MeshStandardMaterial | undefined

function add(to: T.Object3D, shape: T.BufferGeometry, material: T.Material, at: V = [0, 0, 0], turn: V = [0, 0, 0]) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn)
  to.add(mesh)
  return mesh
}
const tube = (points: V[], radius: number, along = 40) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), along, radius, 8)

// The nylon sheet of the carrier: broad and narrow bands crossing, the weave's ridges, scuffed white at the folds.
function nylon() {
  return woven ??= (() => {
    const map = canvasMap(256, 256, c => {
      const r = random(61)
      c.fillStyle = '#d8d4c6'
      c.fillRect(0, 0, 256, 256)
      for (const [colour, from, wide] of [['#2b4f93', 0, 30], ['#a8352c', 36, 8], ['#2b4f93', 50, 8], ['#a8352c', 76, 30]] as const)
        for (let at = from; at < 256; at += 128) {
          c.fillStyle = colour + 'b4'
          c.fillRect(at, 0, wide, 256)
          c.fillRect(0, at, 256, wide)
        }
      c.fillStyle = 'rgba(30,24,16,.2)'
      for (let i = 0; i < 256; i += 4) {
        c.fillRect(i, 0, 1, 256)
        c.fillRect(0, i, 256, 1)
      }
      for (let i = 0; i < 240; i++) {
        c.fillStyle = r() < .4 ? `rgba(255,252,240,${r() * .5})` : `rgba(48,36,20,${r() * .22})`
        c.fillRect(r() * 256, r() * 256, 1 + r() * 7, 1 + r() * 3)
      }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .55, side: T.DoubleSide })
  })()
}

export function hungThings(g: T.Object3D, rail: number) {
  const bamboo = cane ??= new T.MeshStandardMaterial({ map: fine('tape'), color: '#c2a05e', roughness: .45 })
  const node = new T.MeshStandardMaterial({ color: '#6e5428', roughness: .6 })
  const cord = new T.MeshStandardMaterial({ map: fine('braid'), color: '#a89470', roughness: .9 })
  const z = .034

  // The pole, its joints and the rope lashed round it up to two screw eyes in the slab.
  add(g, new T.CylinderGeometry(.017, .019, 1.58, 14).rotateZ(Math.PI / 2), bamboo, [0, rail, .012])
  for (const x of [-.7, -.21, .22, .72]) add(g, new T.TorusGeometry(.0185, .004, 8, 20), node, [x, rail, .012], [0, Math.PI / 2, 0])
  for (const x of [-.755, .755]) {
    add(g, tube([[x, rail - .02, .012], [x + .006, rail + .4, .012], [x, rail + .79, .012]], .004, 12), cord)
    for (let k = 0; k < 4; k++) add(g, new T.TorusGeometry(.021, .0038, 6, 18), cord, [x - .012 + k * .008, rail, .012], [0, Math.PI / 2 + .12, 0])
    add(g, new T.TorusGeometry(.016, .004, 8, 16), node, [x, rail + .8, .012])
  }

  // The carrier: a soft, full oblong with its two loop handles over the pole and a zip along the top.
  const x = .56, wide = .27, high = .22, deep = .13, top = rail - .15
  const sack = new RoundedBoxGeometry(wide, high, deep, 6, .035), at = sack.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), up = py / high + .5
    // Bellied low, drawn together at the mouth, creased where it has been folded away.
    const belly = 1 + .32 * Math.sin(Math.PI * Math.min(1, up * 1.2)) * Math.cos(px / wide * 2.2)
    const crease = .004 * Math.sin(px * 70 + py * 30) + .0025 * Math.sin(py * 110 - px * 40)
    at.setXYZ(i, px * (1 - .07 * up) + crease, py - .012 * Math.cos(px / wide * 3) * (up > .9 ? 1 : 0), pz * belly * (1 - .55 * up * up) + crease)
  }
  sack.computeVertexNormals()
  add(g, sack, nylon(), [x, top - high / 2, z + .045])
  for (const s of [-1, 1]) add(g, tube([[x - .07, top - .03, z + .045 + s * .028], [x - .045, rail - .03, z + s * .02], [x, rail + .022, .012 + s * .012],
    [x + .045, rail - .03, z + s * .02], [x + .07, top - .03, z + .045 + s * .028]], .0055), new T.MeshStandardMaterial({ color: '#2b3f70', roughness: .6 }))
  add(g, new T.BoxGeometry(wide * .86, .007, .012), node, [x, top + .001, z + .045])

  // The rattan basket, its ribs and rim, a domed lid, on a wire bail.
  const bx = -.62, foot = rail - .43
  const weave = new T.MeshStandardMaterial({ map: fine('braid'), color: '#a47a40', roughness: .7, side: T.DoubleSide })
  add(g, new T.LatheGeometry([[0, 0], [.07, .004], [.098, .05], [.105, .13], [.1, .15]].map(([r, y]) => new T.Vector2(r, y)), 30), weave, [bx, foot, z + .07])
  for (let k = 0; k < 8; k++) add(g, new T.TorusGeometry(.075 + .03 * Math.sin((k + 1) / 9 * Math.PI * .8), .0034, 6, 36), weave, [bx, foot + .012 + k * .018, z + .07], [Math.PI / 2, 0, 0])
  add(g, new T.SphereGeometry(.106, 30, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .42, 1), weave, [bx, foot + .15, z + .07])
  add(g, new T.TorusGeometry(.105, .008, 8, 40), bamboo, [bx, foot + .15, z + .07], [Math.PI / 2, 0, 0])
  add(g, new T.SphereGeometry(.016, 12, 8), node, [bx, foot + .2, z + .07])
  add(g, tube([[bx - .105, foot + .14, z + .07], [bx - .07, foot + .3, z + .05], [bx, rail + .022, .012], [bx + .07, foot + .3, z + .05], [bx + .105, foot + .14, z + .07]], .004), node)

  // Lap cheong in pairs, looped over the pole on red string: dark, mottled with their fat.
  const meat = new T.MeshStandardMaterial({ color: '#6e2418', roughness: .28, map: fine('leaf'), bumpMap: fine('leaf'), bumpScale: 2 })
  const string = new T.MeshStandardMaterial({ color: '#8d2a1e', roughness: .9 })
  const r = random(83)
  for (let i = 0; i < 5; i++) {
    const sx = -.48 + i * .022 + (i > 2 ? .008 : 0), long = .19 + r() * .05
    for (const s of [-1, 1]) {
      const from = rail - .045 - r() * .02, bend = (r() - .5) * .022
      add(g, tube([[sx + s * .006, from, z + s * .013], [sx + bend, from - long / 2, z + s * .019], [sx + bend * .3, from - long, z + s * .014]], .0095, 20), meat)
      for (const y of [from, from - long]) add(g, new T.SphereGeometry(.0098, 10, 8), meat, [sx + (y === from ? s * .006 : bend * .3), y, z + s * (y === from ? .013 : .014)])
      add(g, tube([[sx + s * .006, from, z + s * .013], [sx, rail + .019, .012]], .0016, 3), string)
    }
  }
}
