import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lightGraphics } from '../../../../engine/quality'
import { contactShadow } from '../contact-shadow'
import { drips, vehicle } from '../kit'
import { hold } from '../../../materials/painted'
import { material, type Livery } from './materials'
import full from './lorry.glb?url'
import phone from './lorry-phone.glb?url'
import signUrl from './art/box-lorry-sign.png?url'

// An Isuzu Elf of the 1987 pattern with a box body, 5.9 long, 2.05 wide, 2.9 high, modelled in model/ (see README.md).
// Metres; nose toward +X, centred, tyres standing on y 0. The firm's name and number are invented.

// Road dust on everything low that has no painted picture, held in the corners of the geometry. A corner's colour
// multiplies the material's, so it is the share that turns the material's colour toward the dust's.
function dust(g: T.BufferGeometry, base: T.Color, strength: number) {
  const p = g.attributes.position, color = new Float32Array(p.count * 3), road = new T.Color('#6a5a42')
  for (let i = 0; i < p.count; i++) {
    const low = 1 - T.MathUtils.smoothstep(p.getY(i), .05, .95)
    const k = low * strength * (.45 + .2 * Math.sin(p.getX(i) * 7.3 + p.getZ(i) * 11.7))
    color.set([1 + (road.r / Math.max(base.r, .004) - 1) * k, 1 + (road.g / Math.max(base.g, .004) - 1) * k,
      1 + (road.b / Math.max(base.b, .004) - 1) * k], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(color, 3))
}

const painted = new Set(['cab', 'boxr', 'boxl', 'boxm', 'plate_f', 'plate_r', 'film'])
type Part = { name: string, geometry: T.BufferGeometry }

type Model = { parts: Part[], sign?: CanvasImageSource }
async function load(): Promise<Model> {
  try {
    const [gltf, sign] = await Promise.all([new GLTFLoader().loadAsync(lightGraphics ? phone : full),
      new T.ImageLoader().loadAsync(signUrl)])
    const parts: Part[] = []
    // The dusted materials are the same for every livery.
    const plain: Livery = { cab: '#35604f', box: '#d3cdb8', number: 'BM 6184', sign }
    gltf.scene.updateMatrixWorld(true)
    gltf.scene.traverse(one => {
      const mesh = one as T.Mesh
      if (!mesh.isMesh) return
      const geometry = mesh.geometry.applyMatrix4(mesh.matrixWorld)
      const name = (mesh.material as T.Material).name
      if (!painted.has(name)) {
        const own = material(name, plain) as T.MeshStandardMaterial
        // Black rubber shows dust far sooner than paint does, so it takes much less.
        if (own.vertexColors) dust(geometry, own.color, name === 'tyre' || name === 'rubber' ? .22 : .85)
      }
      parts.push({ name, geometry })
    })
    return { parts, sign }
  } catch (error) {
    // Without its model the street still loads; only the lorry is missing.
    console.error('box lorry model', error)
    return { parts: [] }
  }
}
// Both files start to load with this file and the first frame waits for them with the painted pictures, so the
// street builds the lorry in one go. A page that places one sooner gets its body when the model is in.
// (A top-level await is beyond the build's browser target.)
let model: Model | undefined
const loading = load().then(found => { model = found })
if (typeof window !== 'undefined') hold(loading)

export function boxLorry(color = '#35604f', number = 'BM 6184') {
  const root = new T.Group()
  const body = ({ parts, sign }: Model) => {
    const livery: Livery = { cab: color, box: '#d3cdb8', number, sign }
    for (const { name, geometry } of parts) {
      const mesh = new T.Mesh(geometry, material(name, livery))
      mesh.name = 'lorry-' + name
      if (name === 'film' || name === 'glass' || name === 'screen' || name === 'lens') mesh.renderOrder = name === 'film' ? 2 : 1
      root.add(mesh)
    }
    root.updateMatrixWorld(true)
  }
  if (model) body(model)
  else loading.then(() => body(model!))
  // Oil under the engine and the back axle, the long shade of the body and a darker touch where each tyre stands.
  const oil = vehicle()
  drips(oil, 2.05, .1, .6)
  drips(oil, -1.4, -.05, .34)
  const stains = oil.done(0, 0, false)
  stains.position.y = .002
  root.add(stains, contactShadow(6.1 * 1.22, 2.1 * 1.5))
  for (const x of [1.86, -1.5]) for (const z of [-.8, .8]) {
    const touch = contactShadow(.62, x > 0 ? .4 : .7, .008)
    touch.position.set(x, .008, z)
    root.add(touch)
  }
  return root
}
