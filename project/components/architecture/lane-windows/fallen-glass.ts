import * as T from 'three'

// Centres and maximum radii in metres. Keep the chips inside the flat sill, clear of the sash and front bevel.
const chips: [number, number, number][] = [
  [-.035, .092, .03], [.028, .098, .017], [.058, .083, .011], [-.082, .1, .012],
  [.002, .08, .007], [-.215, .092, .019], [-.176, .104, .008], [.09, .102, .006],
]

// Preview on the timber lane window. The clear face, chipped lip and green snapped edge share one closed mesh.
export function fallenGlass(o: T.Object3D, y: number, r: () => number) {
  const positions: number[] = [], colours: number[] = []
  const face = new T.Color('#869e98'), edge = new T.Color('#27443d'), lip = new T.Color('#c6ded7')
  const shade = new T.Color('#201810')
  const triangle = (a: T.Vector3, b: T.Vector3, c: T.Vector3, tint: T.Color, alpha: number, middle = alpha, last = alpha) => {
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z)
      colours.push(tint.r, tint.g, tint.b, p === c ? last : p === b ? middle : alpha)
    }
  }

  for (const [x, z, radius] of chips) {
    const base = new T.Vector3(x, y + .0003, z)
    const top = base.clone().setY(base.y + .0028)
    const turn = r() * Math.PI * 2, count = 3 + Math.floor(r() * 3)
    // Keep every sector below half a turn so even the long points can be joined to the centre.
    const corners = Array.from({ length: count }, (_, i) => {
      const angle = turn + (i + r() * .38) * Math.PI * 2 / count
      const length = radius * (i ? .45 + r() * .5 : 1)
      return new T.Vector3(Math.cos(angle) * length, 0, -Math.sin(angle) * length * .62)
    })
    // Chip only the exposed lip. Keep the underside flat and the long cuts mostly straight.
    const ring = corners.flatMap((start, i) => {
      const end = corners[(i + 1) % count]
      const steps = Math.ceil(start.distanceTo(end) / .003)
      return Array.from({ length: steps }, (_, j) => {
        const offset = start.clone().lerp(end, j / steps)
        const inset = Math.min(.3, (.00014 + r() ** 3 * .0013) / offset.length())
        const foot = base.clone().add(offset)
        const rim = base.clone().addScaledVector(offset, 1 - inset * .23)
        rim.y = top.y - .00014 - r() ** 2 * .0011
        const inner = top.clone().addScaledVector(offset, 1 - inset)
        // Feather the contact shadow across the timber, below the foot of the glass.
        const contact = foot.clone().setY(y + .0001)
        const outer = contact.clone().addScaledVector(offset, Math.min(.22, .0016 / offset.length()))
        return { foot, rim, inner, contact, outer }
      })
    })
    const centre = base.clone().setY(y + .0001)
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]
      triangle(centre, a.contact, b.contact, shade, .15)
      triangle(a.contact, a.outer, b.outer, shade, .15, 0, 0)
      triangle(b.outer, b.contact, a.contact, shade, 0, .15, .15)
      triangle(base, b.foot, a.foot, edge, .2)
      const tint = edge.clone().lerp(face, .08 + r() ** 3 * .65)
      triangle(a.foot, b.foot, b.rim, tint, .84)
      triangle(a.foot, b.rim, a.rim, tint, .72)
      // Unequal slopes split the reflection as the viewer passes.
      triangle(a.rim, b.rim, b.inner, lip, .17 + r() ** 2 * .75)
      triangle(a.rim, b.inner, a.inner, lip, .12 + r() ** 2 * .58)
      triangle(top, a.inner, b.inner, face, .21)
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 4))
  geometry.computeVertexNormals()
  const glass = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .09 })
  glass.userData.weathered = true
  o.add(new T.Mesh(geometry, glass))
  return chips
}
