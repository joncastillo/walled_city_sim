import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lightGraphics } from '../../../../engine/quality'
import { drips, vehicle } from '../kit'
import { finishFor, loadArt } from './finishes'
import { dressWheel } from './wheels'
import fullUrl from './minibus.glb?url'
import phoneUrl from './minibus-phone.glb?url'

// A public light bus of the late 1980s: the second-generation Toyota Coaster, 16 seats, cream with a red or green
// roof. 6.3 long over the bumpers, 2 wide (2.4 over the mirrors), 2.65 high; nose toward +X, tyres on y 0.
// model.py builds the shape, finishes.ts its surfaces; README.md gives the sources. Route and plate are invented.

// Loading starts with this file, long before the street is built, so minibus() can stay synchronous for its callers:
// each bus gets its shell as soon as the model is in. (A top-level await is beyond the build's browser target.)
type Piece = { name: string, geometry: T.BufferGeometry, wheel?: T.Material }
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

export function minibus(green = false, number = 'CF 8261') {
  // Drips from the sump and gearbox on the asphalt where it stands.
  const stains = vehicle()
  drips(stains, 2.0, .05, .62)
  drips(stains, 1.15, -.12, .3)
  const bus = stains.done(6.4, 2.15, {
    radius: .375, front: [1.96, .83, .22], rear: [-1.27, .83, .22, .605],
  })
  // The geometry is shared between buses; only the meshes are new.
  loaded.then(({ pieces, art }) => {
    for (const piece of pieces) {
      const { name, geometry } = piece
      const base = finishFor(name, art, green, number)
      if ((name === 'rim' || name === 'tyre') && base instanceof T.MeshStandardMaterial) {
        piece.wheel ??= dressWheel(geometry, base, name === 'rim')
      }
      bus.add(new T.Mesh(geometry, piece.wheel ?? base))
    }
    // The scene may already have stopped placing things that stand still.
    bus.updateMatrixWorld(true)
  }).catch(error => console.error('The light bus did not load', error))
  return bus
}

/** For pages that draw one frame: resolves once every bus asked for so far has its shell. */
export const minibusReady = () => loaded.then(() => {})
