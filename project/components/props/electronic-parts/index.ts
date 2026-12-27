import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'

// Loose radio and television parts at true size, in metres. Each is added to g standing or lying at (x, y, z),
// y being the surface it rests on. Materials are shared, so any number of them can be batched.
type Finishes = { tin: T.Material, mica: T.Material, plate: T.Material, glass: T.Material, silver: T.Material, copper: T.Material }
let made: Finishes | undefined
export function partFinishes() {
  return made ??= {
    tin: new T.MeshStandardMaterial({ color: '#c3c5bd', roughness: .32, metalness: .85 }),
    mica: new T.MeshStandardMaterial({ color: '#9e9270', roughness: .55 }),
    plate: new T.MeshStandardMaterial({ color: '#55565a', roughness: .5, metalness: .7 }),
    glass: new T.MeshPhongMaterial({ color: '#a9c4c2', transparent: true, opacity: .2, depthWrite: false, shininess: 140, specular: '#ffffff' }),
    silver: new T.MeshStandardMaterial({ color: '#d6d8d4', roughness: .14, metalness: .95 }),
    copper: new T.MeshStandardMaterial({ color: '#b86d32', roughness: .34, metalness: .8 }),
  }
}
type P = T.Object3D

// A thermionic valve: moulded base, plate assembly between mica discs, glass envelope with the getter's mirror
// at the crown. yaw lays it on its side on the bench when lying is set.
export function valve(g: P, x: number, y: number, z: number, tall = .06, lying = false, yaw = 0) {
  const f = partFinishes(), v = new T.Group(), rad = .0135
  for (let i = 0; i < 7; i++) { const a = i / 8 * Math.PI * 2; rod(v, [Math.cos(a) * .006, 0, Math.sin(a) * .006], [Math.cos(a) * .006, .008, Math.sin(a) * .006], .0008, f.tin, 4) }
  rod(v, [0, .008, 0], [0, .02, 0], rad * 1.04, '#2b2019', 14)
  for (const at of [.3, .76]) rod(v, [0, .02 + tall * at, 0], [0, .0215 + tall * at, 0], rad * .84, f.mica, 14)
  box(v, [0, .02 + tall * .53, 0], [rad * 1.1, tall * .46, rad * .55], f.plate)
  for (const s of [-1, 1]) {
    box(v, [s * rad * .66, .02 + tall * .53, 0], [rad * .22, tall * .42, .0012], f.plate)
    rod(v, [s * rad * .4, .02, 0], [s * rad * .4, .02 + tall * .86, 0], .0007, f.tin, 4)
  }
  rod(v, [0, .02, 0], [0, .02 + tall, 0], rad, f.glass, 18)
  const crown = new T.Mesh(new T.SphereGeometry(rad, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2), f.glass)
  crown.position.y = .02 + tall
  const getter = new T.Mesh(new T.SphereGeometry(rad * .9, 14, 4, 0, Math.PI * 2, 0, .8), f.silver)
  getter.position.y = .02 + tall
  const pip = new T.Mesh(new T.ConeGeometry(.003, .008, 8), f.glass)
  pip.position.y = .02 + tall + rad + .002
  v.add(crown, getter, pip)
  v.position.set(x, y + (lying ? rad * 1.04 : 0), z)
  if (lying) v.rotation.set(0, yaw, Math.PI / 2)
  g.add(v)
}

const bands = ['#6a2a1a', '#1c1a16', '#b3271e', '#d8762a', '#c4a23a', '#2a6a46', '#2c4a7a', '#77746a']
// A banded carbon resistor lying with its leads bent to the board.
export function resistor(g: P, x: number, y: number, z: number, yaw = 0, code = 0) {
  const f = partFinishes(), dx = Math.cos(yaw), dz = Math.sin(yaw)
  const at = (t: number, up = .0034): [number, number, number] => [x + dx * t, y + up, z + dz * t]
  wire(g, [at(-.016, .0008), at(-.011), at(.011), at(.016, .0008)], .0006, f.tin)
  rod(g, at(-.0065), at(.0065), .0031, '#c2a06a', 9)
  for (const s of [-1, 1]) rod(g, at(s * .0055), at(s * .0075), .0035, '#c2a06a', 9)
  for (let i = 0; i < 4; i++) rod(g, at(-.0042 + i * .0024), at(-.0031 + i * .0024), .0033, i === 3 ? '#c4a23a' : bands[(code * (i + 3) + i) % 8], 9)
}

// An electrolytic capacitor in its sleeve, the stripe marking the negative lead.
export function electrolytic(g: P, x: number, y: number, z: number, rad = .008, tall = .022, tone = '#2c4a7a') {
  const f = partFinishes()
  rod(g, [x, y, z], [x, y + .0025, z], rad * .9, '#1a1816', 16)
  rod(g, [x, y + .0025, z], [x, y + tall, z], rad, tone, 16)
  rod(g, [x, y + tall, z], [x, y + tall + .0016, z], rad * .84, f.tin, 16)
  box(g, [x, y + tall * .55, z + rad], [rad * .42, tall * .8, .0006], '#d9d2bd')
}

// A small signal transistor: black half round body on three legs.
export function transistor(g: P, x: number, y: number, z: number, yaw = 0) {
  const f = partFinishes(), dx = Math.cos(yaw), dz = Math.sin(yaw)
  rod(g, [x, y + .001, z], [x, y + .006, z], .0048, '#161514', 12)
  for (const s of [-1, 0, 1]) wire(g, [[x + dx * .004, y + .003, z + dz * .004], [x + dx * .014 - dz * s * .004, y + .0007, z + dz * .014 + dx * s * .004]], .0005, f.tin)
}

// A ferrite aerial rod wound with two coils.
export function ferriteAerial(g: P, x: number, y: number, z: number, yaw = 0, length = .14) {
  const f = partFinishes(), dx = Math.cos(yaw), dz = Math.sin(yaw)
  const at = (t: number): [number, number, number] => [x + dx * t, y + .0065, z + dz * t]
  rod(g, at(-length / 2), at(length / 2), .0048, '#2a2826', 14)
  rod(g, at(-length * .34), at(-length * .06), .0066, '#c9b48a', 16)
  for (let i = 0; i < 9; i++) rod(g, at(-length * .33 + i * .0042), at(-length * .33 + i * .0042 + .0026), .0069, f.copper, 16)
  rod(g, at(length * .2), at(length * .3), .0064, f.copper, 16)
}
