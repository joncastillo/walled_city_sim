import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The round pressed fan cover of the fan cage (P42): one swaged sheet with open hooded air louvres. It faces +z, its
// middle at the origin; the flange is at z = 0 and nothing stands further out than `fanCoverDepth`.
export const fanCoverDepth = .112

const LOUVRES = 20, INNER = .59, OUTER = .875

const pitch = Math.PI * 2 / LOUVRES
const phase = .08
const sweep = .16

// Turn the cut gently across the annulus, easing back into the concentric ribs.
function turn(scale: number) {
  const t = T.MathUtils.smoothstep(scale, INNER, OUTER)
  return sweep * (t - .5)
}

// Build the whole sheet in sectors. Two strips meet along a swept cut except where
// the press draws one side forward and rolls it back a little at the free edge.
function pressedSheet(radius: number) {
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const randomLift = random(4205)
  // Radius as a fraction of the cover, depth in metres, draw of the press.
  const profile = [
    [0, .102, 0], [.11, .098, 0], [.14, .075, 0], [.26, .072, 0], [.3, .082, 0],
    [.34, .07, 0], [.51, .054, 0], [.555, .064, 0],
  ]
  // Sample the radiused ends more closely where the free edges meet.
  for (let i = 0; i <= 20; i++) {
    const t = (1 - Math.cos(Math.PI * i / 20)) / 2
    const end = Math.max(0, 1 - Math.min(t, 1 - t) / .19)
    profile.push([INNER + (OUTER - INNER) * t, .05 - .019 * t, Math.sqrt(1 - end * end)])
  }
  profile.push([.89, .029, 0], [.91, .008, 0], [.93, .012, 0], [.965, .019, 0], [1, .012, 0], [1, -.004, 0])

  // Offset, lift, occlusion and sideways draw. Roll the crown back under
  // itself and press the opposite edge down into the shade of the hood.
  const hood = [
    [-pitch / 2, 0, 1, 0], [-.126, 0, .91, 0], [-.102, .06, .85, 0], [-.078, .32, .95, 0],
    [-.048, .78, 1, 0], [-.022, .96, 1, 0], [-.006, 1, 1, 0], [.003, .99, 1, 0],
    [.009, .95, .95, 0], [.012, .88, .74, 0], [.013, .73, .42, -.003], [.014, .67, .24, -.012],
  ]
  const land = [
    [.014, -.26, .18, .045], [.022, -.13, .44, .044], [.035, -.035, .68, .043],
    [.055, 0, .82, .038], [.102, 0, .98, .02], [pitch / 2, 0, 1, 0],
  ]

  for (let k = 0; k < LOUVRES; k++) {
    const axis = phase + k * pitch
    const lift = .042 + randomLift() * .006
    for (const strip of [hood, land]) {
      const stride = strip.length
      for (const [scale, depth, draw] of profile) {
        // Ease the height into the flat sheet before the end of the cut.
        const height = lift * draw ** 3
        const far = radius * scale
        for (const [offset, rise, light, shift] of strip) {
          const angle = axis + turn(scale) + offset + shift * draw
          const x = far * Math.cos(angle), y = far * Math.sin(angle)
          const n = positions.length / 3
          positions.push(x, y, depth + height * rise)
          uv.push(.5 + x / (2 * radius), .5 + y / (2 * radius))
          const value = 1 + (light - 1) * draw
          colors.push(value, value, value)
          if (scale === 0 || offset === strip[0][0]) continue
          indices.push(n - stride - 1, n - 1, n)
          if (scale !== profile[1][0]) indices.push(n - stride - 1, n, n - stride)
        }
      }
    }
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  sheet.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  sheet.setIndex(indices)
  const joined = mergeVertices(sheet)
  joined.computeVertexNormals()
  return joined
}

export function fanCover(R: number, rusty: T.Material) {
  const o = new T.Group()
  const face = canvasMap(1024, 1024, c => {
    const q = random(4202)
    c.scale(2, 2)
    c.fillStyle = '#cdbab0'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 220; i++) { const x = q() * 512, y = q() * 512, s = 8 + q() * q() * 90, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, ['rgba(128,92,78,.26)', 'rgba(240,228,220,.36)', 'rgba(96,104,100,.2)'][i % 3]); g.addColorStop(1, 'rgba(190,170,160,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2) }
    // Dirt settles in the pressed grooves. Leave highlights to the sheet normals.
    for (const groove of [.14, .26, .51, .91]) {
      const radius = groove * 256
      const stain = c.createRadialGradient(256, 256, radius - 5, 256, 256, radius + 5)
      stain.addColorStop(0, 'rgba(66,42,32,0)')
      stain.addColorStop(.5, 'rgba(66,42,32,.3)')
      stain.addColorStop(1, 'rgba(66,42,32,0)')
      c.fillStyle = stain
      c.fillRect(0, 0, 512, 512)
    }
    const drip = (x: number, y: number, length: number, width: number) => {
      const stain = c.createLinearGradient(0, y, 0, y + length)
      stain.addColorStop(0, 'rgba(90,46,24,.62)')
      stain.addColorStop(1, 'rgba(132,76,40,0)')
      c.fillStyle = stain
      c.beginPath()
      c.moveTo(x + width, y)
      c.quadraticCurveTo(x, y - 2 * width, x - width, y)
      c.quadraticCurveTo(x + width * .3, y + length * .4, x - width, y + length)
      c.quadraticCurveTo(x + width * 1.3, y + length * .6, x + width, y)
      c.fill()
    }
    // The lower end of a slit collects runoff. Canvas y increases downwards.
    for (let k = 0; k < LOUVRES; k++) {
      const axis = k * pitch + phase + .014
      const end = Math.sin(axis) > 0 ? INNER : OUTER
      const a = axis + turn(end), far = 256 * end
      const x = 256 + Math.cos(a) * far, y = 256 - Math.sin(a) * far
      for (let i = 0; i < 3; i++) drip(x + (q() - .5) * 6, y, 8 + q() * q() * 52, .5 + q() * 1.6)
    }
    // Each hood: dirt packed round its pressed root, paint rubbed pale along its crown, and grime blown out of the
    // mouth, heavier on some than others. These keep the hood's body legible from the road, not just its dark slot.
    for (let k = 0; k < LOUVRES; k++) {
      c.save(); c.translate(256, 256); c.rotate(-(k * pitch + phase)); c.translate(256 * .732, 0)
      c.rotate(-Math.atan(.732 * sweep / (OUTER - INNER)))
      const soft = (y: number, long: number, wide: number, rgb: string, alpha: number) => {
        c.save(); c.translate(0, y); c.scale(long / wide, 1)
        const g = c.createRadialGradient(0, 0, wide * .2, 0, 0, wide); g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`)
        c.fillStyle = g; c.fillRect(-wide, -wide, wide * 2, wide * 2); c.restore()
      }
      soft(26, 46, 12, '82,58,44', .4 + q() * .2)
      soft(6, 34, 13, '255,246,236', .35 + q() * .3)
      soft(-18, 42, 11, '48,32,24', .3 + q() * .4)
      c.restore()
    }
    // Paint lifted to rust in torn patches with a tan stain round each, mostly at the flange and low down.
    const torn = (x: number, y: number, size: number, tone: string) => {
      c.fillStyle = tone; c.beginPath()
      for (let k = 0; k < 13; k++) { const t = k / 13 * Math.PI * 2, d = size * (.3 + q() * .9); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * d, y + Math.sin(t) * d * .7) }
      c.fill()
    }
    for (let i = 0; i < 46; i++) {
      const a = q() * Math.PI * 2, far = i % 3 ? 228 + q() * 28 : q() * 230, x = 256 + Math.cos(a) * far, y = 256 + Math.abs(Math.sin(a)) * far * (i % 2 ? 1 : -.6)
      const size = 1.5 + q() * q() * 11
      torn(x, y, size * 1.8, 'rgba(150,96,56,.22)'); torn(x, y, size, 'rgba(112,58,28,.78)'); torn(x + size * .2, y, size * .5, 'rgba(62,34,22,.8)')
      for (let k = 0; k < 6; k++) torn(x + (q() - .5) * size * 5, y + q() * size * 3, .5 + q() * 1.6, 'rgba(120,66,32,.7)')
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(96,70,56,.22)' : 'rgba(255,244,236,.2)'; c.beginPath(); c.arc(q() * 512, q() * 512, .4 + q() * q() * 1.4, 0, 7); c.fill() }
    // Old scratches from handling, and two long runs of rust from the top of the flange where the tie chafes.
    for (let i = 0; i < 70; i++) { const x = q() * 512, y = q() * 512; c.strokeStyle = i % 2 ? 'rgba(255,246,238,.35)' : 'rgba(86,62,48,.35)'; c.lineWidth = .6 + q(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + q() * 20 - 10, y + q() * 12, x + q() * 44 - 22, y + q() * 22 - 11); c.stroke() }
    drip(240, 7, 114, 2.6)
    drip(244, 8, 62, 1.2)
  })
  // Pack the relief and roughness together. Pitted oxide sits below
  // the smoother enamel. Broad changes of paint colour carry no height.
  const { width, height } = face.image
  const finish = canvasMap(width, height, c => {
    const grain = random(4206)
    c.drawImage(face.image, 0, 0)
    const pixels = c.getImageData(0, 0, width, height)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      const oxide = T.MathUtils.smoothstep(data[i] - data[i + 2], 32, 70)
      const grit = grain() - .5
      data[i] = 150 - oxide * 88 + grit * (12 + oxide * 65)
      data[i + 1] = 128 + oxide * 100 + grit * 20 + (185 - data[i + 1]) * .35
      data[i + 2] = 0
    }
    c.putImageData(pixels, 0, 0)
  })
  finish.colorSpace = T.NoColorSpace
  const skin = new T.MeshStandardMaterial({
    map: face, bumpMap: finish, bumpScale: .18, vertexColors: true, side: T.DoubleSide,
    roughnessMap: finish, roughness: 1,
    emissive: '#ffffff', emissiveMap: face, emissiveIntensity: .08, metalness: .16,
  })
  o.add(new T.Mesh(pressedSheet(R), skin))

  // Hub: a washer and a domed nut.
  rod(o, [0, 0, .1023], [0, 0, .105], .032, rusty, 20)
  const nut = new T.Mesh(new T.SphereGeometry(.018, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), rusty)
  nut.scale.z = .35; nut.position.z = .1055; o.add(nut)
  // Screw heads round the flange, each slotted.
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + .2, x = Math.cos(a) * R * .965, y = Math.sin(a) * R * .965
    rod(o, [x, y, .0193], [x, y, .027], .01, rusty, 10)
    box(o, [x, y, .0285], [.015, .003, .001], '#1c1412').rotation.z = a * 2.3
  }
  return o
}
