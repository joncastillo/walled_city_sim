import * as T from 'three'
import { nameDentist } from '../shared/lane-docs'
import { laneClinic } from './lane-clinic'
export { repaint } from './prints'
import { washOut } from './plan'

// Fixed source frame of the merged model and its pavement.
const source = new T.Vector3(15.15, 0, 5.115)

export function fitDentist(dentist: T.Group, low: boolean, eastLimit: number) {
  const offset = source.clone().sub(dentist.position)
  moveTrough(dentist, offset)
  // Keep the hanging stripe inside the frontage.
  dentist.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.Material).name !== 'tex_clinic_stripe_ffffff') return
    const at = mesh.geometry.attributes.position, p = new T.Vector3(), kept: number[] = []
    const index = mesh.geometry.index?.array ?? Array.from({ length: at.count }, (_, i) => i)
    for (let i = 0; i < index.length; i += 3)
      if (p.fromBufferAttribute(at, index[i]).applyMatrix4(mesh.matrixWorld).x < eastLimit)
        kept.push(index[i], index[i + 1], index[i + 2])
    mesh.geometry = mesh.geometry.clone()
    mesh.geometry.setIndex(kept)
  })
  nameDentist(dentist)
  // Low has no lamps inside the clinic, so its printed and painted surfaces carry more of their own colour there.
  if (low) dentist.traverse(o => {
    const mat = (o as T.Mesh).material as T.MeshStandardMaterial | undefined
    if (!mat?.isMeshStandardMaterial || mat.transparent || mat.name === 'shop_glow') return
    mat.emissive = mat.color.clone()
    mat.emissiveMap = mat.map
    mat.emissiveIntensity = mat.map ? .3 : .07
    mat.needsUpdate = true
  })
  const pavement = laneClinic()
  pavement.position.sub(offset)
  return pavement
}

// The clinic's model is merged by material, so it is taken apart into its separate pieces. Its own pavement,
// notched round the trough, is dropped (lane-clinic.ts lays a new one). What stands out in the trough's space, the
// post, buckets and cloths, goes south by washOut. The window displays stay.
function moveTrough(root: T.Group, offset: T.Vector3) {
  const p = new T.Vector3()
  root.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || /paving|frontwall|inwall/.test((mesh.material as T.Material).name)) return
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
    const at = geometry.attributes.position, world: T.Vector3[] = [], parent: number[] = [], seen = new Map<string, number>()
    const find = (i: number): number => parent[i] === i ? i : (parent[i] = find(parent[i]))
    for (let i = 0; i < at.count; i++) {
      world.push(p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld).clone())
      const key = world[i].toArray().map(v => Math.round(v * 500)).join()
      parent.push(seen.get(key) ?? i)
      if (!seen.has(key)) seen.set(key, i)
    }
    for (let i = 0; i < at.count; i += 3) for (const k of [1, 2]) parent[find(i + k)] = find(i)
    const pieces = new Map<number, { box: T.Box3, faces: number[] }>()
    for (let i = 0; i < at.count; i += 3) {
      const root = find(i), piece = pieces.get(root) ?? { box: new T.Box3(), faces: [] }
      pieces.set(root, piece)
      piece.faces.push(i)
      for (let k = 0; k < 3; k++) piece.box.expandByPoint(world[i + k])
    }
    const inverse = mesh.matrixWorld.clone().invert(), keep: number[] = []
    let changed = false
    for (const { box, faces } of pieces.values()) {
      // Test in the source model frame, independent of the storefront placement.
      box.translate(offset)
      const middle = box.getCenter(p).z
      const pavement = box.min.x > 11.8 && box.max.x < 18.5 && box.max.y < .23 && box.min.y > -.05 &&
        (middle > 5.75 || box.min.x > 14.6 && box.max.x < 17.4 && box.min.z > 5.18)
      if (pavement) { changed = true; continue }
      const trough = box.min.x > 14.75 && box.max.x < 17.25 && box.max.y < 1.6 && middle > 5.75 && box.max.z < 6.7
      for (const i of faces) {
        keep.push(i, i + 1, i + 2)
        if (!trough) continue
        for (let k = 0; k < 3; k++) {
          p.copy(world[i + k]).z += washOut
          p.applyMatrix4(inverse)
          at.setXYZ(i + k, p.x, p.y, p.z)
        }
        changed = true
      }
    }
    if (!changed) return
    geometry.setIndex(keep)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    mesh.geometry = geometry
  })
}
