import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { doughSkin, scoop, spilt } from './dressing'

// A hollow timber dusting trough with splayed sides, raised end handles, a flour bed, resting dough,
// a short rolling pin and a bench scraper. Metres; origin under the middle of the bottom board, length on Z.
export function doughTrough({ width = .56, length = .76, height = .15, wood, flour, seed = 3 }:
  { width?: number; length?: number; height?: number; wood: T.Material; flour: T.Material; seed?: number }) {
  const g = new T.Group(), r = random(seed)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  // Rounded boards with their grain along the longest side at true scale.
  const board = (w: number, h: number, d: number) => {
    const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .3), at = geometry.attributes.position, uv = geometry.attributes.uv
    const tile = wood.userData.grain || .8, size = [w, h, d], long = size.indexOf(Math.max(...size))
    const normal = geometry.attributes.normal
    for (let i = 0; i < at.count; i++) {
      const p = [at.getX(i), at.getY(i), at.getZ(i)], n = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs)
      const face = n.indexOf(Math.max(...n))
      const [a, b] = [0, 1, 2].filter(k => k !== face).sort((x, y) => Number(y === long) - Number(x === long))
      uv.setXY(i, p[a] / tile + .31, p[b] / tile + .17)
    }
    return geometry
  }
  const thick = .026, splay = .045, lean = Math.atan(splay / height), slant = Math.hypot(splay, height)
  const floorW = width - splay * 2, floorL = length - splay * 2
  add(board(floorW, .024, floorL), wood, 0, .012, 0)
  for (const s of [-1, 1]) {
    add(board(thick, slant, length - .02), wood, s * (floorW / 2 + splay / 2 - thick / 2), height / 2, 0).rotation.z = -s * lean
    add(board(width - .05, slant, thick), wood, 0, height / 2, s * (floorL / 2 + splay / 2 - thick / 2)).rotation.x = s * lean
    // A thicker rail across each end, to lift it by, held by two pegs.
    const end = s * (length / 2 - .004)
    add(board(width + .03, .032, .042), wood, 0, height - .012, end)
    for (const x of [-width * .36, width * .36]) add(new T.CylinderGeometry(.007, .007, .006, 8), wood, x, height + .006, end)
  }
  // The bed of dusting flour, drifted a little, stopping inside the walls.
  const bedW = width - splay - thick * 2 + .006, bedL = length - splay - thick * 2 + .006
  const bed = new T.PlaneGeometry(bedW, bedL, 26, 36).rotateX(-Math.PI / 2), at = bed.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    at.setY(i, .006 * Math.sin(x * 31 + 1) * Math.sin(z * 23) + .004 * Math.sin(z * 57 + x * 41) + (r() - .5) * .003)
  }
  bed.computeVertexNormals()
  add(bed, flour, 0, .058, 0)
  // Dough resting under its own weight: flat below, a soft uneven dome above.
  const dough = doughSkin(seed)
  const lump = (x: number, z: number, rx: number, ry: number, rz: number, turn: number) => {
    const shape = new T.SphereGeometry(1, 40, 24), p = shape.attributes.position, a = r() * 6
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i)
      const k = 1 + .07 * Math.sin(u * 3.1 + a) * Math.sin(w * 4.3) + .035 * Math.sin(u * 9 + w * 7 + v * 5 + a)
      const crease = .12 * Math.exp(-(((u * .6 + w - .15) / .09) ** 2)) * Math.max(0, v)
      p.setXYZ(i, u * rx * k, (v < 0 ? v * .25 : v - crease) * ry * k, w * rz * k)
    }
    shape.computeVertexNormals()
    add(shape, dough, x, .062 + ry * .2, z).rotation.y = turn
  }
  lump(-.02, -.12, .14, .085, .16, .4)
  lump(.07, .1, .075, .05, .085, -.6)
  // Rolling pin lying across the near end.
  const pin = new T.LatheGeometry([[0, -.24], [.011, -.238], [.013, -.19], [.009, -.175], [.024, -.165], [.026, 0], [.024, .165], [.009, .175], [.013, .19], [.011, .238], [0, .24]]
    .map(([x, y]) => new T.Vector2(x, y)), 18)
  add(pin, wood, .01, .088, .23).rotation.set(0, .22, Math.PI / 2)
  // Steel scraper with a timber grip, left standing in the flour.
  const blade = new T.MeshStandardMaterial({ color: '#8d8f88', metalness: .75, roughness: .38 })
  add(new T.BoxGeometry(.085, .07, .0025), blade, -.12, .09, .12).rotation.set(-.5, .5, 0)
  add(new RoundedBoxGeometry(.095, .028, .022, 2, .009), wood, -.129, .13, .103).rotation.set(-.5, .5, 0)
  // Crumbs of dry dough in the flour.
  const crumb = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 40; i++) {
    const c = add(crumb.clone(), dough, (r() - .5) * (bedW - .06), .063, (r() - .5) * (bedL - .06))
    c.scale.setScalar(.003 + r() * .006)
    c.rotation.set(r() * 3, r() * 3, r() * 3)
  }
  scoop(g, floorW * .27, .066, -floorL * .34, seed)
  spilt(g, width, length, height, seed)
  return g
}
