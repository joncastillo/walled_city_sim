import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lightGraphics, textureURL } from '../../../../engine/quality'
import { hold } from '../../../materials/painted'
import { contactShadow } from '../contact-shadow'
import { drips, vehicle } from '../kit'
import { finishes, type Finishes } from './finishes'
import { foldCanvas } from './canvas'
import fullURL from './stake-lorry.glb?url'
import phoneURL from './stake-lorry-phone.glb?url'

// A mid 1980s Isuzu Elf with a wide cab, right-hand drive and a timber stake bed, roped load under a canvas sheet.
// 5.7 m long and 2.05 m wide, nose toward +X, centred, tyres on y 0. See README.md; the model is built by model/.
let shapes: T.Group | undefined
let loading: Promise<T.Group> | undefined

function load() {
  return loading ??= new GLTFLoader()
    .loadAsync(lightGraphics ? textureURL('stake-lorry-phone.glb', phoneURL) : textureURL('stake-lorry.glb', fullURL))
    .then(model => {
      // All paint variants share one folded sheet.
      model.scene.traverse(part => {
        if (part instanceof T.Mesh && part.material.name === 'tarp') {
          part.geometry = foldCanvas(part.geometry, lightGraphics)
        }
      })
      return shapes = model.scene
    })
}
// The street is built after the loading screen has waited for held files, so it gets the lorry whole. A phone
// leaves this lorry off the street, so there it is fetched only when something asks for it.
if (!lightGraphics) hold(load().then(() => {}))

const dressed = new Map<string, Finishes>()

function dress(shape: T.Group, look: Finishes) {
  const model = shape.clone()
  model.traverse(part => {
    if (part instanceof T.Mesh) part.material = look[(part.material as T.Material).name] ?? part.material
  })
  return model
}

export function stakeLorry(color = '#4a6a7c', number = 'CD 2937', sheet = '#5d6647') {
  const key = color + number + sheet
  if (!dressed.has(key)) dressed.set(key, finishes(color, number, sheet))
  const look = dressed.get(key)!
  const v = vehicle()
  // Oil from the sump and the back axle of a standing lorry.
  drips(v, 1.9, -.08, .55)
  drips(v, -1.6, .06, .34)
  const root = v.done(5.9, 2.1)
  // Darker where the tyres meet the road, so that it stands on it rather than over it.
  for (const [x, z, wide] of [[1.74, .86, .6], [1.74, -.86, .6], [-1.62, .74, .9], [-1.62, -.74, .9]]) {
    const patch = contactShadow(1.35, wide, .006)
    patch.position.x = x
    patch.position.z = z
    root.add(patch)
  }
  if (shapes) root.add(dress(shapes, look))
  else load().then(shape => root.add(dress(shape, look)))
  return root
}
