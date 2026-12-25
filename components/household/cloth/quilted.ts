// Cloth with real thickness: a blanket, towel or jacket panel with a face, a back, a rounded bound edge and
// rows of stitching. The caller gives the middle surface, so the folds and the drape are its own.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Sets p to the point at u, v (0 to 1) and returns where that point lies on the flat cloth, in metres.
 *  u runs along +X and v along +Z while the cloth lies flat, face up. */
export type Surface = (u: number, v: number, p: T.Vector3) => [number, number]

export type Quilted = {
  thick: number, face: T.Material, back?: T.Material, edge: T.Material, nu?: number, nv?: number,
  /** Metres of flat cloth to one repeat of the print. */
  tile?: number,
  /** The binding's radius as a share of the thickness. Below .66 suits only a smooth, gentle outline. */
  rim?: number,
}

function mesh(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material) {
  const made = new T.Mesh(geometry, material)
  g.add(made)
  return made
}

export function quilted(g: T.Object3D, surface: Surface, { thick, face, back = face, edge, nu = 36, nv = 24, tile = .6, rim = .66 }: Quilted) {
  const row = nu + 1, mid: T.Vector3[] = [], uv: number[] = [], index: number[] = [], under: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = new T.Vector3(), [s, t] = surface(i / nu, j / nv, p)
    mid.push(p)
    uv.push(s / tile, t / tile)
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1
    index.push(a, c, b, b, c, d)
    under.push(a, b, c, b, d, c)
  }
  const sheet = (positions: T.Vector3[], faces: number[]) => {
    const geometry = new T.BufferGeometry().setFromPoints(positions)
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setIndex(faces)
    geometry.computeVertexNormals()
    return geometry
  }
  const normal = sheet(mid, index).attributes.normal
  const offset = (side: number) => mid.map((p, i) => new T.Vector3().fromBufferAttribute(normal, i).multiplyScalar(side * thick / 2).add(p))
  mesh(g, sheet(offset(1), index), face)
  mesh(g, sheet(offset(-1), under), back)
  // Once round the outline: the binding closes the gap between face and back.
  const round: T.Vector3[] = []
  for (let i = 0; i < nu; i++) round.push(mid[i])
  for (let j = 0; j < nv; j++) round.push(mid[j * row + nu])
  for (let i = nu; i > 0; i--) round.push(mid[nv * row + i])
  for (let j = nv; j > 0; j--) round.push(mid[j * row])
  const path = new T.CatmullRomCurve3(round, true, 'centripetal')
  mesh(g, new T.TubeGeometry(path, Math.ceil(round.length * 1.5), thick * rim, 6, true), edge)
}

/** A row of running stitches lying along the points, joined into one mesh. */
export function stitches(g: T.Object3D, points: T.Vector3[], material: T.Material, length = .008, gap = .005, radius = .0009) {
  const path = new T.CatmullRomCurve3(points, false, 'centripetal'), total = path.getLength(), dashes: T.BufferGeometry[] = []
  const up = new T.Vector3(0, 1, 0), turn = new T.Quaternion()
  for (let at = 0; at + length < total; at += length + gap) {
    const from = path.getPointAt(at / total), to = path.getPointAt((at + length) / total)
    const dash = new T.CylinderGeometry(radius, radius, from.distanceTo(to), 4, 1, true)
    dash.applyQuaternion(turn.setFromUnitVectors(up, to.clone().sub(from).normalize()))
    dash.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
    dashes.push(dash)
  }
  if (dashes.length) mesh(g, mergeGeometries(dashes), material)
}
