import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { lightGraphics } from '../../../../engine/quality'
import { drips, plate, vehicle } from '../kit'
import { finishFor, paintFinish, paintUV, type Body } from './surfaces'
import { joinRoof, lowerHeader } from './roof'
import { tyreUV } from './tyre'
import fullURL from './saloon.glb?url'
import lowURL from './saloon-low.glb?url'

// Two private cars of 1980s Hong Kong, 1.65 wide: a three-box saloon 4.3 long after the Nissan Bluebird 910 and a
// three-door hatchback 3.8 long after the third Honda Civic. Modelled by build.py; sources in README.md.
const bodies = {
  saloon: { axles: [-1.165, 1.36], arch: .347, tyre: .292 },
  hatch: { axles: [-1.215, 1.165], arch: .339, tyre: .284 },
} satisfies Record<string, Body>

let models: T.Object3D | undefined, loading: Promise<void> | undefined
export function loadSaloon() {
  return loading ??= new GLTFLoader().loadAsync(lightGraphics ? lowURL : fullURL).then(({ scene }) => {
    scene.traverse(o => {
      const mesh = o as T.Mesh
      if (mesh.isMesh) prepare(mesh, mesh.parent?.name === 'saloon')
    })
    models = scene
  })
}

// Flat-view coordinates for the pictures, by each triangle's own facing so that none is smeared across a corner.
function prepare(mesh: T.Mesh, sedan: boolean) {
  const name = (mesh.material as T.Material).name
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
  if (sedan && name === 'paint') joinRoof(g, lightGraphics)
  if (sedan && name === 'trim') lowerHeader(g)
  const p = g.attributes.position, uv = new Float32Array(p.count * 2)
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    for (const [k, q] of [a, b, c].entries()) {
      let at: [number, number] = [0, 0]
      if (name === 'paint') at = paintUV(q.x, q.y, q.z, n.x, n.y)
      else if (sedan && name === 'tyre' && Math.abs(a.z + b.z + c.z) > 3 * .703) at = tyreUV(q, bodies.saloon)
      else if (name === 'dust') at = [q.z / 1.4 + .5, (q.y - .92) / .46]
      else if (name === 'lens') at = [q.z * 2.4, q.y]
      else if (name === 'seat') at = [(q.x + q.z) * 4, q.y * 4]
      uv.set(at, (i + k) * 2)
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  mesh.geometry = g
  mesh.userData.part = name
}

export function saloon(color = '#8b9296', hatch = false, number = 'DK 4418') {
  const v = vehicle(), length = hatch ? 3.8 : 4.3, kind = hatch ? 'hatch' : 'saloon'
  const face = hatch ? 1.813 : 2.06, tail = hatch ? -1.81 : -2.06
  plate(v, face + .099, hatch ? .42 : .445, 0, true, number)
  plate(v, tail - .01, hatch ? .745 : .72, 0, false, number)
  drips(v, hatch ? .95 : 1.1, .08, .55)
  const { axles, tyre } = bodies[kind]
  const track = (hatch ? .822 : .825) - .122
  const car = v.done(length + .1, 1.7, {
    radius: tyre, front: [axles[1], track, .165], rear: [axles[0], track, .165],
  })
  const fit = () => {
    const model = models!.getObjectByName(kind)!.clone(true)
    model.traverse(o => {
      const mesh = o as T.Mesh
      if (!mesh.isMesh) return
      const part = mesh.userData.part as string
      mesh.material = part === 'paint' ? paintFinish(color, bodies[kind], lightGraphics) : finishFor(part, hatch)
    })
    car.add(model)
  }
  // A game that called loadSaloon() gets the body at once, any other gets it as soon as the file arrives.
  if (models) fit()
  else void loadSaloon().then(fit)
  return car
}
