import * as T from 'three'
import { dentistChair } from '../../../../components/props/dentist-chair'
import { tag } from '../../../../../engine/tag'

// The model's chair stands at this spot in the room, turned towards the door and a little to the east (P17).
const at = new T.Vector3(-.95, 0, 2.23), turn = -.43

// Is a separate piece of the merged model part of its chair? The box is in the room's frame.
function chair(box: T.Box3, material: string) {
  if (!/clinic_(vinyl|foot|enamel)|shop_vcol/.test(material)) return false
  const size = box.getSize(new T.Vector3()), centre = box.getCenter(new T.Vector3())
  if (Math.max(size.x, size.y, size.z) > .9 || centre.y > 1.65) return false
  return Math.hypot(centre.x - at.x, centre.z - at.z) < (centre.y < .6 ? .68 : .5)
}

// Take the model's chair out of its meshes, piece by piece, and stand the shared one there.
export function fitChair(room: T.Group) {
  room.updateWorldMatrix(true, true)
  const toRoom = room.matrixWorld.clone().invert(), p = new T.Vector3()
  room.traverse(o => {
    const mesh = o as T.Mesh, name = (mesh.material as T.Material | undefined)?.name ?? ''
    // The unit and lamp arm are the same yellowed enamel as the chair, a shade off the white tiles behind them.
    if (mesh.isMesh && /clinic_enamel/.test(name)) { const paint = mesh.material as T.MeshStandardMaterial; paint.color.set('#e2d6b4'); paint.roughness = .3 }
    if (!mesh.isMesh || !/clinic_(vinyl|foot|enamel)|shop_vcol/.test(name)) return
    const source = mesh.geometry, place = source.getAttribute('position'), matrix = toRoom.clone().multiply(mesh.matrixWorld)
    const index = source.index?.array ?? Array.from({ length: place.count }, (_, i) => i)
    const parent: number[] = [], seen = new Map<string, number>(), where: T.Vector3[] = []
    const find = (i: number): number => parent[i] === i ? i : (parent[i] = find(parent[i]))
    for (let i = 0; i < place.count; i++) {
      where.push(p.fromBufferAttribute(place, i).applyMatrix4(matrix).clone())
      const key = where[i].toArray().map(v => Math.round(v * 500)).join()
      parent.push(seen.get(key) ?? i)
      if (!seen.has(key)) seen.set(key, i)
    }
    for (let i = 0; i < index.length; i += 3) for (const k of [1, 2]) parent[find(index[i + k])] = find(index[i])
    const boxes = new Map<number, T.Box3>()
    for (let i = 0; i < index.length; i++) {
      const piece = find(index[i])
      if (!boxes.has(piece)) boxes.set(piece, new T.Box3())
      boxes.get(piece)!.expandByPoint(where[index[i]])
    }
    const keep: number[] = []
    for (let i = 0; i < index.length; i += 3) if (!chair(boxes.get(find(index[i]))!, name)) keep.push(index[i], index[i + 1], index[i + 2])
    if (keep.length === index.length) return
    mesh.geometry = new T.BufferGeometry()
    for (const [key, attribute] of Object.entries(source.attributes)) mesh.geometry.setAttribute(key, attribute)
    mesh.geometry.setIndex(keep)
  })
  const made = dentistChair()
  made.position.copy(at); made.rotation.y = turn
  room.add(tag(made, 'shop-dentist-chair'))
}
