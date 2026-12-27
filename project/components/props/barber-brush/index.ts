import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'

const bristleFinish = new T.MeshStandardMaterial({ vertexColors: true, roughness: .75 })

function tuft(seed: number) {
  const r = random(seed), strands: T.BufferGeometry[] = [], up = new T.Vector3(0, 1, 0)
  const shades = ['#2a211a', '#4a3a29', '#8d7758', '#b7a27c'].map(c => new T.Color(c))
  for (let i = 0; i < 190; i++) {
    const a = i * 2.4, d = Math.sqrt((i + .5) / 190)
    const root = new T.Vector3(Math.cos(a) * d * .017, -.074, Math.sin(a) * d * .017)
    const tip = new T.Vector3(root.x * (1.9 + r() * .4), -.128 - (1 - d * d) * .012 - r() * .006, root.z * (1.9 + r() * .4))
    const run = tip.clone().sub(root)
    const strand = new T.CylinderGeometry(.00035, .0011, run.length(), 3, 1, true)
    strand.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, run.clone().normalize()))
    strand.translate(...root.addScaledVector(run, .5).toArray())
    // Darker at the root, paler where the ends have split.
    const colour = shades[Math.floor(r() * 2)], end = shades[2 + Math.floor(r() * 2)]
    const p = strand.attributes.position, colours = new Float32Array(p.count * 3)
    for (let j = 0; j < p.count; j++) (p.getY(j) < root.y - .012 ? end : colour).toArray(colours, j * 3)
    strand.setAttribute('color', new T.BufferAttribute(colours, 3))
    strands.push(strand)
  }
  return mergeGeometries(strands)
}

/**
 * A barber's neck brush hung bristles down: turned wooden handle, nickel ferrule and tuft.
 * The hanging eye is at the origin and the brush reaches .14 below it.
 */
export function barberBrush(ferrule: T.Material, seed = 1) {
  const g = new T.Group()
  const wood = shopFinish('rosewood', .34, 0, '#b98a68', .5)
  const turned = (points: number[][], material: T.Material) => {
    const mesh = new T.Mesh(new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 24), material)
    g.add(mesh)
  }
  turned([[0, -.054], [.015, -.054], [.012, -.046], [.0085, -.036], [.0105, -.024], [.013, -.012], [.011, -.004], [0, 0]], wood)
  turned([[0, -.075], [.0195, -.075], [.021, -.071], [.0185, -.067], [.0185, -.058], [.0205, -.055], [.015, -.052], [0, -.052]], ferrule)
  g.add(new T.Mesh(tuft(seed), bristleFinish))
  const eye = new T.Mesh(new T.TorusGeometry(.006, .0016, 6, 14), ferrule)
  eye.position.y = .004
  g.add(eye)
  return g
}
