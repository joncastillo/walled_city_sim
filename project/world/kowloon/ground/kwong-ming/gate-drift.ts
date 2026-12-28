import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Dirt swept and washed against the foot track of a gate that stays shut: deepest against the steel, thinning
// to a ragged edge on the floor. `face` is the plane just clear of the track; the drift runs out into the lane.
export function gateDrift(g: T.Group, side: number, face: number, from: number, to: number) {
  const r = random(325), map = canvasMap(1024, 64, c => {
    c.fillStyle = '#453a2d'; c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = ['rgba(18,13,8,.6)', 'rgba(128,108,80,.45)', 'rgba(96,58,32,.5)', 'rgba(170,160,136,.3)'][i % 4]
      c.fillRect(r() * 1024, r() * 64, 1 + r() * r() * 5, 1 + r() * r() * 4)
    }
  })
  // The outer edge breaks up into loose grains on the floor. The top of this picture is the edge; black is bare.
  const cover = canvasMap(1024, 64, c => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 1024, 64)
    c.fillStyle = '#000000'
    for (let i = 0; i < 5200; i++) {
      const up = r() * r() * 30
      c.beginPath(); c.arc(r() * 1024, up, .8 + r() * 2.6 * (1 - up / 34), 0, 7); c.fill()
    }
  })
  // Cross-section: how far across the drift, and how much of its depth is left there.
  const section = [[0, 1], [.12, .82], [.3, .5], [.55, .26], [.8, .11], [1, 0]]
  const rows = Math.max(2, Math.round((to - from) / .018)), pos: number[] = [], uv: number[] = [], idx: number[] = []
  let deep = .008, reach = .04
  for (let j = 0; j <= rows; j++) {
    deep = T.MathUtils.clamp(deep + (r() - .5) * .004, .004, .0125)
    reach = T.MathUtils.clamp(reach + (r() - .5) * .018, .018, .075)
    const z = from + (to - from) * j / rows, end = Math.min(1, Math.min(j, rows - j) / 3)
    section.forEach(([t, h], k) => {
      const lump = k && k < section.length - 1 ? (r() - .5) * .0022 : 0
      pos.push(face - side * reach * t, .0008 + Math.max(0, deep * h * (.35 + .65 * end) + lump), z)
      uv.push((z - from) * 1.6, t)
      if (!k || !j) return
      const a = (j - 1) * section.length + k - 1, b = a + section.length
      // Wound to face up, whichever wall the gate is on.
      if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b)
      else idx.push(a, b, a + 1, a + 1, b, b + 1)
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: .96, alphaMap: cover, alphaTest: .5 })))
}
