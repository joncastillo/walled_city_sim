import * as T from 'three'

// The two flight centres are about half a metre either side of the rail.
// Follow the turn in metres so the same path controls wear and polish.
export function turnWear(i: number, j: number) {
  const x = (i + .5) * 1.1 / 32
  const z = (j + .5) * 2.14 / 66 - 1.04
  const distance = Math.hypot(x, z) - .56
  return Math.exp(-((distance / .23) ** 2))
}

// One continuous skin. Each cell slopes down to its neighbours at the
// joint centre. Keep the outside rim flush with the concrete shell.
export function turnMosaic({ width, height, depth }: T.BoxGeometry['parameters']) {
  const points: number[] = [], uv: number[] = [], indices: number[] = []
  function vertex(x: number, y: number, drop: number) {
    points.push(width * (x / 512 - .5), height / 2 - drop, depth * (y / 990 - .5))
    uv.push(x / 512, 1 - y / 1024)
  }

  function tile(i: number, j: number, x: number, y: number, chip: number, sx: number, sy: number, wear: number) {
    const base = points.length / 3
    const left = i * 16, top = j * 15
    const face = .00022 * wear
    const corner = (u: number, v: number) => {
      const a = left + (sx > 0 ? u : 16 - u)
      const b = top + (sy > 0 ? v : 15 - v)
      vertex(a, b, a === 0 || b === 0 || a === 512 || b === 990 ? 0 : .00125)
    }
    corner(0, 0)
    corner(0, 15)
    corner(16, 15)
    corner(16, 0)
    // Mirror the cut corner exactly as on the colour map. Duplicate the
    // inner ring so the bevel normals do not bend the flat tile face.
    for (let ring = 0; ring < 2; ring++) {
      const inset = (u: number, v: number) =>
        vertex(x + (sx > 0 ? u : 14.6 - u), y + (sy > 0 ? v : 13.6 - v), face)
      inset(0, chip * .75)
      inset(0, 13.6)
      inset(14.6, 13.6)
      inset(14.6, 0)
      inset(chip, 0)
    }
    const tri = (a: number, b: number, c: number) => {
      if (sx === sy) indices.push(base + a, base + b, base + c)
      else indices.push(base + a, base + c, base + b)
    }
    for (let k = 0; k < 4; k++) {
      tri(k, (k + 1) % 4, k + 5)
      tri(k, k + 5, k + 4)
    }
    tri(0, 4, 8)
    tri(11, 12, 13)
    tri(11, 13, 9)
    tri(11, 9, 10)
  }

  function geometry() {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    mesh.setIndex(indices)
    mesh.computeVertexNormals()
    return mesh
  }
  return { tile, geometry }
}
