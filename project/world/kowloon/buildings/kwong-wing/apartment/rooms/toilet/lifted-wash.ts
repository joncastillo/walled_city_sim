import * as T from 'three'

// Inferred loss on the north skim, measured from the west wall and floor.
export const lossCentre = new T.Vector2(.19, .24)

export function liftedWash(g: T.Group, west: number, floor: number, face: number) {
  const positions: number[] = [], colours: number[] = [], indices: number[] = []
  const lime = new T.Color('#bcb3a0')
  // Each strip runs from a bonded root to an uneven free edge. Dimensions in mm.
  function flake(left: number, base: number, width: number, lift: number, lengths: number[]) {
    const start = positions.length / 3
    lengths.forEach((length, i) => {
      const u = i / (lengths.length - 1)
      for (const t of [0, .55, 1]) {
        const x = left + width * u
        const y = base - length * t - .08 * x + 1.8 * Math.sin(i * 2 + left)
        const z = .35 + lift * t * t * (.65 + .35 * Math.sin(Math.PI * u))
        positions.push(x / 1000, y / 1000, z / 1000)
        const shade = .55 + .23 * t + .12 * Math.sin(i * 4)
        colours.push(lime.r * shade, lime.g * shade, lime.b * shade)
      }
      if (!i) return
      for (let row = 0; row < 2; row++) {
        const a = start + (i - 1) * 3 + row
        indices.push(a, a + 1, a + 3, a + 3, a + 1, a + 4)
      }
    })
  }
  flake(-43, 102, 13, 2, [3, 9, 7, 11, 4])
  flake(-26, 114, 31, 4, [6, 14, 13, 22, 17, 19, 8, 4])
  flake(7, 112, 9, 1.5, [6, 11, 8, 2])
  flake(28, 107, 18, 2.6, [2, 7, 14, 8, 10, 3])
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .93 }))
  mesh.name = 'Lifted limewash'
  mesh.position.set(west + lossCentre.x, floor + lossCentre.y, face)
  g.add(mesh)
}
