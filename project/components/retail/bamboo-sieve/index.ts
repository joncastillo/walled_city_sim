import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// A shallow woven bamboo sieve: flat splints plaited over and under, a bent bamboo wall, a lip hoop and the
// rattan that lashes them. Metres. Origin at the middle of the underside; nothing reaches below y 0.
// The form is a general household one, inferred: no photo of this shop's sieve is on record.

// Top of the weave. Goods laid on the sieve rest here.
export const SIEVE_FLOOR = .0051

const PITCH = .0115
// Spacing of the crossings that support small loose pieces.
export { PITCH as SIEVE_PITCH }
const WIDE = .0093, THICK = .001, LIFT = .0017, MID = .0028

let finish: T.MeshStandardMaterial | undefined
// Long fibres, the dark flecks of split cane and hand grime, pale enough for each splint to tint.
function bamboo() {
  if (finish) return finish
  const r = random(3119)
  const map = canvasMap(256, 64, c => {
    c.fillStyle = '#d9c597'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 3 ? '#80603038' : '#fff3cc50'
      c.fillRect(r() * 256, r() * 64, 20 + r() * 90, .6 + r())
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(66,42,18,${.2 + r() * .5})`
      c.fillRect(r() * 256, r() * 64, 1 + r() * 4, .8 + r())
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = r() * 64, size = 6 + r() * 26
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, '#4a2e1250'); blot.addColorStop(1, '#4a2e1200')
      c.fillStyle = blot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  return finish = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .4, roughness: .62, vertexColors: true })
}

function tinted(geometry: T.BufferGeometry, color: T.Color, shade?: (x: number, z: number) => number) {
  const p = geometry.attributes.position, colors = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const s = shade ? shade(p.getX(i), p.getZ(i)) : 1
    colors.set([color.r * s, color.g * s, color.b * s], i * 3)
  }
  return geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
}

// `shade` dims the weave under and beside whatever lies on it: 1 is clear, less is darker.
export function bambooSieve(radius: number, seed: number, shade: (x: number, z: number) => number = () => 1) {
  const r = random(seed), parts: T.BufferGeometry[] = [], low = tier === 'low'
  const tones = ['#ffffff', '#e8d4ac', '#cdb27e', '#f4e8c4', '#b59766'].map(c => new T.Color(c))
  const tone = () => tones[Math.floor(r() * tones.length)]
  const reach = radius - .003, count = Math.floor((reach - WIDE / 2) / PITCH)
  for (const along of [0, 1]) for (let i = -count; i <= count; i++) {
    const across = i * PITCH, half = Math.sqrt(reach ** 2 - (Math.abs(across) + WIDE / 2) ** 2)
    if (!(half > .008)) continue
    const steps = Math.ceil(half * 2 / PITCH) * (low ? 2 : 5)
    const strip = new T.BoxGeometry(half * 2, THICK, WIDE, steps)
    const p = strip.attributes.position, uv = strip.attributes.uv, shift = r()
    for (let k = 0; k < p.count; k++) {
      const s = p.getX(k)
      // The two directions take opposite sides at every crossing.
      const y = MID + (along ? -1 : 1) * LIFT * Math.cos(Math.PI * (s / PITCH + i))
      uv.setXY(k, (s + half) / .12 + shift, uv.getY(k) * .4 + shift)
      const w = p.getZ(k) + across
      if (along) p.setXYZ(k, s, y + p.getY(k), w)
      else p.setXYZ(k, w, y + p.getY(k), s)
    }
    // Swapping two axes mirrors the box, so its faces are wound back.
    if (!along) {
      const index = strip.index!
      for (let k = 0; k < index.count; k += 3) {
        const b = index.getX(k + 1)
        index.setX(k + 1, index.getX(k + 2)); index.setX(k + 2, b)
      }
    }
    strip.computeVertexNormals()
    parts.push(tinted(strip, tone(), shade))
  }
  // No hoop bent by hand is a true circle.
  const bend = (geometry: T.BufferGeometry) => {
    const p = geometry.attributes.position
    for (let k = 0; k < p.count; k++) {
      const a = Math.atan2(p.getZ(k), p.getX(k)), s = 1 + .008 * Math.sin(a * 2 + seed) + .005 * Math.sin(a * 5)
      p.setXYZ(k, p.getX(k) * s, p.getY(k), p.getZ(k) * s)
    }
    geometry.computeVertexNormals()
    return geometry
  }
  const around = low ? 36 : 84
  // The wall: one broad split, rounded at the foot.
  const wall = [[radius - .0042, .0012], [radius - .0032, 0], [radius - .001, 0], [radius, .0014], [radius, .0172], [radius - .0036, .0172], [radius - .0042, .0012]]
  const band = new T.LatheGeometry(wall.map(([u, v]) => new T.Vector2(u, v)), around).toNonIndexed()
  const skin = band.attributes.uv
  for (let k = 0; k < skin.count; k++) skin.setXY(k, skin.getX(k) * 5, skin.getY(k) * .7)
  band.setIndex([...Array(skin.count).keys()])
  parts.push(tinted(bend(band), tones[2]))
  const hoop = (u: number, v: number, thick: number, color: T.Color) => {
    const ring = new T.TorusGeometry(u, thick, low ? 5 : 9, around).rotateX(-Math.PI / 2).translate(0, v, 0)
    const uv = ring.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 6, uv.getY(k))
    parts.push(tinted(bend(ring), color))
  }
  const lip = radius - .0018, top = .0182
  hoop(lip, top, .0031, tones[1])
  // A second thin hoop inside holds the splint ends down.
  hoop(radius - .0052, .0062, .0014, tones[4])
  const ties = low ? 18 : 34
  for (let i = 0; i < ties; i++) {
    const a = (i + (r() - .5) * .25) / ties * Math.PI * 2
    for (const [turn, lean] of [[0, .35], [.022, -.3]]) {
      const tie = new T.TorusGeometry(.0036, .00075, 4, low ? 8 : 12)
      tie.rotateY(lean).translate(lip, top, 0).rotateY(-(a + turn))
      parts.push(tinted(bend(tie), tones[i % 7 ? 4 : 2]))
    }
  }
  const mesh = new T.Mesh(mergeGeometries(parts), bamboo())
  parts.forEach(part => part.dispose())
  return mesh
}
