import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Sample a different strip of the same painted sheet for each upright.
// The bottom of the sheet is the splash line above the step.
function enamel(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 1024, c => {
    const wash = c.createLinearGradient(0, 0, 0, 1024)
    wash.addColorStop(0, '#50524c')
    wash.addColorStop(.12, '#757873')
    wash.addColorStop(.88, '#646961')
    wash.addColorStop(.98, '#574537')
    wash.addColorStop(1, '#322d29')
    c.fillStyle = wash
    c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 950; i++) {
      c.fillStyle = i % 2 ? 'rgba(240,232,205,.08)' : 'rgba(26,23,20,.11)'
      c.fillRect(r() * 256, r() * 1024, 1 + r() * 3, 4 + r() * 96)
    }
    for (let i = 0; i < 1800; i++) {
      const x = r() * 256, y = 1024 * (1 - r() ** 3)
      const size = .6 + r() ** 4 * 3
      c.fillStyle = 'rgba(61,34,21,.28)'
      c.fillRect(x, y, size, size * (1 + r() * 5))
      c.fillStyle = i % 4 ? '#794b30' : '#aaa597'
      c.fillRect(x, y, size, size * .65)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .58, metalness: .23, bumpMap: map, bumpScale: .0007 })
}

export function studioFrame(o: T.Object3D, seed: number) {
  const paint = enamel(seed)
  const steel = new T.MeshStandardMaterial({ color: '#aaa89a', metalness: .54, roughness: .39 })
  const r = random(seed + 73)
  function section(at: XYZ, size: XYZ, bottom = 0) {
    const geometry = new RoundedBoxGeometry(...size, 1, .002)
    const uv = geometry.attributes.uv
    const offset = r()
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, offset + uv.getX(i) * size[0], (bottom + uv.getY(i) * size[1]) / 2.39)
    }
    const part = new T.Mesh(geometry, paint)
    part.position.set(...at)
    o.add(part)
    return part
  }

  // Leave a rebate either side of the 520 mm pane and tiled panel.
  for (const x of [-.421, .161]) section([x, 1.177, -.07], [.060, 2.35, .05])
  for (const [y, height] of [[.031, .056], [.9625, .033], [2.326, .05]]) {
    section([-.13, y, -.07], [.521, height, .05], y - height / 2)
  }

  // Folded gate between two guides. A narrow return stiffens each bar.
  const start = .14, pitch = .033, count = 11
  const end = start + (count - 1) * pitch
  section([.51, 1.195, .06], [.04, 2.386, .08])
  for (const y of [.059, 2.38]) section([(start + end) / 2, y, .075], [.364, .016, .046], y - .008)
  for (let i = 0; i < count; i++) {
    const x = start + i * pitch
    section([x, 1.2195, .071], [.021, 2.303, .019])
    section([x - .008, 1.2195, .059], [.005, 2.303, .004])
  }

  // Adjacent straps alternate in depth so their ends can turn past each other.
  const rise = .056
  const span = Math.hypot(pitch, rise)
  for (const row of [.22, .86, 1.52, 2.14]) {
    for (let i = 0; i < count; i++) {
      const x = start + i * pitch
      const slope = i % 2 ? -rise : rise
      const y = row - slope / 2
      if (i < count - 1) {
        const z = i % 2 ? .088 : .083
        const strap = section([x + pitch / 2, row, z], [span + .012, .014, .004], row)
        strap.rotation.z = Math.atan2(slope, pitch)
      }
      const front = i === 0 ? .085 : .090
      rod(o, [x, y, front + .0004], [x, y, front + .004], .0055, steel, 10)
    }
  }
}
