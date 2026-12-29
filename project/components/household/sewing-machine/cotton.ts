import * as T from 'three'
import type { Parts } from '../../props/parts'

// Follow the bed, drop to the rule and turn around the lip before the loose folds open.
export function work() {
  const path: [number, number][] = []
  for (let i = 0; i <= 28; i++) {
    const z = -.18 + i * .01
    path.push([z, .7918])
  }
  path.push([.11, .79], [.14, .768], [.16, .764], [.21, .763])
  for (let i = 1; i <= 6; i++) {
    const angle = i * Math.PI / 12
    path.push([.21 + .016 * Math.sin(angle), .747 + .016 * Math.cos(angle)])
  }
  for (let i = 1; i <= 14; i++) path.push([.226, .747 - i * .01])

  const columns = 32
  const shape = new T.PlaneGeometry(1, 1, columns, path.length - 1)
  const { position, uv } = shape.attributes
  let length = 0
  path.forEach(([z, y], row) => {
    if (row) length += Math.hypot(z - path[row - 1][0], y - path[row - 1][1])
    const drop = Math.max(0, (.747 - y) / .14)
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, index = row * (columns + 1) + i
      const wave = Math.sin(23 * u + drop) + .4 * Math.sin(39 * u - drop)
      const x = -.35 + .3 * u + .006 * Math.sin(22 * length) + drop * .009 * (2 * u - 1)
      const ripple = T.MathUtils.smoothstep(-z, .03, .17) * (.005 + .003 * wave)
      position.setXYZ(index, x, y + ripple + .004 * wave * drop, z + (.021 + .014 * wave) * drop)
      uv.setXY(index, u * .3 / .24, -length / .24)
    }
  })
  shape.computeVertexNormals()
  return shape
}

// Section through a folded bundle. The returning edge tucks into the front crease.
// Carry the print around the bends at the same scale as the work under the needle.
function bundle(width: number, height: number, phase: number) {
  const section = [
    [1, -.099], [1, .095], [.97, .103], [.86, .108], [.7, .108], [.58, .104],
    [.53, .092], [.46, .105], [.35, .11], [.19, .11], [.06, .106], [0, .099],
    [0, -.099], [.08, -.107], [.28, -.11], [.72, -.11], [.92, -.107],
  ]
  const points: number[] = [], uv: number[] = [], faces: number[] = []
  const count = section.length, spans = 14
  for (let i = 0; i <= spans; i++) {
    const u = i / spans, x = width * (u - .5)
    const shift = .004 * Math.sin(8 * u + phase) + .002 * Math.sin(19 * u - phase)
    const pinch = i === 0 || i === spans ? .11 : 0
    let distance = 0
    for (let j = 0; j <= count; j++) {
      const [v, z] = section[j % count]
      if (j) distance += Math.hypot((v - section[j - 1][0]) * height, z - section[j - 1][1])
      const tuck = .002 * Math.sin(13 * u + phase) * v
      points.push(x, height * (v + pinch * (1 - 2 * v)), z + shift + tuck)
      uv.push(x / .24 + phase, distance / .24)
      if (i < spans && j < count) {
        const a = i * (count + 1) + j, b = a + count + 1
        faces.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }
  for (const end of [0, spans]) {
    const base = end * (count + 1)
    const outline = section.map((_, i) => new T.Vector2(points[3 * (base + i) + 1], points[3 * (base + i) + 2]))
    const start = points.length / 3
    for (const { x: y, y: z } of outline) {
      points.push(points[3 * base], y, z)
      uv.push(z / .24, y / .24)
    }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline, [])) {
      faces.push(start + a, start + (end ? b : c), start + (end ? c : b))
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return shape
}

export function stock(p: Parts, wood: T.Material, cottons: T.Material[], seed: number, random: () => number) {
  // Stop short of the flywheel and hang from the clear part of the apron beside the drawers.
  p.box(wood, [.516, .022, .3], [-.056, .36, -.06], .004)
  for (const x of [-.299, .119]) for (const z of [-.19, .078]) {
    p.bar(wood, [x, .3715, z], [x, .7055, z], .007)
  }
  for (const [x, n] of [[-.18, 4], [.058, 3]] as const) {
    let y = .3715
    for (let i = 0; i < n; i++) {
      const width = .22 - i * .012 - random() * .012, height = .022 + random() * .014
      const fabric = cottons[(i + n + seed) % cottons.length]
      p.add(fabric, bundle(width, height, seed + i * 2 + n), [x + (random() - .5) * .016, y, -.06 + (random() - .5) * .008])
      y += height + .0005
    }
  }
}
