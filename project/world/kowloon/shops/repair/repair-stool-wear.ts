import * as T from 'three'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { rod, wire, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Years of use on the repairer's stool frame and the shade it throws on the floor. Everything here is added
// to the shared stool's own group, so it is in that stool's frame: origin on the floor under the middle.

// The wet concrete lies 5 mm up in the lane, with the sweepings' dirt just over it; shade must sit above both.
const floor = .0062

// The shared stool's legs and lower rails (components/props/stool): the leg of corner [sx, sz] at height y.
const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
function legAt([sx, sz]: number[], y: number, height: number, radius: number) {
  const k = T.MathUtils.lerp(radius * .8, radius * .56, y / (height - .07))
  return new T.Vector3(sx * k, y, sz * k)
}

// A skin just over a round timber that fades out along it, for stains and rubbed patches.
function skin(parent: T.Group, from: T.Vector3, to: T.Vector3, radius: number, material: T.Material) {
  const run = to.clone().sub(from)
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, run.length(), 12, 1, true), material)
  mesh.position.copy(from).addScaledVector(run, .5)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), run.normalize())
  parent.add(mesh)
}

// How solid a skin is from its first end (bottom of the picture) to its last.
const fade = (stops: number[]) => canvasMap(16, 64, c => {
  const ramp = c.createLinearGradient(0, 64, 0, 0)
  stops.forEach((solid, i) => ramp.addColorStop(i / (stops.length - 1), `rgb(${solid},${solid},${solid})`))
  c.fillStyle = ramp
  c.fillRect(0, 0, 16, 64)
})

let wear: { damp: T.Material, rubbed: T.Material } | undefined
function wearFinishes() {
  const thin = { transparent: true, depthWrite: false }
  return wear ??= {
    damp: new T.MeshStandardMaterial({ ...thin, color: '#1c140c', roughness: .35, alphaMap: fade([235, 190, 60, 0]) }),
    rubbed: new T.MeshStandardMaterial({ ...thin, color: '#b99c72', roughness: .4, alphaMap: fade([0, 130, 175, 90, 0]) }),
  }
}

export function wornTimber(seat: T.Group, height: number, radius: number) {
  const { damp, rubbed } = wearFinishes()
  // Damp and black dirt have climbed each foot from the wet floor.
  corners.forEach((corner, i) => {
    const high = .05 + (i % 3) * .012
    skin(seat, legAt(corner, .003, height, radius), legAt(corner, high, height, radius), .0196, damp)
  })
  // Shoes have rubbed the two low rails pale.
  for (const i of [1, 3]) {
    const a = legAt(corners[i], .13, height, radius), b = legAt(corners[(i + 1) % 4], .13, height, radius)
    skin(seat, a.clone().lerp(b, .15), a.clone().lerp(b, .85), .01235, rubbed)
  }
}

// A splint of wood bound to one front leg with tie wire.
export function legSplint(seat: T.Group, height: number, radius: number) {
  const out = .024, thin = .009, thick = .019
  const leg = (y: number) => legAt(corners[1], y, height, radius)
  const beside = (y: number): XYZ => [leg(y).x, y, leg(y).z + out]
  rod(seat, beside(.2), beside(.36), thin, '#8a6a44', 8)
  const iron = new T.MeshStandardMaterial({ color: '#77746a', metalness: .7, roughness: .5 })
  // Several tight turns, each drawn round leg and splint together.
  const binding = (from: number, turns: number) => Array.from({ length: turns * 16 + 1 }, (_, i): XYZ => {
    const a = i / 16 * Math.PI * 2, y = from + i / 16 * .0032
    const onSplint = out * Math.sin(a) + thin > thick
    const reach = (onSplint ? thin : thick) + .001
    return [leg(y).x + Math.cos(a) * reach, y, leg(y).z + (onSplint ? out : 0) + Math.sin(a) * reach]
  })
  for (const from of [.215, .325]) wire(seat, binding(from, 5), .0013, iron)
  // The twisted tail left sticking out.
  const end = binding(.325, 5).at(-1)!
  wire(seat, [end, [end[0] + .016, end[1] - .006, end[2] + .004], [end[0] + .019, end[1] - .022, end[2] + .007]], .0013, iron)
}

let under: T.Material | undefined
// A faint round shade under the seat, and a tight dark patch where each foot stands.
export function floorShade(seat: T.Group, radius: number) {
  under ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 128, c => {
    const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    soft.addColorStop(0, 'rgba(8,7,5,.5)')
    soft.addColorStop(.55, 'rgba(8,7,5,.32)')
    soft.addColorStop(1, 'rgba(8,7,5,0)')
    c.fillStyle = soft
    c.fillRect(0, 0, 128, 128)
  }) })
  const broad = new T.Mesh(new T.PlaneGeometry(radius * 2.7, radius * 2.7).rotateX(-Math.PI / 2), under)
  broad.position.y = floor
  broad.userData.contact = true
  seat.add(broad)
  for (const [sx, sz] of corners) {
    const foot = contactShadow(.085, .085, floor + .0004)
    foot.position.x = sx * radius * .8
    foot.position.z = sz * radius * .8
    seat.add(foot)
  }
}
