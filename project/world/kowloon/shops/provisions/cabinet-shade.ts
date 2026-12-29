import * as T from 'three'

// Local metres, facing -X. Leave the end boards and back out of the floor mesh.
function footprint() {
  const positions: number[] = [], colors: number[] = [], indices: number[] = []
  function strip(xs: number[], zs: number[], opacity: (x: number, z: number) => number) {
    const start = positions.length / 3
    for (const x of xs) for (const z of zs) {
      const i = positions.length / 3
      positions.push(x, 0, z)
      colors.push(1, 1, 1, opacity(x, z))
      if (i >= start + zs.length && z !== zs[0]) {
        const prev = i - zs.length
        indices.push(prev - 1, prev, i, prev - 1, i, i - 1)
      }
    }
  }

  // Light enters the 82.5 mm opening under the first shelf. It falls off
  // gradually towards the back and much faster beside the two uprights.
  const front = -.2115
  const opening = [-.4045, -.396, -.365, -.29, .29, .365, .396, .4045]
  function recess(x: number, z: number) {
    const depth = Math.min(1, (x - front) / .39)
    const edge = Math.exp((Math.abs(z) - .405) / .022)
    const base = .19 + .61 * Math.sqrt(depth)
    return base + (.86 + .06 * depth - base) * edge
  }
  strip([front, -.18, -.13, -.04, .09, .16, .1825], opening, recess)

  // Fade around the toes. Each side has 15 mm to the middle of the gap
  // between neighbouring cabinets. Keep the apron short by the tea board.
  const edge = [.4045, .43, .455, .46, .469]
  const rim = [...edge.slice(1).reverse().map(z => -z), ...opening, ...edge.slice(1)]
  strip([-.283, -.254, -.232, -.219, front], rim, (x, z) => {
    const fade = (x + .283) / (front + .283)
    const across = Math.abs(z)
    const foot = Math.max(0, Math.min(1, (.469 - across) / .014))
    const contact = across <= .4045 ? recess(front, z) : .84 * foot ** 2
    return contact * fade ** (across < .365 ? 2 : 5)
  })
  for (const side of [-1, 1]) {
    const outside = [.4555, .46, .469].map(z => side * z).sort((a, b) => a - b)
    strip([front, .195, .209], outside, (x, z) => {
      const fade = (.469 - Math.abs(z)) / .014
      return (x === .209 ? .45 : .84) * fade ** 2
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const geometry = footprint()
const shade = new T.MeshBasicMaterial({
  color: 0x0c0905, vertexColors: true, transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -1,
})

export function cabinetShade() {
  const mesh = new T.Mesh(geometry, shade)
  mesh.position.y = .0006
  mesh.userData.contact = true
  mesh.userData.excludeFromBake = true
  return mesh
}
