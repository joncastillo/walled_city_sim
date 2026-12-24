import * as T from 'three'
import { random } from '../../../../engine/objects'

// A torn, creased piece of sheet or cloth hanging from its top edge at y = 0, ragged towards the foot.
export function torn(width: number, height: number, seed: number, material: T.Material) {
  const r = random(seed * 13 + 7)
  const geometry = new T.PlaneGeometry(width, height, 7, 12).translate(0, -height / 2, 0)
  const at = geometry.attributes.position, phase = r() * 6
  const ragged = Array.from({ length: 8 }, () => r() * .24)
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i)
    const down = -y / height, column = Math.round((x / width + .5) * 7)
    if (down > .99) y += ragged[column] * height
    x *= .55 + .45 * Math.sin(down * 2.6 + .45) + .1 * Math.sin(down * 17 + phase)
    const crease = Math.sin(x * 90 + down * 7 + phase) * .011 + Math.sin(down * 23 + x * 40) * .006
    // Creases break at odd places. The jitter comes from the point itself, so shared corners stay together.
    const jitter = (k: number) => (Math.sin(at.getX(i) * 913 + at.getY(i) * 577 + k * 41 + seed) * 43758.5453 % 1) * .045
    at.setXYZ(i, x + jitter(1) * width, y + (down > .01 ? jitter(2) * height * .5 : 0), crease * (.3 + down) + jitter(3) * width)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}
