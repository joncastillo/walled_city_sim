import { describe } from '../../../../engine/entities'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './vermin.glb?url'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let source: T.Group | undefined
export async function loadVermin() {
  source ??= (await new GLTFLoader().loadAsync(url)).scene
}
const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 })
const membrane = new T.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: .2, transparent: true,
  opacity: .3, depthWrite: false, side: T.DoubleSide })
const shape = (name: string) => (source!.getObjectByName(name) as T.Mesh).geometry

// The rat's own coat: wet clumped strands and skin grain over the modelled colours.
let pelts: T.MeshStandardMaterial | undefined
function coat() {
  if (pelts) return pelts
  const r = random(903)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#d8d8d8'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      const x = r() * 256, y = r() * 256, long = 5 + r() * 12, tone = r() < .55 ? 90 + r() * 70 : 215 + r() * 40
      c.strokeStyle = `rgb(${tone},${tone * .97},${tone * .93})`
      c.lineWidth = .6 + r()
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 3, y + long); c.stroke()
    }
  })
  return pelts = new T.MeshStandardMaterial({ color: new T.Color(2.3, 2.15, 2), vertexColors: true, map, bumpMap: map, bumpScale: .6, roughness: .55 })
}
// Wrap the strands round the body, running from nose to tail.
const wrapped = new Set<T.BufferGeometry>()
function furred(name: string) {
  const geometry = shape(name)
  if (!wrapped.has(geometry)) {
    wrapped.add(geometry)
    const at = geometry.attributes.position, uv = new Float32Array(at.count * 2)
    for (let i = 0; i < at.count; i++) uv.set([Math.atan2(at.getY(i) - .045, at.getX(i)) / Math.PI * 2, at.getZ(i) * 14], i * 2)
    geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  }
  return geometry
}

// Feet at the origin, facing -Z. Stride is metres travelled and pace is metres a second.
export function rat() {
  const model = new T.Group(), body = new T.Mesh(furred('rat-body'), coat())
  describe(model, 'animal', 'rat')
  model.add(body)
  const tail = new T.Mesh(furred('rat-tail'), coat())
  tail.position.set(0, .05, .082)
  body.add(tail)
  const legs = [[.016, -.035, 'rat-fore'], [-.016, -.035, 'rat-fore'], [.022, .05, 'rat-hind'], [-.022, .05, 'rat-hind']] as const
  const feet = legs.map(([x, z, name]) => {
    const leg = new T.Mesh(furred(name), coat())
    leg.position.set(x, .031, z)
    model.add(leg)
    return leg
  })
  return {
    model,
    move(time: number, stride: number, pace: number) {
      const step = stride * 48, moving = Math.min(1, pace * 2)
      feet.forEach((leg, i) => { leg.rotation.x = Math.sin(step + (i === 0 || i === 3 ? 0 : Math.PI)) * .75 * moving })
      body.position.y = Math.abs(Math.sin(step)) * .004 * moving
      // Sniff the air when still.
      body.rotation.x = (1 - moving) * (.05 + .05 * Math.sin(time * 9) * Math.max(0, Math.sin(time * .9)))
      tail.rotation.y = Math.sin(stride * 20 + time * .7) * .3
    },
  }
}

const haze = new T.MeshBasicMaterial({ color: '#c9ccd2', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide })
const none = new T.Matrix4().makeScale(0, 0, 0)
// The space a fly's wings sweep, as two shallow fans from the shoulders.
function fans() {
  const at: number[] = []
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
    const point = (k: number) => {
      const a = -.7 + k * .175
      return [side * (.0012 + Math.cos(a) * .0078), .0018 + Math.sin(a) * .0062, .0006]
    }
    at.push(side * .0012, .0018, -.0004, ...point(i), ...point(i + 1))
  }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3))
}

// Small insects drawn together. Set each place, then call commit.
export function swarm(kind: 'roach' | 'fly', count: number, size = 1) {
  const mesh = new T.InstancedMesh(shape(kind), finish, count)
  describe(mesh, 'animal', kind)
  mesh.frustumCulled = false
  // Beating wings are only a faint fan each side, on flies that are in the air.
  const blur = kind === 'fly' ? new T.InstancedMesh(fans(), haze, count) : undefined
  if (blur) { blur.frustumCulled = false; mesh.add(blur) }
  if (kind === 'fly') {
    // Clear membranes follow the same places as the bodies.
    const wings = new T.InstancedMesh(shape('fly-wing'), membrane, count)
    wings.instanceMatrix = mesh.instanceMatrix
    wings.frustumCulled = false
    mesh.add(wings)
  }
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), euler = new T.Euler(), scale = new T.Vector3()
  return {
    mesh,
    place(i: number, at: T.Vector3, yaw: number, shown = true, pitch = 0, flying = false) {
      mesh.setMatrixAt(i, matrix.compose(at, turn.setFromEuler(euler.set(pitch, yaw, 0, 'YXZ')), scale.setScalar(shown ? size : 0)))
      blur?.setMatrixAt(i, shown && flying ? matrix : none)
    },
    commit() {
      mesh.instanceMatrix.needsUpdate = true
      if (blur) blur.instanceMatrix.needsUpdate = true
    },
  }
}
