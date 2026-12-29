import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lightGraphics, tier } from '../../../../engine/quality'
import { hold } from '../../../materials/painted'
import { drips, vehicle } from '../kit'
import { fitHandles } from './handles'
import { lorryMaterials, sign } from './materials'
import { dressTyres } from './tyres'
import full from './red-lorry.glb?url'
import light from './red-lorry-low.glb?url'

// The model starts to load with this file and the first frame waits for it with the painted pictures, so the street
// builds the lorry in one go. A page that places one sooner gets its body when the model is in.
// (A top-level await is beyond the build's browser target.) The wait of one tick lets the graphics setting be chosen.
let model: T.Group | undefined
const loading = Promise.resolve().then(() => new GLTFLoader().loadAsync(lightGraphics || tier === 'low' ? light : full))
  .then(asset => asset.scene, error => { console.error('The red lorry model did not load', error); return new T.Group() })
  .then(found => { model = found })
if (typeof window !== 'undefined') hold(loading)
let materials: Record<string, T.Material> | undefined

// A red 1980s Mitsubishi Canter with a box body and a headboard over its cab, after the road photograph (P06 in the
// scene database). The two characters cannot be read there, so these are invented, as are the firm and the plate.
// Metres; nose toward +x, centred, tyres standing on y 0. See README.md for the model and its sources.
export function redLorry(number = 'CK 4072') {
  const v = vehicle(), finish = materials ??= lorryMaterials()
  const dress = (source: T.Group) => {
    const body = source.clone()
    body.traverse(part => {
      const mesh = part as T.Mesh
      if (!mesh.isMesh) return
      const made = finish[(mesh.material as T.Material).name]
      if (made) mesh.material = made
      mesh.geometry = mesh.geometry.clone()
      if (made === finish.tyre) dressTyres(mesh.geometry)
    })
    fitHandles(body, finish)
    v.root.add(body)
    v.root.updateMatrixWorld(true)
  }
  if (model) dress(model)
  else loading.then(() => dress(model!))
  // White plate to the front, yellow to the rear.
  for (const [x, y, yaw, ground] of [[2.953, .61, Math.PI / 2, '#e8e6dc'], [-2.918, .54, -Math.PI / 2, '#d9ab2c']] as const) {
    const plate = sign(.42, .11, 256, (c, w, h) => {
      c.fillStyle = ground; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#17140f'; c.lineWidth = 3; c.strokeRect(3, 3, w - 6, h - 6)
      c.fillStyle = '#17140f'; c.textAlign = 'center'; c.font = 'bold ' + h * .7 + 'px Arial'
      c.fillText(number, w / 2, h * .75, w * .9)
      c.fillStyle = '#3a2c1a30'
      for (let i = 0; i < 260; i++) c.fillRect((i * 71) % w, h * .55 + (i * 37) % (h * .45), 2 + i % 5, 2)
    })
    v.add(plate.plane, plate.material, x, y, 0, 0, yaw)
  }
  // The maker's name stands off the grille.
  const name = sign(.84, .1, 1024, (c, w, h) => {
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 ' + h * .86 + 'px Arial'
    c.lineWidth = h * .14; c.strokeStyle = '#23241f'; c.strokeText('MITSUBISHI', w / 2, h / 2, w * .96)
    c.fillStyle = '#d9d8cf'; c.fillText('MITSUBISHI', w / 2, h / 2, w * .96)
  })
  v.add(name.plane, name.material, 2.899, .848, 0, 0, Math.PI / 2)
  // The firm's name on each door, 2 mm clear of the panel.
  for (const s of [-1, 1]) {
    const door = new T.PlaneGeometry(.76, .28)
    door.userData.keepUV = true
    v.add(door, finish.doorpaint, 2.1, 1.08, s * .9775, 0, s > 0 ? 0 : Math.PI)
  }
  drips(v, 1.9, -.1, .6)
  return v.done(5.9, 2.1, {
    radius: .37, front: [1.92, .815, .2], rear: [-1.45, .84, .19, .615],
  })
}
