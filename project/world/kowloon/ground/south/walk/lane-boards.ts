import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shopFinish } from '../../../../../materials/shop-finish'

// Cutout goods-4: a zinc sheet and old timber leaning by the sacks, and a length laid across in front.
export function oldBoards(g: T.Group) {
  const zinc = shopFinish('zinc', .45, .55, '#c4c4c0', 1)
  const iron = new T.MeshStandardMaterial({ map: zinc.map, color: '#5a3a26', metalness: .6, roughness: .6 })
  const add = (geometry: T.BufferGeometry, finish: T.Material, at: [number, number, number], turn: [number, number, number]) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(...at)
    mesh.rotation.set(...turn)
    g.add(mesh)
    return mesh
  }
  // A thin sheet: rippled, with one top corner folded forward.
  const sheet = new T.BoxGeometry(.4, .52, .003, 24, 20, 1), p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), fold = Math.max(0, x / .2 + y / .26 - 1.35)
    p.setZ(i, p.getZ(i) + .004 * Math.sin(x * 62) + .002 * Math.sin(y * 23 + x * 9) + .09 * fold * fold)
  }
  sheet.computeVertexNormals()
  add(sheet, zinc, [-.58, .46, -.1], [-.14, .06, -.16])
  // Timber: end cuts are never square, and old nails stay in.
  const plank = (w: number, h: number, d: number, seed: number, tint: string) => {
    const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(h, d) * .18), at = geometry.attributes.position, uv = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i)
      if (Math.abs(x) > w * .46) at.setX(i, x + .009 * Math.sin(y * 71 + seed) * Math.sign(x))
      uv.setXY(i, x * 1.6 + seed * .37, (y + at.getZ(i)) * 3 + seed * .53)
    }
    geometry.computeVertexNormals()
    return { geometry, finish: shopFinish('greyboard', .88, 0, tint, 2) }
  }
  const nail = new T.CylinderGeometry(.006, .006, .003, 8).rotateX(Math.PI / 2)
  const board = (w: number, h: number, d: number, seed: number, tint: string, at: [number, number, number], turn: [number, number, number]) => {
    const { geometry, finish } = plank(w, h, d, seed, tint), mesh = add(geometry, finish, at, turn)
    for (const s of [-1, 1]) {
      const head = new T.Mesh(nail, iron)
      head.position.set(s * (w / 2 - .035), s * h * .18, d / 2 + .001)
      mesh.add(head)
    }
  }
  // Two loose planks side by side, leaning the way the old slab did.
  const lean = new T.Group()
  lean.position.set(-.52, .24, .14)
  lean.rotation.set(-.55, .1, .08)
  g.add(lean)
  for (const [i, tint] of ['#c2b49c', '#a89a84'].entries()) {
    const { geometry, finish } = plank(.56 - i * .05, .145, .024, i + 2, tint), mesh = new T.Mesh(geometry, finish)
    mesh.position.set(i * .018, i * .152 - .076, i * .004)
    mesh.rotation.z = i * .025
    lean.add(mesh)
    for (const s of [-1, 1]) {
      const head = new T.Mesh(nail, iron)
      head.position.set(s * .23, .02 * s, .0135)
      mesh.add(head)
    }
  }
  board(.66, .065, .09, 5, '#8a6c50', [-.45, .09, .3], [0, 0, .09])
  board(.3, .16, .2, 7, '#94785a', [.28, .08, .24], [0, 0, 0])
}
