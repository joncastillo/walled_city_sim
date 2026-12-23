import * as T from 'three'
import { nameWahSing } from '../shared/lane-docs'
import { laneStore } from './lane-store'

export function fitWahSing(store: T.Group) {
  // Wah Sing's board comes out past the balcony brackets above it.
  const out = new T.Vector3(0, 0, -1).applyQuaternion(store.quaternion)
  store.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.Material).name !== 'tex_sign_store_ffffff') return
    const at = mesh.getWorldPosition(new T.Vector3()).addScaledVector(out, .78)
    mesh.position.copy(mesh.parent!.worldToLocal(at))
  })
  for (const dx of [-.8, .8]) {
    const bar = new T.Mesh(new T.BoxGeometry(.025, .025, 1), new T.MeshStandardMaterial({ color: '#3f3b36' }))
    bar.position.set(dx, 3.3, -.5)
    store.add(bar)
  }
  nameWahSing(store)
  store.add(laneStore(store))
}
