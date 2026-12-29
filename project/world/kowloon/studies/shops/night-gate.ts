import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glossEnamel } from '../../../../materials/enamel'
import { box, rod, T } from './kit'

// P61 middle opening, facing +Z. Dimensions in metres. The track and joint construction are estimates.
// Preview in /tools/shop-view/?shop=nightFront
export function foldedGate(g: T.Group, left: number, right: number, height: number, pitch: number) {
  const mid = (left + right) / 2
  const width = right - left - .004
  const jamb = .044
  const sill = .05
  const head = height - .06
  const frame = glossEnamel('#34524d', { chips: .6, roughness: .56 })
  const track = glossEnamel('#716c5e', { chips: 1.4, roughness: .52 })
  const paint = glossEnamel('#53625c', { chips: 1.2, roughness: .43 })
  const strip = glossEnamel('#788078', { chips: .7, roughness: .38 })
  const steel = new T.MeshStandardMaterial({ color: '#aaa593', metalness: .68, roughness: .35 })

  // Leave the room floor behind the threshold. Both jambs stop between the continuous rails.
  box(g, [mid, (sill + .002) / 2, .049], [width, sill - .002, .094], track)
  box(g, [mid, head + .029, .046], [width, .058, .088], frame)
  for (const sign of [-1, 1]) {
    const x = mid + sign * (width - jamb) / 2
    box(g, [x, (sill + head) / 2, .044], [jamb, head - sill - .002, .084], frame)
  }
  const run = width - 2 * jamb - .004
  for (const z of [.027, .075]) {
    box(g, [mid, sill + .006, z], [run, .01, .008], steel)
    box(g, [mid, head - .012, z], [run, .022, .008], track)
  }

  const first = mid - run / 2 + .021
  const barHeight = head - sill - .004
  const wide = new RoundedBoxGeometry(.034, barHeight, .024, 1, .002)
  const narrow = new RoundedBoxGeometry(.019, barHeight, .024, 1, .002)
  for (let i = 0; i < 7; i++) {
    const upright = new T.Mesh(i % 2 ? narrow : wide, paint)
    upright.position.set(first + pitch * i, (head + sill) / 2, .049)
    g.add(upright)
  }

  // Each X spans three uprights. Set the two leaves in separate planes so they can slide past each other.
  const span = 2 * pitch - .02
  const rise = .23
  const angle = Math.atan2(span, rise)
  const link = new RoundedBoxGeometry(.012, Math.hypot(span, rise) + .012, .003, 1, .001)
  for (let row = 0; row < 5; row++) {
    const y = sill + .29 + row * (head - sill - .58) / 4
    for (let bay = 0; bay < 3; bay++) {
      const x = first + (2 * bay + 1) * pitch
      for (const side of [-1, 1]) {
        const brace = new T.Mesh(link, strip)
        brace.position.set(x, y, .0655 + side * .002)
        brace.rotation.z = side * angle
        g.add(brace)
        const face = brace.position.z + .0015
        for (const end of [-1, 1]) {
          const u = x - end * side * span / 2
          const v = y + end * rise / 2
          rod(g, [u, v, face + .0003], [u, v, face + .003], .004, steel, 8)
        }
      }
      rod(g, [x, y, .0693], [x, y, .073], .005, steel, 10)
    }
  }
}
