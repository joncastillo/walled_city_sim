import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../contact-shadow'
import { drips, vehicle } from '../kit'
import { finishFor, loadArt } from './finishes'
import fullUrl from './minibus.glb?url'
import phoneUrl from './minibus-phone.glb?url'

// A public light bus of the late 1980s: the second-generation Toyota Coaster, 16 seats, cream with a red or green
// roof. 6.3 long over the bumpers, 2 wide (2.4 over the mirrors), 2.65 high; nose toward +X, tyres on y 0.
// model.py builds the shape, finishes.ts its surfaces; README.md gives the sources. Route and plate are invented.

// Loading starts with this file, long before the street is built, so minibus() can stay synchronous for its callers:
// each bus gets its shell as soon as the model is in. (A top-level await is beyond the build's browser target.)
type Piece = { name: string, geometry: T.BufferGeometry }
const loaded = Promise.all([new GLTFLoader().loadAsync(lightGraphics ? phoneUrl : fullUrl), loadArt()]).then(([model, art]) => {
  const pieces: Piece[] = []
  model.scene.updateMatrixWorld()
  model.scene.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    part.geometry.applyMatrix4(part.matrixWorld)
    pieces.push({ name: part.name.replace(/[._]\d+$/, ''), geometry: part.geometry })
  })
  return { pieces, art }
})

// Where each tyre presses on the road: a small hard shadow inside the soft one.
let pressed: T.Material | undefined
function footprints(root: T.Object3D) {
  pressed ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    map: canvasMap(64, 64, c => {
      const fade = c.createRadialGradient(32, 32, 4, 32, 32, 31)
      fade.addColorStop(0, 'rgba(5,4,3,.85)'); fade.addColorStop(1, 'rgba(5,4,3,0)')
      c.fillStyle = fade
      c.fillRect(0, 0, 64, 64)
    }) })
  for (const x of [1.96, -1.27]) for (const s of [-1, 1]) {
    const patch = new T.Mesh(new T.PlaneGeometry(.55, x < 0 ? .62 : .36), pressed)
    patch.rotation.x = -Math.PI / 2
    patch.position.set(x, .007, s * (x < 0 ? .72 : .83))
    patch.userData.contact = true
    root.add(patch)
  }
}

export function minibus(green = false, number = 'CF 8261') {
  // Drips from the sump and gearbox on the asphalt where it stands.
  const stains = vehicle()
  drips(stains, 2.0, .05, .62)
  drips(stains, 1.15, -.12, .3)
  const bus = stains.done(6.4, 2.15, false)
  bus.add(contactShadow(6.4 * 1.22, 2.15 * 1.5))
  footprints(bus)
  // The geometry is shared between buses; only the meshes are new.
  loaded.then(({ pieces, art }) => {
    for (const { name, geometry } of pieces) bus.add(new T.Mesh(geometry, finishFor(name, art, green, number)))
    // The scene may already have stopped placing things that stand still.
    bus.updateMatrixWorld(true)
  }).catch(error => console.error('The light bus did not load', error))
  return bus
}

/** For pages that draw one frame: resolves once every bus asked for so far has its shell. */
export const minibusReady = () => loaded.then(() => {})
