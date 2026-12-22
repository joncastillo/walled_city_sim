import * as T from 'three'
import { hungTube } from '../../../../../components/household/hung-tube'
import { originalShop } from '../../../north-block/original-shops'
import { laneClinic } from '../../../shops/dentist/lane-clinic'
import { studyShops } from './study-shops'
import { laneGoods } from './lane-goods'
import { laneStore } from '../../../shops/wah-sing/lane-store'
import { align, mid } from '../../../survey/south'
import { street } from './plan'
import { nameDentist, nameWahSing } from './lane-docs'
import { tag } from '../../../../../engine/tag'
import { laneStudyGoods } from './lane-studies-goods'
import { laneShops, washOut, wahSing } from './lane-shops'
import { jambSign } from '../../../studies/shops/signboards'

// Fits the two South Street shops with the north block's models and keeper. They stay outside the merged shell, and the
// keeper's ticker is left on the returned group.
export async function laneRooms(scene: T.Scene, low: boolean) {
  const root = new T.Group(), fitted: Promise<void>[] = []
  scene.add(root)
  for (const s of laneShops) {
    const room = new T.Group()
    room.position.set(s.x, 0, s.z)
    room.rotation.y = Math.atan2(s.nx, s.nz)
    root.add(room)
    // The Wah Sing keeper arrives later, untagged, and takes the room's own name. Everything else gets its own.
    if (s === wahSing) room.userData.doc = 'shop-wahsing-keeper'
    fitted.push(originalShop(room, s.kind as 'store' | 'dentist', low))
    const front = new T.Group()
    front.position.copy(room.position)
    front.rotation.y = room.rotation.y
    const lamp = hungTube(Math.min(1.2, s.width - .6), .7)
    lamp.position.set(0, 2.6, -.12)
    lamp.rotation.y = Math.PI / 2
    front.add(tag(lamp, 'shop-tube-light'))
    root.add(front)
  }
  await Promise.all(fitted)
  root.updateMatrixWorld(true)
  moveTrough(root)
  // The clinic's model also hangs a striped curtain over Wah Sing's front. In the photo it hides something out of frame,
  // so it has no place in this layout.
  root.updateMatrixWorld(true)
  // Wah Sing's board comes out past the balcony brackets above it.
  const out = new T.Vector3(-wahSing.nx, 0, -wahSing.nz)
  root.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.Material).name !== 'tex_sign_store_ffffff') return
    const at = mesh.getWorldPosition(new T.Vector3()).addScaledVector(out, .78)
    mesh.position.copy(mesh.parent!.worldToLocal(at))
  })
  for (const dx of [-.8, .8]) {
    const bar = new T.Mesh(new T.BoxGeometry(.025, .025, 1), new T.MeshStandardMaterial({ color: '#3f3b36' }))
    bar.position.set(wahSing.x + dx, 3.3, wahSing.z).addScaledVector(out, .5)
    root.add(bar)
  }
  root.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.Material).name !== 'tex_clinic_stripe_ffffff') return
    const at = mesh.geometry.attributes.position, p = new T.Vector3(), kept: number[] = []
    const index = mesh.geometry.index?.array ?? Array.from({ length: at.count }, (_, i) => i)
    for (let i = 0; i < index.length; i += 3)
      if (p.fromBufferAttribute(at, index[i]).applyMatrix4(mesh.matrixWorld).x < wahSing.x - wahSing.width / 2 - .2)
        kept.push(index[i], index[i + 1], index[i + 2])
    mesh.geometry = mesh.geometry.clone()
    mesh.geometry.setIndex(kept)
  })
  const [dentist, store] = laneShops.map(s => root.children.find(o => o.position.x === s.x) as T.Group)
  nameDentist(dentist)
  nameWahSing(store)
  store.add(laneStore())
  // Low has no lamps inside the clinic, so its printed and painted surfaces carry more of their own colour there.
  if (low) root.children[0].traverse(o => {
    const mat = (o as T.Mesh).material as T.MeshStandardMaterial | undefined
    if (!mat?.isMeshStandardMaterial || mat.transparent || mat.name === 'shop_glow') return
    mat.emissive = mat.color.clone()
    mat.emissiveMap = mat.map
    mat.emissiveIntensity = mat.map ? .3 : .07
    mat.needsUpdate = true
  })
  // One weak caged bulb at the closed east end of South Street; its short range stays clear of the lane.
  const bulb = new T.Group()
  bulb.position.set(23.95, 2.75, mid)
  bulb.add(new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshBasicMaterial({ color: '#ffe2ae' })))
  const glow = new T.PointLight('#ffd7a0', 5, 7, 1.6)
  glow.position.set(-.45, -.05, 0)
  bulb.add(glow)
  tag(bulb, 'shop-caged-bulb')
  // P14's dentist jamb and lamp box, on the plain west end wall beside the arrival passage.
  const jamb = tag(jambSign(), 'lane-sign-ng')
  jamb.position.set(street.west, 0, 5.33)
  jamb.rotation.y = Math.PI / 2
  // A little under the study's size, so the tin awning above does not cut off the lamp box.
  jamb.scale.setScalar(.92)
  root.add(bulb, laneGoods(), laneClinic(), laneStudyGoods(), jamb, await studyShops(low))
  align(root)
  root.updateMatrixWorld(true)
  if (import.meta.env.DEV) lookCamera(scene)
  return root
}

// The clinic's model is merged by material, so it is taken apart into its separate pieces. Its own pavement,
// notched round the trough, is dropped (lane-clinic.ts lays a new one). What stands out in the trough's space, the
// post, buckets and cloths, goes south by washOut. The window displays stay.
function moveTrough(root: T.Group) {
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

// Capture only: ?look=x,y,z,tx,ty,tz[,fov[,light]] fixes the camera for reference studies.
function lookCamera(scene: T.Scene) {
  const v = new URLSearchParams(location.search).get('look')?.split(',').map(Number)
  if (!v) return
  const [x, y, z, tx, ty, tz, fov = 45, light = 0] = v
  if (light) {
    const fill = new T.PointLight('#ffe6c6', light, 6)
    fill.position.set(x * .6 + tx * .4, Math.max(y, ty) + .5, z * .6 + tz * .4)
    scene.add(fill)
  }
  scene.onBeforeRender = (_r, _s, camera) => {
    const k = camera as T.PerspectiveCamera
    k.position.set(x, y, z)
    k.near = .1
    k.fov = fov
    k.lookAt(tx, ty, tz)
    k.updateProjectionMatrix()
    k.updateMatrixWorld()
  }
}
