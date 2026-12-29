import * as T from 'three'

// Mei Tung House end bays and recessed stair halls (docs/research/tung-tau-tsuen-road.md).
// Keep the painted grid's proportions. Reveal depths and the cast edge profile are estimates.
type Point = [number, number, number]
function rectangle(left: number, right: number, bottom: number, top: number, z: number): Point[] {
  return [[left, bottom, z], [right, bottom, z], [right, top, z], [left, top, z]]
}

/** One concrete mesh for all stair fronts. Coordinates in metres, +Z towards the road. */
export function stairScreens() {
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const paint = new T.Color()
  function quad(points: Point[], color: number, fade = 1) {
    const base = positions.length / 3
    paint.setHex(color)
    const side = points.every(p => p[0] === points[0][0])
    const horizontal = points.every(p => p[1] === points[0][1])
    points.forEach(([x, y, z], i) => {
      positions.push(x, y, z)
      uv.push((side ? z : x) / 3, (horizontal ? z : y) / 3)
      const light = i < 2 ? 1 : fade
      colors.push(paint.r * light, paint.g * light, paint.b * light)
    })
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  // Join consecutive outlines without internal faces between neighbouring blocks.
  function rim(outer: Point[], inner: Point[], color: number, fade = 1) {
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4
      quad([outer[i], outer[next], inner[next], inner[i]], color, fade)
    }
  }

  function panel(left: number, right: number, bottom: number, top: number, z: number) {
    const front = z - .055, rear = front - .115
    const mouth = rectangle(left, right, bottom, top, z)
    const frame = rectangle(left, right, bottom, top, front)
    const inside = rectangle(left, right, bottom, top, rear)
    const landing = rectangle(left, right, bottom, top, z - .64)
    rim(mouth, frame, 0xc5bda3, .72)
    rim(inside, landing, 0x676455, .28)
    quad(landing, 0x45463c, .45)

    const dx = (right - left) / 6, dy = (top - bottom) / 10
    for (let row = 0; row < 10; row++) for (let col = 0; col < 6; col++) {
      const x = left + dx * col, y = bottom + dy * row
      const outline = (inset: number, depth: number) =>
        rectangle(x + inset, x + dx - inset, y + inset, y + dy - inset, depth)
      const bevel = outline(.023, front)
      const throat = outline(.032, front - .012)
      // Darker lower courses where rain collects at the foot of the screen.
      rim(outline(0, front), bevel, row === 0 ? 0xaba991 : 0xc7c6ad)
      rim(bevel, throat, 0xbab8a1, .84)
      rim(throat, outline(.032, rear), 0x999887, .38)
    }
  }

  function bay(x0: number, x1: number, base: number, top: number, storey: number, z: number, foot: number) {
    const margin = (x1 - x0) * 34 / 128
    const left = x0 + margin, right = x1 - margin
    const wall = (a: number, b: number, low: number, high: number) =>
      quad(rectangle(a, b, low, high, z), 0xddd2b2)
    let cursor = foot
    for (let y = base; y < top - .001; y += storey) {
      const bottom = y + storey * 14 / 128, head = y + storey * 114 / 128
      if (bottom < cursor) continue
      // Replace the strip below the opening with a projecting sill falling away from the wall.
      const low = bottom - .09
      wall(x0, x1, cursor, low)
      wall(x0, left, low, bottom)
      wall(right, x1, low, bottom)
      const root = rectangle(left, right, low, bottom, z)
      const lip = rectangle(left, right, low, bottom - .016, z + .115)
      rim(root, lip, 0xb6b097)
      quad(lip, 0xaaa38b, 1.15)
      wall(x0, left, bottom, head)
      wall(right, x1, bottom, head)
      panel(left, right, bottom, head, z)
      cursor = head
    }
    wall(x0, x1, cursor, top + .9)
  }

  function build(material: T.MeshLambertMaterial) {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    mesh.setIndex(indices)
    mesh.computeVertexNormals()
    material.vertexColors = true
    return new T.Mesh(mesh, material)
  }
  return { bay, build }
}
