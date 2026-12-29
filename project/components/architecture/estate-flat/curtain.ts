import * as T from 'three'

// One panel of the eight designs on the estate curtain sheet. Dimensions in metres.
// Keep the front fold behind the tilted louvre blades and their bottom rails.
export function curtain(x0: number, x1: number, y0: number, y1: number, z: number, style: number, whole: number) {
  const width = x1 - x0, height = y1 - y0
  const fabric = style !== 3 && style !== 7
  const folds = Math.max(2, Math.round(width / .17))
  const panel = new T.PlaneGeometry(width, height, fabric ? folds * 5 : 2, 4)
  const { position, uv } = panel.attributes
  const colors = new Float32Array(position.count * 3)
  const phase = x0 * 7 + y1 * 13
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    const down = 1 - v
    let x = x0 + width * u, y = y0 + height * v, depth = z
    // Less sky reaches the cloth just under the lintel.
    let shade = [.93, 1, .94, .79, .44][Math.round(v * 4)]
    if (fabric) {
      const wave = u * folds * Math.PI * 2
      const fold = Math.cos(wave + .45 * Math.sin(phase + u * 9 + down * 2))
      depth += fold * (.018 + .01 * down)
      // Draw in at the heading and let the hem fall unevenly between gathers.
      x += (.5 - u) * Math.min(width * .08, .05) * v
      y += .009 * down * down * Math.sin(phase + u * 8) - .005 * (1 - fold)
      shade *= .82 + .18 * fold
      if (v === 0) shade *= .82
    }
    position.setXYZ(i, x, y, depth)
    colors.fill(shade, i * 3, i * 3 + 3)
    const span = Math.min(.96, width / whole)
    uv.setXY(i, (style % 4 + .02 + u * span) / 4, 1 - (Math.floor(style / 4) + .98 - v * .96) / 2)
  }
  panel.setAttribute('color', new T.BufferAttribute(colors, 3))
  panel.computeVertexNormals()
  return panel
}
