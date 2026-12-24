import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { asCloth } from '../../../materials/grain'
import { random } from '../../../engine/objects'

// The furled cover: eight pleats wound loosely round the shaft, swelling below the rib tips and drawn in to the
// ferrule. It runs down from y 0, the rib tips, over the given length.
const profile = [[0, .023], [.08, .034], [.24, .045], [.42, .04], [.64, .028], [.84, .017], [1, .0075]]
export function girth(where: number) {
  const t = T.MathUtils.clamp(where, 0, 1), i = Math.max(1, profile.findIndex(([at]) => at >= t))
  const [a, r] = profile[i - 1], [b, s] = profile[i]
  return T.MathUtils.lerp(r, s, (t - a) / (b - a))
}

const made = new Map<string, T.MeshStandardMaterial>()
// Cloth that has been wet and dried many times: faded along the folds and freckled.
function cover(colour: string) {
  let material = made.get(colour)
  if (material) return material
  const map = canvasMap(256, 256, c => {
    const r = random(83)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 3 ? '#d8d0bc12' : '#00000022'
      c.beginPath()
      c.ellipse(r() * 256, r() * 256, 3 + r() * 12, 8 + r() * 40, 0, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 2 ? '#c8b89a30' : '#00000040'
      c.fillRect(r() * 256, r() * 256, 1, 1 + r() * 3)
    }
  })
  material = asCloth(new T.MeshStandardMaterial({ map, roughness: .56, vertexColors: true, side: T.DoubleSide }))
  made.set(colour, material)
  return material
}

export function canopy(colour: string, length: number, variant: number) {
  const around = 80, down = 36, size = .92 + (variant * 7 % 5) * .045
  const geometry = new T.CylinderGeometry(1, 1, length, around, down, true)
  const at = geometry.attributes.position, shades = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) {
    const t = .5 - at.getY(i) / length, angle = Math.atan2(at.getZ(i), at.getX(i))
    // Each pleat stands out to a sharp fold and falls back into a deep, shaded valley.
    const phase = ((angle + t * (1.2 + variant % 3 * .25)) * 8 / (Math.PI * 2) % 1 + 1) % 1
    const fold = phase < .7 ? Math.sin(phase / .7 * Math.PI / 2) : .5 + .5 * Math.cos((phase - .7) / .3 * Math.PI)
    const loose = 1 + .11 * Math.sin(t * 19 + variant * 2 + angle * 3) * (1 - t)
    const radius = girth(t) * size * (.66 + .48 * fold) * loose
    // Between rib tips the edge dips.
    const edge = t < 1e-3 ? -.026 * (1 - Math.abs(Math.cos(angle * 4))) : 0
    at.setXYZ(i, Math.cos(angle) * radius, -t * length + edge, Math.sin(angle) * radius)
    shades.fill(.75 + .85 * fold, i * 3, i * 3 + 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(shades, 3))
  geometry.computeVertexNormals()
  return { mesh: new T.Mesh(geometry, cover(colour)), size }
}
