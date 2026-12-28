import { sewingCabinet } from './sewing/cabinet'
import { markCondition } from '../../../../../../materials/condition'
import { conditionFor } from '../../../../condition'
import * as T from 'three'
import { glossy } from '../../../../../../materials/shop-reflection'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../../../../../engine/objects'
import { crt } from '../../../../../../components/household/crt'
import { finish } from './bunk'
import { cotton } from './bedding'

const brass = new T.MeshStandardMaterial({ color: '#bd9566', roughness: .38, metalness: .38 })
const black = new T.MeshStandardMaterial({ color: '#241f1d', roughness: .53 })
const silver = new T.MeshStandardMaterial({ color: '#b5a889', roughness: .41, metalness: .46 })

function panel(g: T.Object3D, at: T.Vector3Tuple, size: T.Vector3Tuple, r: number, material: T.Material) {
  const geo = new RoundedBoxGeometry(...size, 2, r)
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}

// A convex dark tube with a silver reveal, two rotary tuners and a slotted speaker.
export function cabinet(g: T.Object3D, seed: number) {
  g.clear()
  // First floor, third bay (13 * floor + 7 * bay).
  if (seed === 27) return sewingCabinet(g, seed)
  const wood = finish('wood'), dark = finish('dark')
  panel(g, [0, .314, .22], [.66, .588, .42], .009, wood)
  panel(g, [0, .624, .225], [.66, .032, .436], .007, dark)
  for (const side of [-1, 1]) {
    const x = side * .165
    panel(g, [x, .31, .438], [.312, .53, .016], .004, dark)
    panel(g, [x, .31, .448], [.268, .482, .007], .003, wood)
    for (const y of [.12, .51]) panel(g, [side * .313, y, .446], [.013, .036, .01], .004, brass)
    wire(g, [[side * .047, .31, .45], [side * .047, .32, .464],
      [side * .047, .382, .464], [side * .047, .392, .45]], .005, brass)
  }
  const condition = conditionFor(seed, 'home')
  const set = crt(seed, condition)
  markCondition(g, condition, set.userData.intentionalDamage)
  set.scale.set(.505 / .52, .332 / .419, .398 / .387)
  set.position.set(0, .658, .245)
  g.add(set)
  // Keep the spacers under the narrower portable cases, which have carry handles.
  // The walnut trim stands proud of the cabinet lid behind it.
  const portable = seed % 4 >= 2
  for (const side of [-1, 1]) {
    for (const z of [.18, .31]) panel(g, [side * (portable ? .102 : .166), .649, z], [.05, .018, .051], .006, black)
    if (portable) continue
    const top = set.position.y + (seed % 4 === 0 ? .408 : .36) * set.scale.y
    panel(g, [side * .02, top + .004, .19], [.039, .008, .035], .003, black)
    rod(g, [side * .02, top + .008, .19], [side * .22, top + .35, .16], .0033, silver)
    rod(g, [side * .02, top + .008, .19], [side * .13, top + .196, .1735], .005, black)
  }
  for (const [i, color] of ['#8d3727', '#ded5bd', '#617552'].entries()) {
    const z = .16 + i * .078
    rod(g, [.29, .64, z], [.29, .718, z], .026, color, 14)
    rod(g, [.29, .718, z], [.29, .729, z], .024, silver, 14)
  }
}

export function hardware(g: T.Object3D, name: string) {
  for (const o of g.children.slice()) if (o instanceof T.Mesh) {
    const color = o.material.name.replace('home-', '')
    if (color === 'wood' || color === 'darkwood') o.material = finish(color === 'wood' ? 'wood' : 'dark')
    if (color === 'iron') o.material = finish('tube')
    if (color === 'bamboo') o.material = brass
    if (color === 'brown') o.material = finish('hide')
    if (color === 'pink') o.material = cotton('checks')
    if (name === 'almirah' && color === 'white') o.removeFromParent()
    else if (color === 'white') o.material = cotton('calico')
  }
  if (name === 'almirah') for (const side of [-1, 1]) {
    for (const y of [.45, 1.5]) panel(g, [side * .41, y, .217], [.017, .067, .018], .004, brass)
    for (const y of [.92, 1.06]) rod(g, [side * .035, y, .219], [side * .035, y, .243], .009, brass)
    for (const y of [.45, .91, .99, 1.55])
      panel(g, [side * .215, y, .225], [.324, .014, .009], .004, finish('wood'))
  }
  if (name === 'stool') for (const x of [-.11, .11]) {
    rod(g, [x - .015, .205, 0], [x + .015, .205, 0], .014, brass, 14)
    for (const z of [-.11, .11]) rod(g, [x, 0, z], [x, .025, z * .88], .014, black)
  }
}

// A cloudy silvered pane. Use the same small reflection as other glossy fittings.
export function mirror(g: T.Object3D) {
  g.clear()
  panel(g, [0, 1.15, .015], [.68, .58, .03], .009, finish('wood'))
  const glass = glossy({ color: '#8c9c91', shininess: 92 }, .65)
  panel(g, [0, 1.15, .034], [.623, .523, .008], .004, glass)
  for (const side of [-1, 1]) {
    panel(g, [side * .315, 1.15, .034], [.008, .53, .008], .003, brass)
    panel(g, [0, 1.15 + side * .264, .034], [.634, .008, .008], .003, brass)
    for (const edge of [-1, 1]) rod(g, [side * .327, 1.15 + edge * .276, .028],
      [side * .327, 1.15 + edge * .276, .032], .004, silver, 8)
  }
}

// Princess seams open into a flared skirt. Body and sleeves share the hanger.
export function dress(g: T.Object3D) {
  g.clear()
  const fabric = cotton('calico').clone()
  fabric.side = T.DoubleSide
  fabric.color.set('#a27cbd')
  wire(g, [[0, 1.85, 0], [0, 1.797, 0], [-.145, 1.74, 0], [.145, 1.74, 0], [0, 1.797, 0]], .004, brass)
  for (const side of [-1, 0, 1]) {
    const cloth = new T.PlaneGeometry(1, 1, 30, 25)
    const { position: p, uv } = cloth.attributes
    for (let j = 0; j < p.count; j++) {
      const u = 2 * uv.getX(j) - 1, v = 1 - uv.getY(j)
      const phase = 16 * u + 1.3 * v + Math.cos(u * 9)
      const z = Math.sin(phase) * (.003 + .008 * v) + .002 * Math.sin(v * 18 + phase)
      if (side) p.setXYZ(j, side * (.107 + v * .05 + u * .04), 1.737 - v * .183 - u * .026, z)
      else {
        const waist = v < .39 ? .136 - .08 * v : .104 + (v - .39) * .142
        const neckline = .05 * Math.abs(u) + .058 * Math.exp(-u * u * 19)
        p.setXYZ(j, u * waist, 1.797 - v * .82 - (1 - v) * neckline + v * .008 * Math.cos(phase), z)
      }
      uv.setXY(j, p.getX(j) / .45, p.getY(j) / .45)
    }
    cloth.computeVertexNormals()
    g.add(new T.Mesh(cloth, fabric))
  }
}
