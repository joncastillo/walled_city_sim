import * as T from 'three'
import { rod, wire, random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { plain } from '../worn-kit'

// Supper for three: rice bowls with chopsticks, greens and a steamed fish to share, soy sauce and a pot of tea.
// Blue and white ware of the cheap sort. Metres, on a table top at y 0.

let ware: T.MeshStandardMaterial | undefined
// The picture runs round the outside; the foot and the inside stay white.
export function china() {
  return ware ??= new T.MeshStandardMaterial({ roughness: .16, side: T.DoubleSide, map: canvasMap(512, 128, c => {
    c.fillStyle = '#dde2da'
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = '#2c4f86'
    // Rows run from the foot (bottom of the picture) over the lip.
    for (const [y, h] of [[108, 4], [66, 4], [56, 3]]) c.fillRect(0, y, 512, h)
    for (let i = 0; i < 12; i++) {
      const x = i * 512 / 12 + 20
      for (let k = 0; k < 5; k++) {
        c.beginPath()
        c.ellipse(x + Math.cos(k * 1.26) * 9, 87 + Math.sin(k * 1.26) * 9, 7, 4, k * 1.26, 0, 7)
        c.fill()
      }
      c.fillRect(x + 14, 86, 14, 3)
    }
  }) })
}
export const turned = (profile: number[][], sides = 32) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
function add(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}

export const bowlShape = () => turned([[0, .004], [.024, .004], [.025, 0], [.03, 0], [.031, .008], [.046, .022], [.058, .046], [.061, .056], [.058, .057], [.053, .045], [.04, .024], [.02, .012], [0, .011]])
const plateShape = (r: number) => turned([[0, .004], [r * .6, .004], [r * .62, 0], [r * .7, 0], [r, .018], [r * .97, .021], [r * .68, .008], [0, .007]], 40)

export function supper() {
  const g = new T.Group(), r = random(17)
  for (const [i, angle] of [-2.5, -.35, 1.6].entries()) {
    const x = Math.cos(angle) * .215, z = Math.sin(angle) * .215
    add(g, bowlShape(), china(), [x, 0, z])
    // What is left of the rice.
    if (i !== 1) for (let k = 0; k < 46; k++) {
      const a = r() * 7, out = Math.sqrt(r()) * .037
      add(g, new T.SphereGeometry(.0055, 6, 4), plain('#e6e2d2', .7), [x + Math.cos(a) * out, .026 + (.037 - out) * .4, z + Math.sin(a) * out]).scale.set(1.5, .7, 1)
    }
    // A pair of chopsticks beside each bowl, thick at the hand and fine at the tip.
    const side = new T.Vector3(-Math.sin(angle), 0, Math.cos(angle)), out = new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
    for (const gap of [.072, .081]) {
      const mid = out.clone().multiplyScalar(.205).addScaledVector(side, gap)
      const from = mid.clone().addScaledVector(out, .085), to = mid.clone().addScaledVector(out, -.095 + gap / 9)
      const stick = add(g, new T.CylinderGeometry(.0019, .0034, from.distanceTo(to), 8), plain('#a87a48', .45), [mid.x, .0038, mid.z])
      stick.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
      rod(g, [from.x, .0038, from.z], [from.x - out.x * .022, .0038, from.z - out.z * .022], .0036, plain('#7a1f18', .35), 8)
    }
  }
  // Choy sum on one plate: pale stalks, dark leaves.
  add(g, plateShape(.082), china(), [.015, 0, .075])
  for (let k = 0; k < 11; k++) {
    const x = -.025 + r() * .05, z = .04 + k * .007, y = .013 + r() * .012
    wire(g, [[x, y, z], [x + .03, y + .006, z + (r() - .5) * .02], [x + .052, y, z + (r() - .5) * .02]], .0038, plain('#9cae62', .4))
    const leaf = add(g, new T.SphereGeometry(1, 10, 8), plain(k % 2 ? '#2f5524' : '#41672c', .42), [x - .006, y + .002, z])
    leaf.scale.set(.028, .005, .014)
    leaf.rotation.set(r() - .5, r() * 2, r() - .5)
  }
  // A steamed fish with scallion over it.
  add(g, plateShape(.09), china(), [.035, 0, -.105]).scale.z = .8
  const body = add(g, new T.SphereGeometry(1, 24, 16), plain('#8d8a78', .25, .25), [.025, .02, -.105])
  body.scale.set(.063, .015, .024)
  const tail = add(g, new T.ConeGeometry(.022, .034, 3), plain('#6d6a58', .35, .2), [.095, .016, -.105])
  tail.rotation.z = Math.PI / 2
  tail.scale.x = .25
  add(g, new T.SphereGeometry(.0035, 8, 6), plain('#e8e6da', .2), [-.018, .033, -.098])
  for (let k = 0; k < 16; k++) {
    const x = -.01 + r() * .07, z = -.115 + r() * .02
    wire(g, [[x, .033, z], [x + .012, .037, z + (r() - .5) * .016], [x + .022, .034, z + (r() - .5) * .016]], .0014, plain(k % 3 ? '#5c8a34' : '#d8ddc0', .5))
  }
  // Soy sauce in a glass bottle with a red cap.
  add(g, turned([[0, 0], [.022, 0], [.023, .008], [.023, .075], [.009, .1], [.009, .112], [0, .112]], 20), plain('#2a1408', .08), [-.135, 0, -.135])
  add(g, turned([[0, .032], [.0238, .032], [.0238, .066], [0, .066]], 20), plain('#d9c9a0', .7), [-.135, 0, -.135])
  rod(g, [-.135, .112, -.135], [-.135, .124, -.135], .0105, plain('#8f2218', .35), 16)
  // The teapot: round belly, lid and knob, spout and a cane handle over the top.
  const pot: XYZ = [-.115, 0, .055]
  add(g, turned([[0, 0], [.038, 0], [.058, .022], [.063, .046], [.054, .07], [.032, .083], [.028, .084], [.026, .09], [.012, .096], [0, .097]]), china(), pot)
  add(g, new T.SphereGeometry(.009, 12, 8), plain('#2c4f86', .2), [pot[0], .102, pot[2]])
  wire(g, [[pot[0] + .052, .035, pot[2]], [pot[0] + .08, .055, pot[2]], [pot[0] + .09, .078, pot[2]]], .0085, plain('#dde2da', .16))
  wire(g, [[pot[0] - .046, .066, pot[2]], [pot[0] - .044, .125, pot[2]], [pot[0], .148, pot[2]], [pot[0] + .044, .125, pot[2]], [pot[0] + .046, .066, pot[2]]], .0045, plain('#8a6a3c', .6))
  return g
}
