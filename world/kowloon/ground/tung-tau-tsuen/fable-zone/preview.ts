import * as T from 'three'
import { loadCrowd, loadPeople } from '../../../../../components/characters/people'
import { banner } from './banner'
import { builders } from './index'

// One zone object alone on a plain ground, for a worker's screenshots: ?preview=fable&object=lot-3&view=front.
// Views: front (from the road), side, close (the ground floor), top. A 1.7 m grey post stands beside it for scale.
export async function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  const q = new URLSearchParams(location.search), key = q.get('object') ?? 'lot-1', view = q.get('view') ?? 'front'
  // Only the people object needs the figures.
  if (!/^(lot-[1-8]|road-surface|pavement-surface|.*railing.*|overhead-cables|roofscape)$/.test(key)) { await loadPeople(true); await loadCrowd() }
  scene.background = new T.Color('#b9c4cc')
  scene.fog = null
  const sun = new T.DirectionalLight('#fff1dc', 2.4)
  sun.position.set(-6, 14, -10)
  scene.add(new T.HemisphereLight('#dfe9f2', '#8a8274', 1.6), sun)
  const ground = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#77746c', roughness: 1 }))
  scene.add(ground)
  const object = key === 'banner' ? banner() : builders[key]()
  scene.add(object)
  scene.updateMatrixWorld(true)
  object.traverse(o => (o.userData.settle as (() => void) | undefined)?.())
  const box = new T.Box3().setFromObject(object), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
  const post = new T.Mesh(new T.BoxGeometry(.3, 1.7, .2), new T.MeshStandardMaterial({ color: '#6d6d6d' }))
  post.position.set(box.min.x - .5, .85, box.min.z - .3)
  scene.add(post)
  const reach = Math.max(size.x, size.y, 2) * 1.25
  if (view === 'side') camera.position.set(mid.x - reach, mid.y, mid.z - reach * .35)
  else if (view === 'top') camera.position.set(mid.x, mid.y + reach * 1.4, mid.z - .01)
  else if (view === 'close') camera.position.set(mid.x + 1.2, 1.6, box.min.z - 3.4)
  else camera.position.set(mid.x + reach * .25, Math.min(mid.y, 6), box.min.z - reach)
  camera.far = 400
  camera.fov = 55
  camera.updateProjectionMatrix()
  camera.lookAt(view === 'close' ? new T.Vector3(mid.x, 1.5, 0) : mid)
  ;(window as unknown as { fableReady: boolean }).fableReady = true
  return () => {}
}
