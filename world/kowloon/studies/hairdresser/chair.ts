import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

function upholstery() {
  const rng = random(99)
  const grain = canvasMap(256, 256, (c) => {
    c.fillStyle = '#732e28'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 9800; i++) {
      c.fillStyle = rng() < 0.52 ? '#3d211e31' : '#ce7c652c'
      c.fillRect(rng() * 256, rng() * 256, 0.6 + rng() * 1.9, 0.6 + rng() * 1.5)
    }
  })
  return new T.MeshPhongMaterial({ map: grain, specular: 0x664c44, shininess: 33 })
}

export const nickel = new T.MeshPhongMaterial({ color: '#9b998d', specular: 0xd8d7ce, shininess: 68 })
const enamel = new T.MeshPhongMaterial({ color: '#635546', specular: 0x615848, shininess: 28 })
const welt = '#502723'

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
  box(g, [0.252, 0.113, 0.169], [0.102, 0.028, 0.064], '#433a2e')

  function pad(at: XYZ, size: XYZ, radius: number, angle = 0) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(...size, 3, radius), leather)
    if (size[1] > .5) {
      const p = mesh.geometry.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        const side = p.getZ(i) / (size[2] / 2)
        const rise = p.getY(i) / size[1]
        p.setX(i, p.getX(i) - .052 * side * side)
        p.setZ(i, p.getZ(i) * (1 - .36 * rise * rise))
      }
      mesh.geometry.computeVertexNormals()
    }
    mesh.position.set(...at)
    mesh.rotation.z = angle
    g.add(mesh)
  }

  pad([0, 0.511, 0], [0.53, 0.113, 0.565], 0.047)
  box(g, [-0.256, 0.51, 0], [0.013, 0.013, 0.473], welt)
  pad([0.232, 0.822, 0], [0.126, 0.548, 0.537], 0.054, -0.23)
  rod(g, [0.276, 1.08, 0], [0.3, 1.177, 0], 0.018, nickel)
  pad([0.288, 1.179, 0], [0.122, 0.112, 0.269], 0.039, -0.2)
  for (const s of [-1, 1]) {
    const side = s * 0.286
    rod(g, [-0.197, 0.467, side], [-0.221, 0.727, side], 0.018, nickel)
    rod(g, [0.201, 0.5, side], [0.133, 0.749, side], 0.018, nickel)
    rod(g, [-0.226, 0.726, side], [0.158, 0.758, side], 0.022, nickel)
    pad([-0.035, 0.756, side], [0.392, 0.057, 0.08], 0.025, 0.083)
    rod(g, [-0.172, 0.447, s * 0.167], [-0.363, 0.208, s * 0.177], 0.018, nickel)
    rod(g, [-0.363, 0.208, s * 0.177], [-0.485, 0.187, s * 0.177], 0.018, nickel)
    rod(g, [0.237, 0.509, s * 0.19], [0.314, 0.782, s * 0.19], 0.016, enamel)
  }
  const footplate = box(g, [-0.436, 0.203, 0], [0.143, 0.03, 0.356], nickel)
  footplate.rotation.z = 0.16
  for (const dz of [-0.132, -0.088, -0.044, 0, 0.044, 0.088, 0.132])
    box(g, [-0.437, 0.221, dz], [0.105, 0.008, 0.014], '#554c41').rotation.z = 0.16
}

export const chairLeather = upholstery
