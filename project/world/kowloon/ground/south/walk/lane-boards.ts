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
    // Rest the lowest part of each uneven cut just above the floor.
    mesh.position.y += .001 - new T.Box3().setFromObject(mesh, true).min.y
    mesh.castShadow = mesh.receiveShadow = true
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
  add(sheet, zinc, [-.612, 0, -.145], [-.38, 0, 0])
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
      head.position.set(s * (w / 2 - .035), s * h * .18, d / 2 + .0018)
      mesh.add(head)
    }
  }
  // Stand the planks on their cut ends, short of the folded corner of the zinc.
  board(.49, .145, .024, 2, '#c2b49c', [-.715, 0, -.05], [-.61, 0, Math.PI / 2])
  board(.42, .145, .024, 3, '#a89a84', [-.554, 0, -.041], [-.64, 0, Math.PI / 2])
  board(.66, .065, .09, 5, '#8a6c50', [-.46, 0, .265], [0, .025, 0])
  board(.3, .16, .15, 7, '#94785a', [.28, 0, .284], [0, 0, 0])
}
