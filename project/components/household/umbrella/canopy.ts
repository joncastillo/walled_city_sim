import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { asCloth } from '../../../materials/grain'
import { random } from '../../../../engine/objects'

// The furled cover: eight pleats wound loosely round the shaft, swelling below the rib tips and drawn in to the
// ferrule. It runs down from y 0, the rib tips, over the given length.
const profile = [[0, .023], [.08, .034], [.24, .045], [.42, .04], [.64, .028], [.84, .017], [1, .0075]]
export function girth(where: number) {
  const t = T.MathUtils.clamp(where, 0, 1), i = Math.max(1, profile.findIndex(([at]) => at >= t))
  const [a, r] = profile[i - 1], [b, s] = profile[i]
  return T.MathUtils.lerp(r, s, (t - a) / (b - a))
}

// Eight pleats, as many as there are ribs. The fold that stands out furthest is this far through each.
const crest = 8 / 12
// The strap holds the cover shut this far down it.
export const strapAt = .3
export const capHeight = .0121
const swell = (t: number, angle: number, variant: number) => 1 + .11 * Math.sin(t * 19 + variant * 2 + angle * 3) * (1 - t)
const sizeOf = (variant: number) => .92 + (variant * 7 % 5) * .045

// Where each rib ends: on the crest of a pleat, at the top edge of the cloth.
export function ribTips(variant: number) {
  return Array.from({ length: 8 }, (_, i) => {
    const angle = (i + crest) * Math.PI / 4
    return { angle, radius: girth(0) * sizeOf(variant) * 1.14 * swell(0, angle, variant) }
  })
}

const made = new Map<string, T.MeshStandardMaterial>()
// Cloth that has been wet and dried many times. The picture runs down the pleats: across it are the eight panels,
// down it the way from the rib tips to the ferrule.
function cover(colour: string) {
  let material = made.get(colour)
  if (material) return material
  const map = canvasMap(256, 512, c => {
    const r = random(83)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 3 ? '#d8d0bc0e' : '#00000022'
      c.beginPath()
      c.ellipse(r() * 256, r() * 512, 2 + r() * 8, 10 + r() * 60, 0, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 8; i++) {
      const x = i * 32
      // Sun and rubbing take the dye from the crest; dirt lies in the valley, beside the stitched seam.
      const fold = x + (1 - crest) * 32
      for (const [wide, ink] of [[9, '#c4b69a10'], [4, '#c4b69a18'], [1.5, '#d8ccb030']] as const) {
        c.fillStyle = ink
        c.fillRect(fold - wide / 2, 0, wide, 512)
      }
      c.fillStyle = '#00000050'
      c.fillRect(x, 0, 2, 512)
      c.fillStyle = '#b8ac9438'
      for (let y = 2; y < 512; y += 7) c.fillRect(x + 3, y, 1, 4)
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? '#c8b89a28' : '#00000040'
      c.fillRect(r() * 256, r() * 512, 1, 1 + r() * 3)
    }
    // Rust from the rib ends along the top edge, which is also hemmed.
    c.fillStyle = '#00000038'
    c.fillRect(0, 6, 256, 2)
    for (let i = 0; i < 8; i++) {
      c.fillStyle = '#7a3c1650'
      c.beginPath()
      c.ellipse(i * 32 + (1 - crest) * 32, 8, 3, 9 + r() * 14, 0, 0, 7)
      c.fill()
    }
    // Rain runs to the ferrule end and dries there, leaving a pale edge above a darker foot.
    for (let x = 0; x < 256; x += 2) {
      const tide = 418 + 14 * Math.sin(x * .09) + 7 * Math.sin(x * .31)
      c.fillStyle = '#c8b89a40'
      c.fillRect(x, tide, 2, 3)
      c.fillStyle = '#140e0838'
      c.fillRect(x, tide + 3, 2, 512 - tide)
    }
  })
  material = asCloth(new T.MeshStandardMaterial({ map, roughness: .56, vertexColors: true, side: T.DoubleSide }))
  made.set(colour, material)
  return material
}

export function canopy(colour: string, length: number, variant: number) {
  const around = 96, down = 40, size = sizeOf(variant), twist = 1.2 + variant % 3 * .25
  const geometry = new T.CylinderGeometry(1, 1, length, around, down + 3, true)
  const at = geometry.attributes.position, uv = geometry.attributes.uv, shades = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) {
    const row = Math.floor(i / (around + 1)) - 3
    const t = Math.max(0, row / down), u = (i % (around + 1)) / around
    // Turn the rings with the cloth. A column of vertices follows one crease all the way down.
    const panel = (1 - u) * 8
    const phase = panel % 1
    const drift = .075 * Math.sin(t * 12 + panel * Math.PI / 2 + variant) * Math.sin(t * Math.PI)
    const angle = Math.PI / 2 - u * 2 * Math.PI - t * twist + drift
    // Each pleat stands out to a sharp fold and falls back into a deep, shaded valley.
    const fold = phase < crest ? Math.sin(phase / crest * Math.PI / 2) : .5 + .5 * Math.cos((phase - crest) / (1 - crest) * Math.PI)
    // Under the strap the pleats are pressed down on one another.
    const pressed = Math.exp(-(((t - strapAt) / .055) ** 2))
    const loose = (.66 + .48 * fold) * swell(t, angle, variant)
    const gather = T.MathUtils.smoothstep(t, .89, 1)
    const radius = girth(t) * size * T.MathUtils.lerp(loose, .84 + .1 * fold, pressed) * (1 - gather)
      + .0075 * size * gather
    // The scalloped hem dips between rib ends. Ease it out over the first few rings.
    const edge = -.009 * Math.sin((phase - crest) * Math.PI) ** 2 * Math.max(0, 1 - t / .09)
    // Roll the hem back into the bundle, then gather the inner folds just clear of the shaft.
    const inset = row === -1 ? .001 : row === -2 ? .004 : 0
    const r = row === -3 ? .0056 : radius - inset
    const y = row === -3 ? -.018 : edge - inset - t * (length - capHeight)
    at.setXYZ(i, Math.cos(angle) * r, y, Math.sin(angle) * r)
    uv.setY(i, 1 - Math.abs(row) / down)
    const rub = .5 + .5 * Math.sin(23 * t + panel * Math.PI + variant)
    const shade = .48 + fold * (1.12 + .26 * rub) - .22 * pressed
    shades.fill(shade * (row < 0 ? .49 : 1), i * 3, i * 3 + 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(shades, 3))
  geometry.computeVertexNormals()
  return { mesh: new T.Mesh(geometry, cover(colour)), size }
}
