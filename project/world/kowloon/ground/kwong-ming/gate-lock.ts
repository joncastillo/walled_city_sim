import * as T from 'three'
import { random, rod, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The lock set on a shut folding gate (P10): a drop bolt in ringed keeps, and a hasp over a staple with a
// padlock hung through it. Every distance `p` is how far a part stands out from the gate's plane x = x0.

// Handled metal: old grey-green paint or brass, scratched, with rust or tarnish in the low spots.
export function worn(base: string, stain: string, roughness: number, metalness: number) {
  const map = canvasMap(128, 128, c => {
    const r = random(341)
    c.fillStyle = base; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 70; i++) {
      const x = r() * 128, y = r() * 128, R = 2 + r() * r() * 22, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, stain); g.addColorStop(1, 'rgba(70,44,24,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 3 ? 'rgba(12,10,8,.4)' : 'rgba(232,230,214,.35)'; c.fillRect(r() * 128, r() * 128, 1 + r() * r() * 9, 1) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness, metalness })
}

export function gateLock(g: T.Group, side: number, x0: number, zz: number) {
  const iron = worn('#62665f', 'rgba(104,58,28,.75)', .52, .55)
  const bright = worn('#b4b7b2', 'rgba(110,86,60,.45)', .32, .75)
  const brass = worn('#a58a45', 'rgba(52,44,22,.42)', .4, .7)
  const dark = new T.MeshStandardMaterial({ color: '#15120e', roughness: .9 })
  const at = (p: number, y: number, z: number): XYZ => [x0 - side * p, y, z]
  const add = (geometry: T.BufferGeometry, material: T.Material, p: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(...at(p, y, z))
    g.add(m)
    return m
  }
  const plate = (p: number, y: number, z: number, deep: number, high: number, wide: number, material = iron) =>
    add(new T.BoxGeometry(deep, high, wide), material, p, y, z)
  const screw = (p: number, y: number, z: number) => {
    const head = add(new T.SphereGeometry(.0048, 8, 6), iron, p, y, z)
    head.scale.x = .55
    add(new T.BoxGeometry(.0008, .0012, .0075), dark, p + .0029, y, z).rotation.x = y * 41 + z * 23
  }

  // The bolt drops into a socket on the bottom track; its head is bent over for the hand.
  const bar = .05
  rod(g, at(bar, .062, zz), at(bar, 1.172, zz), .0085, iron, 12)
  add(new T.SphereGeometry(.0085, 10, 6), bright, bar, 1.172, zz)
  rod(g, at(bar, 1.172, zz), at(bar, 1.172, zz - .045), .0075, bright, 10)
  add(new T.SphereGeometry(.0095, 10, 8), bright, bar, 1.172, zz - .045)
  const socket = (y: number) => add(new T.TorusGeometry(.0125, .0035, 8, 18), iron, bar, y, zz).rotation.x = Math.PI / 2
  socket(.064)
  plate(.04, .06, zz, .012, .012, .04)
  // Keeps stand clear of the barrier gate's straps at .34 and 1.02.
  for (const y of [.43, .66, .9, 1.12]) {
    plate(.0362, y, zz, .0032, .036, .066)
    socket(y)
    for (const dz of [-.025, .025]) screw(.0384, y, zz + dz)
  }
  // The pull knob on the bolt, rubbed bright.
  rod(g, at(bar + .007, .79, zz), at(bar + .03, .79, zz), .0055, bright, 10)
  add(new T.SphereGeometry(.012, 12, 10), bright, bar + .034, .79, zz)

  // Hasp: a fixed leaf, a knuckle, and the flap shut over the staple.
  const y = 1.25, staple = zz + .064, hang = .055
  plate(.0362, y, zz + .002, .0032, .044, .034)
  for (const dy of [-.014, .014]) screw(.0384, y + dy, zz - .006)
  for (const dy of [-.015, 0, .015]) rod(g, at(.041, y + dy - .0065, zz + .022), at(.041, y + dy + .0065, zz + .022), .0058, iron, 10)
  plate(.0405, y, zz + .054, .0036, .034, .062)
  add(new T.TorusGeometry(.012, .0034, 8, 18), bright, hang, y, staple)

  // The shackle passes through the staple and drops into a rounded brass body.
  const crown = y - .0045, leg = .016, top = 1.2
  const bow = add(new T.TorusGeometry(leg, .0042, 8, 18, Math.PI), bright, hang, crown - leg, staple)
  bow.rotation.y = Math.PI / 2
  for (const dz of [-leg, leg]) rod(g, at(hang, top - .002, staple + dz), at(hang, crown - leg, staple + dz), .0042, bright, 10)
  const w = .025, h = .025, round = .008, body = new T.Shape()
  body.moveTo(-w + round, -h)
  body.lineTo(w - round, -h); body.quadraticCurveTo(w, -h, w, -h + round * 1.6)
  body.lineTo(w, h - round); body.quadraticCurveTo(w, h, w - round, h)
  body.lineTo(-w + round, h); body.quadraticCurveTo(-w, h, -w, h - round)
  body.lineTo(-w, -h + round * 1.6); body.quadraticCurveTo(-w, -h, -w + round, -h)
  const shell = new T.ExtrudeGeometry(body, { depth: .016, bevelEnabled: true, bevelSize: .0028, bevelThickness: .0035, bevelSegments: 3, curveSegments: 6 })
  shell.translate(0, 0, -.008)
  // Extruded coordinates are metres, so spread the wear picture over the body.
  const uv = shell.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16 + .5, uv.getY(i) * 16 + .5)
  add(shell, brass, hang, top - h - .0028, staple).rotation.y = Math.PI / 2
  // Pressed bands round the body, then the keyway.
  for (const dy of [-.014, -.02]) plate(hang + .0119, top - h + dy, staple, .0012, .0022, .04, brass)
  rod(g, at(hang + .0117, top - h + .002, staple), at(hang + .0127, top - h + .002, staple), .0052, bright, 14)
  plate(hang + .0133, top - h + .002, staple, .0008, .0064, .0016, dark)
}
