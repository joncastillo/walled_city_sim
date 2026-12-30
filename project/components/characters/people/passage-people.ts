// Two of city2 at the mouth of the passage: a young man walking past with his hands behind him, and a woman in
// blue print seated at the low table. The two at the wrapping bench are in wrappers-crew.ts.
import * as T from 'three'
import { living } from '../room-people/live'
import { during, hands } from '../room-people/hands'
import { pinchOf, poseHand } from './finger-play'
import { packer, packs } from './packers'
import { brightShirt, printed } from './street-clothes'
import type { Clip } from './clip'
import { tuckedWithSneakers } from './passage-dress'
import type { Person } from '.'

type Point = [number, number, number]
// One held pose, in the body's own space: it faces -Z and its right hand is towards +X.
function held(hips: Point, lean: number, head: [number, number], left: Point, right: Point, footL: Point, footR: Point): Clip {
  const chest = new T.Quaternion().setFromEuler(new T.Euler(-lean, 0, 0))
  const face = new T.Quaternion().setFromEuler(new T.Euler(-head[0], head[1], 0, 'YXZ'))
  const row = [...hips, ...chest.toArray(), ...face.toArray(), ...left, ...right, ...footL, ...footR]
  return { fps: 30, beats: [{ name: 'still', pose: 'still', start: 0, travel: 0, hold: 1 }], frames: [row] }
}

const steel = new T.MeshStandardMaterial({ color: '#b8b8ac', roughness: .28, metalness: .85 })
const leather = new T.MeshStandardMaterial({ color: '#17130f', roughness: .45 })

// A belt drawn close round whatever the figure wears at this height, found by looking in from all sides.
function waistBelt(model: T.Object3D, y: number) {
  const cloth: T.Object3D[] = [], ray = new T.Raycaster(), from = new T.Vector3(), way = new T.Vector3(), around = 48, half = .017, reach = .3
  model.traverse(o => { if (o instanceof T.SkinnedMesh && /(Top|Bottom)$/.test(o.name)) cloth.push(o) })
  const points: number[] = [], index: number[] = []
  let last = .13
  for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2
    way.set(-Math.sin(a), 0, -Math.cos(a))
    ray.set(from.set(0, y, 0).addScaledVector(way, -reach), way)
    // The innermost outward face, so a sleeve hanging beside the body is passed over.
    const hits = ray.intersectObjects(cloth, false).filter(hit => hit.distance < reach - .05)
    if (hits.length) last = reach - hits[hits.length - 1].distance
    for (const dy of [-half, half]) points.push(Math.sin(a) * (last + .005), y + dy, Math.cos(a) * (last + .005))
    if (i < around) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(points.filter((_, i) => i % 3 !== 2), 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  const belt = new T.Mesh(shape, new T.MeshStandardMaterial({ color: '#1a1612', roughness: .5, side: T.DoubleSide }))
  const buckle = new T.Mesh(new T.BoxGeometry(.044, .03, .007), steel)
  buckle.position.set(0, y, points[2] + .003)
  belt.add(buckle)
  return belt
}

// Paused at the passage, with staggered feet and hands at the small of his back.
function walker() {
  const clip = held([0, .813, 0], .05, [.04, -.55], [-.055, .93, .175], [.04, .9, .18], [-.11, .0603, .16], [.10, .0603, -.14])
  const { g, self, motion, run } = living('porter', { top: '#e4e4de', bottom: '#4a78ac', shoes: '#e2e0d8', face: 'passage-walker' }, clip)
  brightShirt(self)
  printed(self, 'stripe')
  tuckedWithSneakers(self.model)
  // Belt, chest pocket with its pen and a watch, each carried on the bone beneath it.
  motion.apply(0)
  g.updateMatrixWorld(true)
  const worn = (bone: T.Object3D, mesh: T.Object3D, at: Point) => {
    mesh.position.set(...at)
    g.add(mesh)
    g.updateMatrixWorld(true)
    bone.attach(mesh)
  }
  worn(self.bones.hips, waistBelt(self.model, .99), [0, 0, 0])
  // The patch pocket is a shade darker than the shirt, with the pen's cap and clip standing out of its mouth.
  const pocket = new T.Group(), patch = new T.MeshStandardMaterial({ color: '#c4c4c0', roughness: .9 })
  pocket.add(new T.Mesh(new T.BoxGeometry(.072, .07, .003), patch))
  const hem = new T.Mesh(new T.BoxGeometry(.074, .006, .005), patch)
  hem.position.y = .034
  const pen = new T.Mesh(new T.CylinderGeometry(.0048, .0048, .045, 8), leather)
  pen.position.set(.018, .046, .004)
  const clipOn = new T.Mesh(new T.BoxGeometry(.0028, .032, .0025), steel)
  clipOn.position.set(.018, .046, .0096)
  pocket.add(hem, pen, clipOn)
  // Laid on the shirt where it is, found by looking straight at the chest.
  const ray = new T.Raycaster(new T.Vector3(.07, 1.285, 1), new T.Vector3(0, 0, -1)), tops: T.Object3D[] = []
  self.model.traverse(o => { if (o instanceof T.SkinnedMesh && o.name.endsWith('Top')) tops.push(o) })
  const [hit] = ray.intersectObjects(tops, false)
  const out = hit?.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new T.Vector3(0, 0, 1)
  // The cloth's normal here leans with the fold under it; keep the patch near upright.
  pocket.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), out.lerp(new T.Vector3(0, 0, 1), .4).normalize())
  worn(self.bones.torso, pocket, [.07, 1.285, (hit?.point.z ?? .11) + .004])
  const watch = new T.Mesh(new T.TorusGeometry(.029, .0055, 8, 24), steel)
  watch.rotation.x = Math.PI / 2
  self.bones.handL.add(watch)
  run((time, dt) => {
    motion.apply(time, (_, left, right) => { right.x += .004 * Math.sin(time * 1.1); left.x += .004 * Math.sin(time * 1.1) })
    self.close('L', .45)
    self.close('R', .7)
    const glance = during(time % 11.3, 2.1, 7.9, 1.22, 1.62)
    self.bones.head.rotateY(.21 * glance)
    self.bones.torso.rotateX(.012 * Math.sin(time * 1.5))
    self.update(time, dt)
  })
  return g
}

// In the back workshop, low on a stool with their back to the passage, busy at something on their lap.
export function backWorker() {
  const clip = held([0, .52, 0], .22, [.3, .1], [-.09, .6, -.27], [.09, .6, -.27], [-.12, .0935, -.34], [.12, .0935, -.3])
  const sits = living('mum', { top: '#d2a018', bottom: '#a87c9c', face: 'passage-back-worker', blouse: 'short' }, clip), { g, self, motion, run } = sits
  // She checks the fold on a paper packet. Two pinches support its rim
  // while she lifts it, tilts it toward the light and lowers it again.
  const packet = new T.Group()
  packet.name = 'passage-paper-packet'
  const paper = new T.MeshStandardMaterial({ color: '#ba846e', roughness: .91 })
  const fold = new T.MeshStandardMaterial({ color: '#c99f8e', roughness: .94 })
  const wrapper = new T.BoxGeometry(.133, .084, .026, 6, 10, 2)
  const points = wrapper.attributes.position
  for (let i = 0; i < points.count; i++) {
    const height = points.getY(i) / .084 + .5
    const width = points.getX(i) / .067
    const depth = .23 + .77 * Math.sin(Math.PI * height) ** .72
    points.setZ(i, points.getZ(i) * depth * (1 - .22 * width ** 2))
  }
  wrapper.computeVertexNormals()
  const body = new T.Mesh(wrapper, paper)
  const lip = new T.Mesh(new T.BoxGeometry(.136, .01, .006), fold)
  lip.position.y = .04
  packet.add(body, lip)
  g.add(packet)
  const grip = hands(g, self)
  const tips = { L: pinchOf(self, 'L'), R: pinchOf(self, 'R') }
  const contact = new T.Vector3(), direction = new T.Vector3(), inward = new T.Vector3()
  const sides = ['L', 'R'] as const
  run((time, dt) => {
    motion.apply(time)
    const cycle = time % 12.8
    const lift = during(cycle, 1.05, 6.7, 1.38, 1.54)
    const tilt = during(cycle, 2.37, 5.68, .9, 1.1)
    packet.position.set(.006 * lift, .64 + .071 * lift + .0016 * Math.sin(time * 1.4), .253 + .022 * lift)
    packet.rotation.set(-.11 - .27 * tilt, -.09 + .23 * tilt, .025 - .08 * tilt)
    self.bones.torso.rotateX(.012 * Math.sin(time * 1.4) + .026 * lift)
    self.bones.head.rotateX(.09 * lift)
    g.updateMatrixWorld(true)
    for (const side of sides) {
      const sign = side === 'L' ? 1 : -1
      contact.set(sign * .064, .047, .001).applyQuaternion(packet.quaternion).add(packet.position)
      direction.set(-sign * .47, -.68, .38).applyQuaternion(packet.quaternion)
      inward.set(-sign * .66, -.45, -.18).applyQuaternion(packet.quaternion)
      grip.place(side, contact, direction.toArray(), inward.toArray(), 1, tips[side].at, .43)
      poseHand(self, side, tips[side].shape)
    }
    self.update(time, dt)
  })
  return g
}

export function passagePeople() {
  const blue = packer({ top: '#4a6890', bottom: '#2c3040', face: 'passage-table-woman' }, packs.b, true)
  printed({ model: blue } as unknown as Person, 'smallFloral')
  return { walker: walker(), blue }
}
