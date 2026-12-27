import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

export type Stall = {
  width: number, depth: number, seed: number,
  // Table edge: an oilcloth skirt on the front, or bare apron boards.
  skirt?: string,
  // A pitched sheet on two rear posts. Its colour is the faded paint.
  awning?: { paint: string, stripe: string },
}

// A hawker's table: plank top on angle-iron legs, braced at the ends and back.
// Metres. Origin at the centre of the footprint on the ground, customers at -Z. Top at y = .87.
export function marketStall({ width: w, depth: d, seed, skirt, awning }: Stall) {
  const g = new T.Group(), r = random(seed * 271 + 3)
  const iron = aged('#59564b'), rust = aged('#6e4c36')
  const planks = 5, plank = d / planks
  for (let i = 0; i < planks; i++) {
    const board = box(g, [(r() - .5) * .02, .847 + r() * .004, -d / 2 + plank * (i + .5)], [w - r() * .015, .034, plank - .006], reclaimed(seed + i))
    board.rotation.y = (r() - .5) * .004
  }
  for (const s of [-1, 1]) {
    box(g, [0, .798, s * (d / 2 - .05)], [w - .12, .062, .022], reclaimed(seed + 2))
    box(g, [s * (w / 2 - .07), .798, 0], [.022, .056, d - .12], reclaimed(seed + 1))
  }
  const lx = w / 2 - .09, lz = d / 2 - .065
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // Two thin flanges make the angle section.
    box(g, [sx * lx, .416, sz * (lz + .019)], [.042, .83, .005], iron)
    box(g, [sx * (lx + .019), .416, sz * lz], [.005, .822, .042], iron)
    box(g, [sx * lx, .005, sz * lz], [.07, .01, .07], rust)
  }
  for (const sx of [-1, 1]) {
    rod(g, [sx * lx, .2, -lz], [sx * lx, .2, lz], .009, iron, 7)
    rod(g, [sx * lx, .22, -lz], [sx * lx, .74, lz], .006, rust, 6)
  }
  rod(g, [-lx, .2, lz], [lx, .2, lz], .009, iron, 7)
  rod(g, [-lx, .21, lz], [lx, .74, lz], .006, rust, 6)
  if (skirt) g.add(oilcloth(w - .04, .17, skirt, seed, -d / 2 - .006))
  if (awning) cover(g, w, d, awning, seed)
  return g
}

// A checked table cover tacked along the edge, hanging in shallow folds.
function oilcloth(width: number, drop: number, color: string, seed: number, z: number) {
  const r = random(seed * 97 + 1)
  const map = canvasMap(512, 64, c => {
    c.fillStyle = '#c9c0a6'
    c.fillRect(0, 0, 512, 64)
    c.fillStyle = color + 'a0'
    for (let x = 0; x < 512; x += 24) c.fillRect(x, 0, 12, 64)
    for (let y = 0; y < 64; y += 16) c.fillRect(0, y, 512, 8)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? '#2e22122a' : '#f4ecd430'
      c.fillRect(r() * 512, r() * 64, 1 + r() * 8, 1 + r() * 3)
    }
    const dirt = c.createLinearGradient(0, 20, 0, 64)
    dirt.addColorStop(0, '#2c201000')
    dirt.addColorStop(1, '#2c201090')
    c.fillStyle = dirt
    c.fillRect(0, 0, 512, 64)
  })
  const sheet = new T.PlaneGeometry(width, drop, 48, 4), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), low = .5 - at.getY(i) / drop
    at.setZ(i, -low * (.012 * Math.sin(x * 31 + seed) + .006 * Math.sin(x * 77)) - low * .008)
    at.setY(i, at.getY(i) - low * .008 * Math.sin(x * 19))
  }
  sheet.computeVertexNormals()
  const mesh = new T.Mesh(sheet, new T.MeshStandardMaterial({ map, roughness: .5, side: T.DoubleSide }))
  mesh.position.set(0, .862 - drop / 2, z)
  return mesh
}

// Corrugated tin on an iron frame, with a painted timber fascia at the low front edge.
function cover(g: T.Group, w: number, d: number, { paint, stripe }: { paint: string, stripe: string }, seed: number) {
  const iron = aged('#545046'), r = random(seed * 41 + 9)
  const wide = w + .17, deep = d + .27, pitch = -.17, mid = 2.175
  const rise = (z: number) => mid - z * Math.sin(pitch) - .034
  for (const x of [-w / 2 + .04, w / 2 - .04]) {
    rod(g, [x, .84, d / 2 - .04], [x, rise(d / 2 - .04), d / 2 - .04], .019, iron, 8)
    rod(g, [x, rise(-deep / 2 + .04), -deep / 2 + .04], [x, rise(d / 2 - .04), d / 2 - .04], .013, iron, 7)
    rod(g, [x, 1.66, d / 2 - .04], [x, rise(-.2), -.2], .009, iron, 6)
  }
  for (const z of [-deep / 2 + .06, d / 2 - .04]) rod(g, [-wide / 2 + .04, rise(z), z], [wide / 2 - .04, rise(z), z], .012, iron, 7)
  const map = canvasMap(512, 256, c => {
    c.fillStyle = paint
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 130; i++) {
      const x = r() * 512, y = r() * 256, reach = 4 + r() ** 3 * 70
      const patch = c.createRadialGradient(x, y, 0, x, y, reach)
      patch.addColorStop(0, r() < .6 ? '#6b3a1ab0' : '#c9c4ae60')
      patch.addColorStop(1, '#6b3a1a00')
      c.fillStyle = patch
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < .5 ? '#47280f66' : '#17181433'
      c.fillRect(r() * 512, r() * 200, 1 + r() * 3, 20 + r() * 110)
    }
  })
  const columns = Math.round(wide / .019)
  const sheet = new T.PlaneGeometry(wide, deep, columns, 2)
  sheet.rotateX(-Math.PI / 2)
  const at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, Math.cos((at.getX(i) / wide + .5) * columns * Math.PI / 2) * .011)
  sheet.computeVertexNormals()
  const tin = new T.Mesh(sheet, new T.MeshStandardMaterial({ map, roughness: .55, metalness: .3, side: T.DoubleSide }))
  tin.position.y = mid
  tin.rotation.x = pitch
  g.add(tin)
  const front = -deep / 2 + .02, y = rise(front) - .03
  box(g, [0, y, front], [wide, .1, .022], reclaimed(seed))
  const cloth = new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasMap(512, 64, c => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? '#cfc6aa' : stripe
      c.fillRect(i * 32, 0, 32, 64)
    }
    for (let i = 0; i < 600; i++) {
      c.fillStyle = '#2a20142a'
      c.fillRect(r() * 512, r() * 64, 1 + r() * 9, 1 + r() * 4)
    }
  }) })
  // Scalloped valance hanging off the fascia.
  const valance = new T.PlaneGeometry(wide, .13, 96, 2), v = valance.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i)
    if (v.getY(i) < -.06) v.setY(i, -.065 + .035 * (1 - Math.abs(Math.sin(x * Math.PI / .16))))
    v.setZ(i, .006 * Math.sin(x * 23 + seed))
  }
  valance.computeVertexNormals()
  const hem = new T.Mesh(valance, cloth)
  hem.position.set(0, y - .05, front - .016)
  g.add(hem)
}
