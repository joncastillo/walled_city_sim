import * as T from 'three'
import { loadClinicCast, person, type Clothes, type Person, type PersonName } from '../../../../../../components/characters/people'
import { groundShade } from './canvas-lorry-skins'
import { plant, turnIn } from './people-pose'

// Standing and seated figures for this worker's objects (the hawker stall and the people of the west shops).
// A role says who stands where and how; cast() puts the figures in a group and poses them once the group is in
// the scene, because hands reach for points in the world. Figures face -z at turn 0 (components/characters/people).
export type Stage = {
  body: Person, holder: T.Group, heel: number,
  // A point given in the figure's own space (x to its right, y up, -z ahead, metres) as a point in the world.
  at: (x: number, y: number, z: number) => T.Vector3,
  // A point given in the object's space (the group the cast stands in) as a point in the world.
  from: (x: number, y: number, z: number) => T.Vector3,
  // Put a thing built in the object's space into the scene with the figure.
  add: (thing: T.Object3D) => void,
}
export type Role = { name: string, who: PersonName, clothes: Clothes, x: number, z: number, y?: number, turn: number, size?: number, shade?: number, pose: (s: Stage) => void }

export const EAST = -Math.PI / 2, WEST = Math.PI / 2, TO_SHOPS = Math.PI, TO_ROAD = 0

export function cast(g: T.Group, roles: Role[]) {
  const waiting: (() => void)[] = []
  let settled = false
  const add = (role: Role) => {
    const body = person(role.who, role.clothes), holder = new T.Group()
    holder.name = role.name
    holder.add(body.model)
    holder.position.set(role.x, role.y ?? 0, role.z)
    holder.rotation.y = role.turn
    holder.scale.setScalar(role.size ?? 1)
    g.add(holder)
    // The soft shade a figure keeps at its feet.
    const shade = new T.Mesh(new T.PlaneGeometry(.8, .5).rotateX(-Math.PI / 2), groundShade())
    shade.scale.setScalar(role.shade ?? 1)
    shade.position.y = .011
    holder.add(shade)
    const settle = () => {
      holder.updateWorldMatrix(true, true)
      const heel = (body.bones.ankleL.getWorldPosition(new T.Vector3()).y - holder.getWorldPosition(new T.Vector3()).y) / holder.getWorldScale(new T.Vector3()).y
      role.pose({
        body, holder, heel,
        at: (x, y, z) => body.model.localToWorld(new T.Vector3(x, y, z)),
        from: (x, y, z) => g.localToWorld(new T.Vector3(x, y, z)),
        add: thing => g.add(thing),
      })
      holder.updateMatrixWorld(true)
      body.update(0, .5)
    }
    if (settled) settle(); else waiting.push(settle)
  }
  const late: Role[] = []
  for (const role of roles) { try { add(role) } catch { late.push(role) } }
  // Some figures live in the clinic cast, which not every host has loaded: fetch it and add them when it arrives.
  if (late.length) loadClinicCast().then(() => late.forEach(role => { try { add(role) } catch (error) { console.warn('fable cast: no figure for', role.name, error) } })).catch(error => console.warn('fable cast: clinic cast missing', error))
  g.userData.settle = () => { if (settled) return; settled = true; waiting.forEach(run => run()) }
}

// Sit on a seat of the given height (metres above the ground the figure stands on): thighs level, feet flat.
// A seat lower than the shin sends the feet forward; a higher one lets the thighs slope down to the knee.
export function sit(s: Stage, height: number, spread = .1) {
  const b = s.body.bones, size = s.holder.scale.y
  const shin = b.ankleL.position.length() + s.heel, thigh = b.kneeL.position.length(), hip = height / size + .1
  const lean = hip < shin ? Math.acos(hip / shin) : 0, slope = hip > shin ? Math.asin(Math.min(.9, (hip - shin) / thigh)) : 0
  for (const side of ['L', 'R'] as const) {
    b[`hip${side}`].rotation.set(1.52 - slope, 0, spread * (side === 'L' ? 1 : -1))
    b[`knee${side}`].rotation.x = -1.52 + slope + lean
    b[`ankle${side}`].rotation.x = -lean
  }
  plant(s.body, s.heel)
}

// Set a seated or standing figure on the ground and return how high its hip joint then is above the ground.
export function settle(s: Stage) {
  plant(s.body, s.heel)
  return s.body.bones.hipL.getWorldPosition(new T.Vector3()).y - s.holder.getWorldPosition(new T.Vector3()).y
}

// Turn a forearm about its length after a reach: 0 leaves the palm up on a bent arm, 1 brings the thumb up,
// 2 lays the palm down on a table or a knee.
export function roll(body: Person, side: 'L' | 'R', amount: number) {
  body.bones[`elbow${side}`].rotation.y = turnIn(side) * amount
  body.model.updateMatrixWorld(true)
}

// The palm's place in the world after a reach, for fixing a thing to a closed hand.
export function palm(body: Person, side: 'L' | 'R') {
  const hand = body.bones[`hand${side}`]
  hand.updateWorldMatrix(true, false)
  return hand.localToWorld(new T.Vector3(0, -.085, 0))
}

// Fix a thing into a hand so that it stays upright in the world whatever the wrist does.
export function hold(body: Person, side: 'L' | 'R', thing: T.Object3D, drop = .085) {
  const hand = body.bones[`hand${side}`]
  hand.updateWorldMatrix(true, false)
  thing.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert()).multiply(body.model.getWorldQuaternion(new T.Quaternion()))
  thing.position.set(0, -drop, 0)
  hand.add(thing)
}

// Where the mouth is, in the world.
export function mouth(body: Person) {
  body.bones.head.updateWorldMatrix(true, false)
  return body.bones.head.localToWorld(new T.Vector3(0, .05, -.097))
}

// Turn a figure's hair grey or white (the cast has no old woman).
export function greyHair(body: Person, color = '#b9b6ae') {
  body.model.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || !/(Hair|Strands)$/.test(mesh.name)) return
    const look = (mesh.material as T.MeshPhysicalMaterial).clone()
    // The hair's own picture is near black, so most of the grey has to be added as a glow of its own.
    look.color.set(color).multiplyScalar(3)
    look.emissiveMap = null
    look.emissive.set(color).multiplyScalar(.42)
    mesh.material = look
  })
}

// A straight thin thing (a skewer, a chopstick, a ladle's handle) between two points in the world, added in the
// object's space.
export function stick(s: Stage, material: T.Material, a: T.Vector3, b: T.Vector3, radius: number, sides = 5) {
  const root = s.holder.parent!, p = root.worldToLocal(a.clone()), q = root.worldToLocal(b.clone())
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, p.distanceTo(q), sides), material)
  mesh.position.copy(p).add(q).multiplyScalar(.5)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize())
  root.add(mesh)
  return mesh
}
