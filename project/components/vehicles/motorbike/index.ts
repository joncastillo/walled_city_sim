import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../contact-shadow'
import { drips, vehicle } from '../kit'
import { finishFor, loadArt, type Model } from './finishes'
import { shapeShield } from './shield'
import cgUrl from './cg125.glb?url'
import cgPhoneUrl from './cg125-phone.glb?url'
import cubUrl from './cub.glb?url'
import cubPhoneUrl from './cub-phone.glb?url'

// A small motorbike of the period on its side stand, 1.85 long, nose toward +X, leaning a little to -Z with the
// handlebars turned that way. `step` is the step-through (a Honda Super Cub 90); without it a Honda CG125.
// build/model.py makes the shapes, finishes.ts their surfaces; README.md gives the sources. Plates are invented.

type Piece = { name: string, geometry: T.BufferGeometry }
const read = async (url: string) => {
  const model = await new GLTFLoader().loadAsync(url), pieces: Piece[] = []
  model.scene.updateMatrixWorld()
  model.scene.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    part.geometry.applyMatrix4(part.matrixWorld)
    const name = part.name.replace(/[._]\d+$/, '')
    if (name === 'shield') shapeShield(part.geometry)
    pieces.push({ name, geometry: part.geometry })
  })
  return pieces
}
// Loading starts with this file, long before the street is built, so motorbike() stays synchronous for its callers.
const art = loadArt()
const files: Record<Model, Promise<Piece[]>> = {
  cg125: read(lightGraphics ? cgPhoneUrl : cgUrl), cub: read(lightGraphics ? cubPhoneUrl : cubUrl),
}

// Where each tyre and the stand's foot press on the road: a small hard shadow inside the soft one.
let pressed: T.Material | undefined
function footprint(root: T.Object3D, x: number, z: number, w: number, d: number) {
  pressed ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    map: canvasMap(64, 64, c => {
      const fade = c.createRadialGradient(32, 32, 3, 32, 32, 31)
      fade.addColorStop(0, 'rgba(5,4,3,.9)'); fade.addColorStop(1, 'rgba(5,4,3,0)')
      c.fillStyle = fade
      c.fillRect(0, 0, 64, 64)
    }) })
  const patch = new T.Mesh(new T.PlaneGeometry(w, d), pressed)
  patch.rotation.x = -Math.PI / 2
  patch.position.set(x, .006, z)
  patch.userData.contact = true
  root.add(patch)
}

const asked: Promise<void>[] = []

export function motorbike(color = '#7d1f1c', step = true, number = 'AM 2740') {
  const model: Model = step ? 'cub' : 'cg125'
  const stains = vehicle()
  drips(stains, -.02, .02, .3)
  const bike = stains.done(1.85, .55, false)
  // The street merges its still meshes into one and drops their groups. The parts arrive later than that may happen,
  // so the bike's group is kept whole, or they would be added to a group no longer in the scene.
  bike.userData.live = true
  bike.add(contactShadow(2.1, .75, .0045))
  const front = .615, rear = step ? -.57 : -.6
  footprint(bike, front, 0, .24, .13)
  footprint(bike, rear, 0, .26, .14)
  footprint(bike, step ? -.13 : -.17, step ? -.25 : -.27, .13, .1)
  // The geometry is shared between bikes of one kind; only the meshes are new.
  asked.push(Promise.all([files[model], art]).then(([pieces, pictures]) => {
    for (const { name, geometry } of pieces) bike.add(new T.Mesh(geometry, finishFor(name, pictures, model, color, number)))
    // The scene may already have stopped placing things that stand still.
    bike.updateMatrixWorld(true)
  }).catch(error => console.error('The motorbike did not load', error)))
  return bike
}

/** For pages that draw one frame: resolves once every motorbike asked for so far has its parts. */
export const motorbikeReady = () => Promise.all(asked).then(() => {})
