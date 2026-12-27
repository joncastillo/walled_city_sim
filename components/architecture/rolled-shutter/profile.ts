import * as T from 'three'

// A section in the plane across the shutter: [x, y].
export type Point = [number, number]

// The line moved `by` to the outside of a section drawn from back to front over the top.
export function offset(line: Point[], by: number): Point[] {
  const out = line.slice(1).map((b, i) => {
    const a = line[i], length = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[1] - a[1]) / length, (a[0] - b[0]) / length]
  })
  return line.map(([u, v], i): Point => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i)]
    const k = by / (1 + a[0] * b[0] + a[1] * b[1])
    return [u + (a[0] + b[0]) * k, v + (a[1] + b[1]) * k]
  })
}

// The closed outline of sheet of the given thickness lying just inside `line`.
export const sheetBand = (line: Point[], thick: number): Point[] => [...line, ...offset(line, -thick).reverse()]

// A section run along z from `from` to `to`; a bevel rounds its edges without growing it lengthwise.
export function extrude(outline: Point[], from: number, to: number, bevel = 0) {
  const shape = new T.Shape(outline.map(([u, v]) => new T.Vector2(u, v)))
  return new T.ExtrudeGeometry(shape, {
    depth: to - from - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel,
    bevelOffset: -bevel, bevelSegments: 2,
  }).translate(0, 0, from + bevel)
}

// Lay a sheet of paint once over a part, by each point's place in the scene.
export function unwrap(mesh: T.Mesh, at: (point: T.Vector3) => Point) {
  mesh.updateMatrix()
  const { position, uv } = mesh.geometry.attributes, point = new T.Vector3()
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...at(point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrix)))
}
