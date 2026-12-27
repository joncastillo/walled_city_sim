import * as T from 'three'
import { box, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A bare fluorescent tube clipped straight to a wall between two end caps, lit cold white (moma96). `from` and
// `to` are the ends of the tube; `back` is the step from its axis to the wall behind it, for caps and clips.
let skin: T.MeshStandardMaterial | undefined
function glass() {
  if (skin) return skin
  const map = canvasMap(32, 256, c => {
    c.fillStyle = '#f0f4ec'; c.fillRect(0, 0, 32, 256)
    const ends = c.createLinearGradient(0, 0, 0, 256)
    for (const [at, a] of [[0, .85], [.1, 0], [.9, 0], [1, .85]]) ends.addColorStop(at, `rgba(72,58,40,${a})`)
    c.fillStyle = ends; c.fillRect(0, 0, 32, 256)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(90,76,50,.25)'; c.fillRect(i * 13 % 32, i * 67 % 256, 1, 2) }
  })
  skin = new T.MeshStandardMaterial({ map, roughness: .25, emissive: '#eef6ff', emissiveMap: map, emissiveIntensity: 1.7 })
  return skin
}

export function wallTube(g: T.Object3D, from: XYZ, to: XYZ, back: XYZ, radius = .016) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to), along = b.clone().sub(a).normalize()
  const at = (p: T.Vector3) => p.toArray() as XYZ
  rod(g, from, to, radius, glass(), 14)
  const cap = new T.MeshStandardMaterial({ color: '#bdb7a2', roughness: .5 })
  const clip = new T.MeshStandardMaterial({ color: '#15130f', roughness: .6, metalness: .4 })
  for (const [end, way] of [[a, -1], [b, 1]] as const) {
    rod(g, at(end), at(end.clone().addScaledVector(along, way * .028)), radius * 1.12, cap, 14)
    rod(g, at(end.clone().addScaledVector(along, way * .014)), at(end.clone().addScaledVector(along, way * .014).add(new T.Vector3(...back))), .006, clip, 8)
  }
  // The black clip that holds the upper end.
  const top = a.y > b.y ? a : b
  box(g, [top.x, top.y + .032, top.z], [radius * 2.1, .03, .05], clip)
}
