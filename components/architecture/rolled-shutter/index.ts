import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../engine/objects'
import { selfLight } from '../self-light'
import { paintUpright, shutterPaint } from './paint'
import { hangings } from './hangings'

// A roller shutter wound up above its opening: hood and coil, a few courses still hanging, the bottom rail with
// its handles and lock, the two side channels and the hook pole that pulls it down. Metres. The street is
// toward -X, the opening runs along z from `from` to `to`, and the coil's axle is at x, height `top`.
export function rolledShutter(x: number, from: number, to: number, top = 2.02, seed = 2209) {
  const g = new T.Group(), r = random(seed), mid = (from + to) / 2, width = to - from
  const sheet = shutterPaint(seed), iron = new T.MeshStandardMaterial({ color: '#57544c', roughness: .5, metalness: .65 })
  const rust = new T.MeshStandardMaterial({ color: '#7a4526', roughness: .85 })
  // A round length along z whose paint runs with it.
  const roll = (at: [number, number, number], radius: number, length: number, material: T.Material, open = false, start = 0, sweep = Math.PI * 2) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, length, 28, 1, open, start, sweep).rotateX(Math.PI / 2), material)
    mesh.position.set(...at)
    g.add(mesh)
    return mesh
  }
  // The wound curtain, each course standing proud of the last, and the sheet hood over it.
  roll([x, top, mid], .072, width - .07, sheet)
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + .2
    rod(g, [x + Math.cos(a) * .074, top + Math.sin(a) * .074, from + .04], [x + Math.cos(a) * .074, top + Math.sin(a) * .074, to - .04], .0085, sheet, 8)
  }
  const tin = sheet.clone()
  tin.side = T.DoubleSide
  // From low at the back, over the top, to just past the crown on the street side.
  roll([x, top + .006, mid], .106, width + .01, tin, true, Math.PI * .42, Math.PI * 1.08)
  rod(g, [x - .105, top + .012, from], [x - .105, top + .012, to], .006, iron, 8)
  for (const [z, s] of [[from, 1], [to, -1]]) {
    box(g, [x + .006, top + .006, z + s * .006], [.2, .2, .01], sheet)
    roll([x, top, z + s * .018], .03, .016, iron)
    roll([x, top, z + s * .03], .012, .016, rust)
    for (const [dx, dy] of [[-.075, -.075], [.075, -.075], [.075, .075], [-.075, .075]]) roll([x + dx, top + dy, z + s * .013], .007, .006, rust)
  }
  // The courses still hanging: rounded slats with a hooked joint between each.
  const face = x - .068, pitch = .044, courses = 4, hang = top - .03
  for (let i = 0; i < courses; i++) {
    const y = hang - (i + .5) * pitch
    const slat = new T.Mesh(new T.CylinderGeometry(pitch * .6, pitch * .6, width - .05, 10, 1, true, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(.4, 1, 1), sheet)
    slat.position.set(face, y, mid)
    g.add(slat)
    box(g, [face, y + pitch / 2, mid], [.008, .006, width - .05], iron)
    for (const z of [from + .024, to - .024]) box(g, [face - .002, y, z], [.016, pitch * .8, .012], iron)
  }
  // Bottom rail: angle iron with two lift handles, the keyway and an open padlock left in the hasp.
  const foot = hang - courses * pitch - .022
  box(g, [face - .006, foot, mid], [.022, .046, width - .04], sheet)
  // The angle is a little shorter than the rail and sits a hair higher, so the two share no face.
  box(g, [face + .012, foot - .0195, mid], [.03, .006, width - .046], iron)
  for (const s of [-1, 1]) {
    const z = mid + s * width * .2
    wire(g, [[face - .017, foot + .004, z - .05], [face - .046, foot - .022, z - .038], [face - .046, foot - .022, z + .038], [face - .017, foot + .004, z + .05]], .0062, '#2e2c28')
    for (const k of [-.05, .05]) rod(g, [face - .017, foot + .004, z + k], [face - .023, foot + .004, z + k], .012, iron, 10)
  }
  rod(g, [face - .017, foot, mid], [face - .024, foot, mid], .016, new T.MeshStandardMaterial({ color: '#a8894a', roughness: .34, metalness: .85 }), 16)
  box(g, [face - .0245, foot, mid], [.001, .012, .0035], '#16130e')
  for (let z = from + .07; z < to; z += .11) rod(g, [face - .017, foot + .012, z], [face - .02, foot + .012, z], .0042, rust, 8)
  hangings(g, face, foot, mid + width * .34)
  // Side channels, their lips turned in over the curtain, screwed to the jambs and rusted at the foot.
  const height = top - .1
  for (const [z, s] of [[from, 1], [to, -1]]) {
    const at = z + s * .02
    box(g, [x - .03, height / 2 + .02, at - s * .014], [.072, height, .008], sheet)
    // The lips stop a little short of the back plate at both ends, so their ends are not in one plane with its ends.
    for (const dx of [-.064, .004]) box(g, [x + dx, height / 2 + .02, at], [.006, height - .006, .03], sheet)
    for (let y = .16; y < height; y += .34) {
      rod(g, [x - .067, y, at + s * .004], [x - .072, y, at + s * .004], .008, iron, 10)
      box(g, [x - .0722, y, at + s * .004], [.0008, .011, .0022], '#14110c')
    }
    for (let i = 0; i < 22; i++) box(g, [x - .0675, .025 + r() ** 2.4 * .5, at + (r() - .5) * .022], [.0012, .01 + r() * .045, .003 + r() * .012], rust)
    box(g, [x - .03, .012, at], [.085, .022, .046], iron)
  }
  // Rust freckles along the hood's lip and the rail.
  for (let i = 0; i < 26; i++) {
    const z = from + .05 + r() * (width - .1), low = i % 2 === 0
    box(g, [low ? face - .0178 : x - .1055, low ? foot + (r() - .5) * .036 : top + .012 + (r() - .5) * .012, z], [.001, .002 + r() * .004, .002 + r() * r() * .012], rust)
  }
  // Hook pole leaning in the channel.
  rod(g, [x - .1, .012, to - .09], [x - .055, 1.58, to - .065], .0095, iron, 10)
  wire(g, [[x - .055, 1.58, to - .065], [x - .05, 1.66, to - .063], [x - .08, 1.69, to - .063], [x - .105, 1.65, to - .063]], .0095, '#55524a')
  const grip = new T.Mesh(new RoundedBoxGeometry(.032, .26, .032, 2, .012), new T.MeshStandardMaterial({ color: '#6e4526', roughness: .6 }))
  grip.position.set(x - .089, .4, to - .083)
  grip.rotation.z = -.029
  g.add(grip)
  for (const part of g.children) {
    const mesh = part as T.Mesh
    if (mesh.material === sheet || mesh.material === tin) paintUpright(mesh)
  }
  // The porch gets almost no sky, so the paint carries a little light of its own.
  selfLight(g, .07)
  return g
}
