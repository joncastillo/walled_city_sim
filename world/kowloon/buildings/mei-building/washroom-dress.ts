import * as T from 'three'
import { box, glow, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { washTile } from '../../../../components/plumbing/wash-corner/tile'

// What a shared wash room upstairs is lined with: a glazed dado against the splash, a tiled floor falling
// to a brass trap, a bare bulb, and the few things left on a shelf and rail. All invented, after the period.
let pool: T.Material | undefined
const brass = new T.MeshStandardMaterial({ color: '#a8864c', roughness: .32, metalness: .75 })
const dark = new T.MeshStandardMaterial({ color: '#14110c', roughness: .3 })
const wood = new T.MeshStandardMaterial({ color: '#8a6a44', roughness: .7 })
const cloth = new T.MeshStandardMaterial({ color: '#b9a58c', roughness: .95, side: T.DoubleSide })
const soap = new T.MeshStandardMaterial({ color: '#c99a3c', roughness: .35 })
const enamel = new T.MeshStandardMaterial({ color: '#e4e0d2', roughness: .22 })
const blue = new T.MeshStandardMaterial({ color: '#35507c', roughness: .3 })

// tiles: 'flat' against the plain walls, 'proud' just clear of the modelled wall skin, 'none' where that skin is left bare.
export function washDress(parent: T.Object3D, t: { west: number, east: number, north: number, south: number }, floor: number, seed: number, tiles: 'flat' | 'proud' | 'none' = 'flat') {
  const g = new T.Group()
  const west = t.west + .05, east = t.east - .05, north = t.north + .05, south = t.south
  const wide = east - west, deep = south - north, mid = (west + east) / 2, tall = 1.35
  const off = tiles === 'proud' ? .009 : .004
  const lay = (w: number, h: number, at: [number, number, number], turn: number, flat = false) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), washTile(w, h, flat))
    m.position.set(...at)
    if (flat) m.rotation.x = -Math.PI / 2
    else m.rotation.y = turn
    g.add(m)
  }
  if (tiles !== 'none') {
    lay(wide, tall, [mid, floor + tall / 2, south - off], Math.PI)
    lay(deep, tall, [west + off, floor + tall / 2, north + deep / 2], Math.PI / 2)
    lay(deep, tall, [east - off, floor + tall / 2, north + deep / 2], -Math.PI / 2)
    // A rounded capping course finishes the tiles.
    rod(g, [west, floor + tall, south - off - .008], [east, floor + tall, south - off - .008], .014, blue, 8)
    for (const x of [west + off + .008, east - off - .008]) rod(g, [x, floor + tall, north], [x, floor + tall, south], .014, blue, 8)
  }
  // The modelled floor brings its own screed and drain.
  if (tiles === 'flat') {
    lay(wide, deep, [mid, floor + .006, north + deep / 2], 0, true)
    rod(g, [mid + .2, floor + .006, north + .42], [mid + .2, floor + .012, north + .42], .058, brass, 20)
    for (let k = -2; k <= 2; k++) box(g, [mid + .2 + k * .017, floor + .013, north + .42], [.007, .002, .085 - Math.abs(k) * .015], dark)
  }
  // Shelf with soap, an enamel mug and its brush.
  const sy = floor + tall + .14, sx = west + .28
  box(g, [sx, sy, south - .065], [.36, .024, .12], wood)
  for (const s of [-1, 1]) box(g, [sx + s * .15, sy - .045, south - .02], [.02, .08, .03], wood)
  box(g, [sx - .09, sy + .028, south - .07], [.085, .03, .055], soap)
  rod(g, [sx + .08, sy + .012, south - .07], [sx + .08, sy + .11, south - .07], .038, enamel, 16)
  rod(g, [sx + .08, sy + .11, south - .07], [sx + .08, sy + .116, south - .07], .041, blue, 16)
  rod(g, [sx + .07, sy + .03, south - .07], [sx + .12, sy + .2, south - .06], .006, seed % 2 ? '#b8443a' : '#3f7a5c', 6)
  // A thin towel over a rail on the west wall.
  const rz = north + deep * .5, ry = floor + 1.62, rx = west + .072
  rod(g, [rx, ry, rz - .2], [rx, ry, rz + .2], .009, brass, 8)
  for (const s of [-1, 1]) rod(g, [west, ry, rz + s * .2], [rx, ry, rz + s * .2], .008, brass, 6)
  for (const [off, long] of [[.014, .52], [-.014, .4]]) {
    const towel = new T.PlaneGeometry(.3, long, 10, 8), p = towel.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 38 + seed) * .011 * (.4 - p.getY(i) / long))
    towel.computeVertexNormals()
    const m = new T.Mesh(towel, cloth)
    m.position.set(rx + off, ry - long / 2, rz)
    m.rotation.y = Math.PI / 2
    g.add(m)
  }
  // A bare bulb on its flex, and the yellow patch it throws on the wall behind.
  const bx = mid - .16, bz = south - .17, by = floor + 2.02
  wire(g, [[bx, floor + 2.5, bz], [bx + .012, by + .24, bz], [bx, by + .06, bz]], .005, '#22180f')
  rod(g, [bx, by + .03, bz], [bx, by + .075, bz], .024, '#3a2c1c', 10)
  const bulb = new T.Mesh(new T.SphereGeometry(.036, 12, 10), glow('#ffdc9a', 1.6))
  bulb.position.set(bx, by, bz)
  g.add(bulb)
  pool ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 128, c => {
    const f = c.createRadialGradient(64, 64, 3, 64, 64, 63)
    f.addColorStop(0, 'rgba(150,108,54,.75)'); f.addColorStop(.35, 'rgba(96,68,34,.35)'); f.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = f; c.fillRect(0, 0, 128, 128)
  }) })
  const spill = new T.Mesh(new T.PlaneGeometry(wide, 1.3), pool)
  spill.position.set(mid, by - .05, south - .008)
  spill.rotation.y = Math.PI
  g.add(spill)
  // Lit live: these stand outside the baked floors.
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
