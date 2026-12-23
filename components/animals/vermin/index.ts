import { describe } from '../../../engine/entities'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './vermin.glb?url'

let source: T.Group | undefined
export async function loadVermin() {
  source ??= (await new GLTFLoader().loadAsync(url)).scene
}
const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 })
const membrane = new T.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: .2, transparent: true,
  opacity: .3, depthWrite: false, side: T.DoubleSide })
const shape = (name: string) => (source!.getObjectByName(name) as T.Mesh).geometry

// Feet at the origin, facing -Z. Stride is metres travelled and pace is metres a second.
export function rat() {
  const model = new T.Group(), body = new T.Mesh(shape('rat-body'), finish)
  describe(model, 'animal', 'rat')
  model.add(body)
  const tail = new T.Mesh(shape('rat-tail'), finish)
  tail.position.set(0, .05, .082)
  body.add(tail)
  const legs = [[.016, -.035, 'rat-fore'], [-.016, -.035, 'rat-fore'], [.022, .05, 'rat-hind'], [-.022, .05, 'rat-hind']] as const
  const feet = legs.map(([x, z, name]) => {
    const leg = new T.Mesh(shape(name), finish)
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

// Small insects drawn together. Set each place, then call commit.
export function swarm(kind: 'roach' | 'fly', count: number, size = 1) {
  const mesh = new T.InstancedMesh(shape(kind), finish, count)
  describe(mesh, 'animal', kind)
  mesh.frustumCulled = false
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
    place(i: number, at: T.Vector3, yaw: number, shown = true, pitch = 0) {
      mesh.setMatrixAt(i, matrix.compose(at, turn.setFromEuler(euler.set(pitch, yaw, 0, 'YXZ')), scale.setScalar(shown ? size : 0)))
    },
    commit() { mesh.instanceMatrix.needsUpdate = true },
  }
}
