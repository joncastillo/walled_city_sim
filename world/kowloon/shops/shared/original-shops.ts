import { nameDentist } from './lane-docs'
import * as T from 'three'
import { textureURL } from '../../../../engine/quality'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { settle, shareMaterials } from './settle'
import { worker } from '../../../../components/characters/worker'
import { loadCrowd } from '../../../../components/characters/people'
import sundry from './original/sundry.glb?url'
import dentist from './original/dentist.glb?url'

// Shops modelled from scratch in Blender and exported as one small GLB each (G65, G69). The model's shop runs towards
// -z, the room frame runs towards +z, so it is turned half a turn. Warm lamps are added here because lights do not export.
const files = { store: sundry, dentist }
const cache = new Map<string, Promise<T.Group>>()

// The Wah Sing keeper sits behind the counter over the accounts and looks up when someone comes in.
function shopkeeper(room: T.Group) {
  loadCrowd().then(() => {
    const keeper = worker(true, undefined, 'clerk'), root = room.parent!, at = new T.Vector3()
    keeper.model.position.set(-.3, 0, 2.68)
    room.add(keeper.model)
    ;(root.userData.tickers ??= []).push((time: number, dt: number, eye: T.Vector3) => {
      keeper.model.visible = room.getWorldPosition(at).distanceToSquared(eye) < 100
      if (keeper.model.visible) keeper.update(time, dt, eye)
    })
  })
}

export function originalShop(room: T.Group, kind: 'store' | 'dentist', low: boolean) {
  const url = textureURL(kind === 'store' ? 'sundry.glb' : 'dentist.glb', files[kind])
  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url).then(g => g.scene))
  const fitted = cache.get(url)!.then(source => {
    const model = source.clone(true)
    model.rotation.y = Math.PI
    model.traverse(o => {
      const mesh = o as T.Mesh
      if (!mesh.isMesh) return
      const mat = mesh.material as T.MeshStandardMaterial
      if (mat.name === 'shop_glass' || mat.name === 'shop_glint') { mat.transparent = true; mat.depthWrite = false }
      if (mat.name.includes('clinic_paper')) mesh.position.y -= .098 // rest on the casts below
      if (mat.name === 'shop_glint') { mat.emissive = new T.Color('#dfe8e4'); mat.emissiveIntensity = .25 } // daylight on the panes
      // Printed goods, paper and tiles carry a little of their own colour, standing in for bounce light (Low has no lamps here).
      if (mat.map && !mat.emissiveMap) { mat.emissiveMap = mat.map; mat.emissive = mat.color.clone(); mat.emissiveIntensity = .1; mat.needsUpdate = true }
      if (/^tex_clinic_(mosaic|sign|side|stripe)/.test(mat.name)) { mat.emissive.multiply(new T.Color('#ffdcae')); mat.emissiveIntensity = .34 } // warm daylight on the clinic's street front (P05)
      if (mat.name.startsWith('tex_clinic_basin')) mat.emissiveIntensity = 0 // wet stone takes only the light that falls on it
      if (mat.name === 'shop_glow') { mat.emissive = new T.Color('#fff2cc'); mat.emissiveIntensity = .7 }
      if (low && mat.name === 'shop_glass') mesh.visible = false
    })
    // The fitted room never moves; unmerged it was several hundred draw calls.
    if (kind === 'dentist') nameDentist(model)
    shareMaterials(model)
    settle(model)
    room.add(model)
  })
  if (kind === 'store') shopkeeper(room)
  if (!low) {
    // One light inside: a daylight tube in the clinic, a warm bulb under the enamel shade over the sundry counter.
    const lamp = kind === 'store' ? new T.PointLight('#ffc47a', 1.6, 4.5, 1.6) : new T.PointLight('#fff0d8', 6, 9, 1.6)
    if (kind === 'store') lamp.position.set(-.55, 2.12, 1.95)
    else lamp.position.set(-.55, 2.6, 1.5) // warm, between the chair's lamp and the tube, so the corners fall off
    room.add(lamp)
    if (kind === 'dentist') {
      // A low afternoon sun from one side, so the street front is not flat.
      const sun = new T.PointLight('#ffcf8a', 4.5, 5, 1.6)
      sun.position.set(1.9, 2.5, -1.7)
      room.add(sun)
    }
  }
  return fitted
}
