import * as T from 'three'

// Centres and maximum radii in metres. Keep the chips inside the flat sill, clear of the sash and front bevel.
const chips: [number, number, number][] = [
  [-.035, .092, .03], [.028, .098, .017], [.058, .083, .011], [-.082, .1, .012],
  [.002, .08, .007], [-.215, .092, .019], [-.176, .104, .008], [.09, .102, .006],
]

// Preview on the timber lane window. The clear face, chipped lip and green snapped edge share one closed mesh.
export function fallenGlass(o: T.Object3D, y: number, r: () => number) {
  const positions: number[] = [], colours: number[] = []
  const face = new T.Color('#799389'), edge = new T.Color('#28564c'), lip = new T.Color('#b2d4ca')
  const triangle = (a: T.Vector3, b: T.Vector3, c: T.Vector3, tint: T.Color, alpha: number) => {
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z)
      colours.push(tint.r, tint.g, tint.b, alpha)
    }
  }

  for (const [x, z, radius] of chips) {
    const base = new T.Vector3(x, y + .0003, z)
    const top = base.clone().setY(base.y + .0028)
    const turn = r() * Math.PI * 2, count = 3 + Math.floor(r() * 3)
    // Keep every sector below half a turn so even the long points can be joined to the centre.
    const ring = Array.from({ length: count }, (_, i) => {
      const angle = turn + (i + r() * .38) * Math.PI * 2 / count
      const length = radius * (i ? .45 + r() * .5 : 1)
      const offset = new T.Vector3(Math.cos(angle) * length, 0, -Math.sin(angle) * length * .62)
      const foot = base.clone().add(offset)
      const rim = foot.clone().setY(top.y - .0002 - r() * .0007)
      const inset = Math.min(.25, (.00025 + r() * .0007) / offset.length())
      return { foot, rim, inner: top.clone().addScaledVector(offset, 1 - inset) }
    })
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % count]
      triangle(base, b.foot, a.foot, edge, .2)
      triangle(a.foot, b.foot, b.rim, edge, .78)
      triangle(a.foot, b.rim, a.rim, edge, .78)
      // Unequal slopes split the reflection as the viewer passes.
      triangle(a.rim, b.rim, b.inner, lip, .28 + r() * .42)
      triangle(a.rim, b.inner, a.inner, lip, .22 + r() * .35)
      triangle(top, a.inner, b.inner, face, .16)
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
