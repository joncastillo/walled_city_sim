import * as T from 'three'
import { tier } from '../../../../engine/quality'

// A flattened grip with a flared foot at either end. Each ring follows the bend
// so the flange and the bar share an edge instead of crossing at the roof.
export function grip() {
  const sides = tier === 'low' ? 8 : 16
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const ring = (x: number, y: number, angle: number, radius = .0085) => {
    const start = positions.length / 3
    for (let i = 0; i <= sides; i++) {
      const a = i * 2 * Math.PI / sides
      const offset = radius * Math.cos(a)
      positions.push(x - offset * Math.cos(angle), y + offset * Math.sin(angle), radius * 1.16 * Math.sin(a))
      uv.push(.5 + (x + .04 + Math.cos(angle) * (y - .044)) / .21, i / sides)
      if (start && i) {
        const b = start + i, a = b - sides - 1
        indices.push(a - 1, a, b, a - 1, b, b - 1)
      }
    }
  }
  const foot = [[.0001, .0125], [.0016, .0124], [.0026, .0116], [.0036, .0098], [.0055, .0088], [.009, .0085]]
  for (const [y, r] of foot) ring(-.10, y, 0, r)
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 8; i++) {
      const a = (i + (side > 0 ? 8 : 0)) * Math.PI / 16
      ring(-.04 + side * .036 - .024 * Math.cos(a), .020 + .024 * Math.sin(a), a)
    }
    if (side < 0) ring(-.04, .044, Math.PI / 2)
  }
  for (const [y, r] of foot.reverse()) ring(.020, y, Math.PI, r)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// Dimensions in the filler frame, measured up from the sloping sheet.
export function closure(trim: T.Material, steel: T.Material) {
  const neck = new T.Group()
  const turned = (material: T.Material, section: number[][]) => {
    const points = section.map(([r, y]) => new T.Vector2(r, y))
    neck.add(new T.Mesh(new T.LatheGeometry(points, tier === 'low' ? 20 : 40), material))
  }
  turned(trim, [
    [.034, .0002], [.034, .002], [.033, .003], [.03, .004], [.029, .007],
    [.028, .036], [.029, .039], [.032, .041],
  ])
  turned(steel, [[.032, .041], [.034, .042], [.035, .044], [.035, .046], [.034, .048], [.031, .049]])
  turned(trim, [
    [.031, .049], [.036, .05], [.0375, .052], [.0375, .056], [.036, .058], [.034, .059],
    [.029, .059], [.026, .057], [.022, .057], [.020, .058], [.018, .063], [.015, .064], [0, .064],
  ])

  // Folded cam lever with a broad thumb pad, rounded over at the free end.
  const outline = new T.Shape()
  outline.moveTo(-42, 44)
  outline.lineTo(-39, 44)
  outline.lineTo(-39, 60)
  outline.lineTo(-24, 66)
  outline.lineTo(16, 66)
  outline.lineTo(36, 62)
  outline.lineTo(53, 53)
  outline.quadraticCurveTo(60, 51, 56, 58)
  outline.lineTo(38, 69)
  outline.lineTo(16, 73)
  outline.lineTo(-25, 73)
  outline.lineTo(-45, 64)
  outline.lineTo(-45, 45)
  outline.closePath()
  const lever = new T.ExtrudeGeometry(outline, {
    depth: 16, bevelThickness: 1, bevelSize: 1, bevelSegments: 3, curveSegments: 5,
  })
  lever.translate(0, 0, -8).scale(.001, .001, .001)
  const p = lever.attributes.position, uv = lever.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 9 + .45, (p.getY(i) + p.getZ(i)) * 26)
  neck.add(new T.Mesh(lever, steel))
  for (const side of [-1, 1]) {
    const pin = new T.Mesh(new T.CylinderGeometry(.002, .002, .0169, 16, 1, true), steel)
    pin.rotation.x = Math.PI / 2
    pin.position.set(-.0415, .052, side * .01755)
    const head = new T.Mesh(new T.CylinderGeometry(.004, .005, .002, 16, 1, true), steel)
    head.rotation.x = side * Math.PI / 2
    head.position.set(-.0415, .052, side * .027)
    const end = new T.Mesh(new T.CircleGeometry(.004, 16), steel)
    end.rotation.y = side < 0 ? Math.PI : 0
    end.position.set(-.0415, .052, side * .028)
    neck.add(pin, head, end)
  }
  return neck
}
