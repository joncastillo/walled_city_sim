import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Match wheel() in model.py. The parked car can carry a fixed contact patch.
const axles = [-1.26, 1.47]
const track = .715
const height = .318
export const shadowHeight = .004
export const shadowSize = [5.95, 2.95] as const

// Radius and distance along the axle, in metres. The outer bead meets
// the steel lip at .202. The three channels run around the whole tyre.
const section = [
  [.199, -.07], [.232, -.09], [.266, -.093], [.293, -.087], [.31, -.076],
  [.318, -.061], [.318, -.045], [.31, -.042], [.31, -.036], [.318, -.033],
  [.318, -.006], [.31, -.003], [.31, .003], [.318, .006],
  [.318, .033], [.31, .036], [.31, .042], [.318, .045], [.318, .061],
  [.31, .076], [.293, .087], [.277, .092], [.267, .094], [.265, .096],
  [.262, .096], [.26, .094], [.235, .092], [.228, .09], [.226, .092],
  [.223, .091], [.217, .086], [.207, .075], [.202, .068],
]

export function parkedTyres(low: boolean) {
  // Omit the small raised rings and two shoulder channels on phones.
  const profile = low ? [
    [.199, -.07], [.26, -.093], [.293, -.087], [.31, -.076], [.318, -.061],
    [.318, -.006], [.31, -.003], [.31, .003], [.318, .006], [.318, .061],
    [.31, .076], [.293, .087], [.26, .094], [.226, .092], [.202, .068],
  ] : section
  const rings = profile.map(([r, z]) => new T.Vector2(r, z))
  const rimSegments = low ? 16 : 30
  const wheels: T.BufferGeometry[] = []
  for (const x of axles) for (const side of [-1, 1]) {
    const tyre = new T.LatheGeometry(rings, rimSegments * 2, Math.PI / 2)
    tyre.rotateX(Math.PI / 2)
    const p = tyre.attributes.position
    const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    for (let i = 0; i < p.count; i++) {
      const row = i % rings.length
      const [radius, offset] = profile[row]
      // Every second bead vertex lies halfway along a straight edge of the rim.
      if (row === rings.length - 1 && Math.floor(i / rings.length) % 2) {
        const scale = Math.cos(Math.PI / rimSegments)
        p.setX(i, p.getX(i) * scale)
        p.setY(i, p.getY(i) * scale)
      }
      const y = height + p.getY(i)
      const load = 1 - T.MathUtils.smoothstep(y, 0, .085)
      // Spread the lower sidewall slightly. Keep the grooves open at the foot.
      const bulge = .005 * load * T.MathUtils.smoothstep(Math.abs(offset), .06, .09)
      const compression = (shadowHeight + .0006) * T.MathUtils.smoothstep(radius, .28, height)
      p.setY(i, Math.max(y, height - radius + compression))
      p.setZ(i, offset + Math.sign(offset) * bulge)
      // Use distance across the crown for the transverse cuts in the tread.
      const across = radius < .31 ? Math.sign(offset) * (.076 + (.31 - radius) * .2) : offset
      tyre.attributes.uv.setY(i, .5 + across / .2)

      // Pale road dust on the shoulder, darker recesses and a rubbed running surface.
      const angle = Math.atan2(p.getX(i), height - y)
      const dust = .5 + .3 * Math.sin(7 * angle + x) + .2 * Math.cos(17 * angle + side)
      const shoulder = T.MathUtils.smoothstep(radius, .21, .29) * (1 - T.MathUtils.smoothstep(radius, .29, .318))
      const groove = Math.abs(offset) < .06 && radius < height
      const shade = (groove ? .38 : 1) * (1 - .46 * load)
      const film = dust * shoulder
      colors.setXYZ(i, shade * (1 + film), shade * (1 + .82 * film), shade * (1 + .57 * film))
    }
    tyre.normalizeNormals()
    tyre.setAttribute('color', colors)
    if (side < 0) tyre.rotateY(Math.PI)
    tyre.translate(x, 0, side * track)
    wheels.push(tyre)
  }
  return mergeGeometries(wheels)
}

// Paint in car coordinates on the existing shadow plane, including the four tyre footprints.
export function parkedShade(c: CanvasRenderingContext2D) {
  const [length, width] = shadowSize
  c.translate(c.canvas.width / 2, c.canvas.height / 2)
  c.scale(c.canvas.width / length, c.canvas.height / width)
  function patch(x: number, z: number, rx: number, rz: number, core: number) {
    c.save()
    c.translate(x, z)
    c.scale(rx, rz)
    const fade = c.createRadialGradient(0, 0, core, 0, 0, 1)
    fade.addColorStop(0, '#130f0be8')
    fade.addColorStop(1, '#130f0b00')
    c.fillStyle = fade
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  patch(0, 0, length / 2, width / 2, .28)
  for (const x of axles) for (const side of [-1, 1]) {
    patch(x, side * track, .38, .22, .1)
    patch(x, side * track, .13, .098, .58)
  }
}
