import * as T from 'three'
import { picture } from '../brothel'

// Metres from the centre of the grip. The flat foot sits 26 mm below it.
export const halfHeight = .026
const profile = [
  [0, 0], [.025, 0], [.036, .006], [.04, .017], [.038, .029], [.031, .041], [.018, .049], [0, .052]
]
const loaf = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h - halfHeight)), 24)
// The profile is convex. Stop the fingers at the outermost sloping face.
const faces = profile.slice(1).map(([r, h], i) => {
  const dr = r - profile[i][0], dh = h - profile[i][1], length = Math.hypot(dr, dh)
  return { r, y: h - halfHeight, radial: dh / length, vertical: -dr / length }
})

export function bunClearance(point: T.Vector3) {
  const radius = Math.hypot(point.x, point.z)
  let gap = -Infinity
  for (const face of faces) {
    gap = Math.max(gap, (radius - face.r) * face.radial + (point.y - face.y) * face.vertical)
  }
  return gap
}

let glaze: T.MeshStandardMaterial | undefined

// Shared by the packer's hand and the rows of buns in the Arranz room.
export function bakedBun() {
  glaze ??= new T.MeshStandardMaterial({ roughness: .42, map: picture(211, (c, r) => {
    const crust = c.createLinearGradient(0, 0, 0, 512)
    crust.addColorStop(0, '#8a4312')
    crust.addColorStop(.3, '#b4661c')
    crust.addColorStop(.55, '#d8993c')
    crust.addColorStop(.72, '#e8c27a')
    crust.addColorStop(1, '#d9b980')
    c.fillStyle = crust
    c.fillRect(0, 0, 512, 512)
    // Uneven browning under the glaze. Wrap the larger patches across the join.
    for (let i = 0; i < 85; i++) {
      const x = r() * 512, y = 40 + r() * 285, radius = 9 + r() * 30
      for (const u of [x, x < 256 ? x + 512 : x - 512]) {
        const patch = c.createRadialGradient(u, y, 0, u, y, radius)
        patch.addColorStop(0, i % 2 ? 'rgba(86,31,6,.24)' : 'rgba(255,208,100,.21)')
        patch.addColorStop(1, 'rgba(165,82,16,0)')
        c.fillStyle = patch
        c.fillRect(u - radius, y - radius, radius * 2, radius * 2)
      }
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(90,40,8,.14)' : 'rgba(255,225,160,.14)'
      c.beginPath()
      c.ellipse(r() * 512, 12 + r() * 440, 1 + r() * 2, 1 + r() * 3, r() * Math.PI, 0, 2 * Math.PI)
      c.fill()
    }
  }) })
  glaze.map!.wrapT = T.ClampToEdgeWrapping
  return new T.Mesh(loaf, glaze)
}
