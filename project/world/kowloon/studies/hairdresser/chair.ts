import * as T from 'three'
import { cushions } from './cushions'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shopFinish } from '../../../../materials/shop-finish'

function upholstery() {
  const rng = random(99)
  const grain = canvasMap(256, 256, (c) => {
    c.fillStyle = '#792f2c'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 68; i++) {
      const x = rng() * 256, y = rng() * 256, r = 5 + rng() ** 2 * 26
      const wear = c.createRadialGradient(x, y, 0, x, y, r)
      wear.addColorStop(0, i % 3 ? '#ad5b4a42' : '#3723203b')
      wear.addColorStop(1, '#4d292200')
      c.fillStyle = wear
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 6100; i++) {
      c.fillStyle = rng() < 0.52 ? '#3d211e27' : '#ce7c6524'
      c.fillRect(rng() * 256, rng() * 256, 0.65 + rng() * 1.3, 0.6 + rng())
    }
  })
  return new T.MeshPhongMaterial({ map: grain, specular: 0x48342e, shininess: 25 })
}

export const nickel = new T.MeshPhongMaterial({ color: '#8b8b83', specular: 0xe6e0d2, shininess: 79 })
// Chipped brown paint on the cast parts.
const enamel = shopFinish('castiron', .42, .35, '#b09a80', .8)

export function chair(group: T.Group, x: number, z: number, leather: T.Material) {
  const g = new T.Group()
  g.position.set(x, 0, z)
  group.add(g)
  const base = new T.Mesh(new T.LatheGeometry([
    [0, 0.009], [0.274, 0.009], [0.287, 0.019], [0.288, 0.039],
    [0.25, 0.064], [0.176, 0.086], [0.113, 0.129], [0.092, 0.181], [0, 0.181],
  ].map(([r, y]) => new T.Vector2(r, y)), 36), nickel)
  g.add(base)
  rod(g, [0, 0.16, 0], [0, 0.334, 0], 0.085, enamel, 24)
  rod(g, [0, 0.335, 0], [0, 0.444, 0], 0.067, nickel, 24)
  rod(g, [0, 0.424, 0], [0, 0.466, 0], 0.108, enamel, 24)
  box(g, [0.018, 0.449, 0], [0.43, 0.053, 0.49], enamel)
  rod(g, [0.063, 0.169, 0.043], [0.229, 0.119, 0.164], 0.016, nickel)
  box(g, [0.252, 0.113, 0.169], [0.102, 0.028, 0.064], enamel)

  cushions(g, leather)
  for (const side of [-.065,.065]) {
    rod(g, [.274,1.063,side], [.293,1.159,side], .009, nickel)
    rod(g, [.284,1.111,side], [.289,1.132,side], .016, enamel)
  }
  box(g,[.337,1.181,0],[.013,.048,.122],enamel)
  for (const side of [-.047,.047])
    rod(g,[.342,1.181,side],[.347,1.181,side],.006,nickel)
  rod(g,[.341,1.181,0],[.354,1.181,0],.011,nickel)
  rod(g,[.351,1.181,0],[.367,1.181,0],.017,enamel,16)
  rod(g,[.366,1.181,0],[.369,1.181,0],.007,nickel,12)
  for (const s of [-1, 1]) {
    const side = s * 0.286
    // A heavy chrome tube loops round under each red arm pad (study-9).
    const out = s * .333
    wire(g, [[.13, .44, s * .27], [-.19, .455, out], [-.268, .53, out], [-.272, .66, out], [-.215, .724, out],
      [-.04, .734, out], [.14, .726, out], [.215, .675, out], [.21, .52, out], [.13, .44, s * .27]], .021, nickel)
    wire(g,[[.145,.45,s*.184],[.194,.483,side],[.201,.626,side],
      [.185,.706,side],[.201,.894,s*.263],[.24,1.026,s*.21]],.014,nickel)
    rod(g,[.185,.706,side],[.185,.706,s*.313],.023,enamel,16)
    rod(g,[.185,.706,s*.313],[.185,.706,s*.319],.013,nickel,12)
    wire(g, [[-0.172, 0.447, s * 0.167], [-0.352, 0.225, s * 0.177],
      [-0.403, 0.195, s * 0.177], [-0.485, 0.187, s * 0.177]], 0.018, nickel)
    rod(g, [0.237, 0.509, s * 0.19], [0.314, 0.782, s * 0.19], 0.016, enamel)
  }
  const footplate = box(g, [-0.436, 0.203, 0], [0.143, 0.03, 0.356], nickel)
  footplate.rotation.z = 0.16
  for (const dz of [-0.132, -0.088, -0.044, 0, 0.044, 0.088, 0.132])
    box(g, [-0.437, 0.221, dz], [0.105, 0.008, 0.014], enamel).rotation.z = 0.16
}

export const chairLeather = upholstery
