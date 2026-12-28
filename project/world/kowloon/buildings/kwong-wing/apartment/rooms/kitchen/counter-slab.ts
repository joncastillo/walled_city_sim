import * as T from 'three'

// Local plan in metres. Extrude toward the ceiling, with depth along -Y
// before rotation. Keep the full opening clear at the widest part of the bevel.
export function counterSlab(width: number, sink: number, finish: T.Material) {
  const radius = .004
  const clearance = .0005
  const back = radius + clearance
  const outline = new T.Shape()
  outline.moveTo(radius, -back)
  outline.lineTo(.32 - radius, -back)
  outline.lineTo(.32 - radius, -.07 - radius)
  outline.lineTo(.38 + radius, -.07 - radius)
  outline.lineTo(.38 + radius, -back)
  outline.lineTo(width - radius, -back)
  outline.lineTo(width - radius, -.5 + radius)
  outline.lineTo(radius, -.5 + radius)
  outline.closePath()

  const opening = new T.Path()
  const half = .154 + radius
  opening.moveTo(sink - half, -.25 + half)
  opening.lineTo(sink - half, -.25 - half)
  opening.lineTo(sink + half, -.25 - half)
  opening.lineTo(sink + half, -.25 + half)
  opening.closePath()
  outline.holes.push(opening)

  // Leave a hairline at the piers and under the steel deck and hob.
  const geometry = new T.ExtrudeGeometry(outline, {
    depth: .08 - 2 * (radius + clearance),
    bevelSize: radius,
    bevelThickness: radius,
    bevelSegments: 6,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, radius + clearance, 0)
  const slab = new T.Mesh(geometry, finish)
  slab.name = '1B tiled countertop'
  return slab
}
