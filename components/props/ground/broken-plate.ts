import * as T from 'three'
import { random } from '../../../engine/objects'
import { lightGraphics } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { fbm, noise } from './index'

// A broken cast concrete slab: its geometry and the two materials it takes. The slab's one material holds an
// atlas, the weathered top above and the broken face below, so a placed piece stays a single draw.

const smooth = T.MathUtils.smoothstep
// Metres of slab top that one width of the atlas covers, and repeats of the broken face in a metre.
const SPAN = .86, FACE = 4

// A thick plate heaved out of the floor: flat topped, tipped, one corner gone and a crack across it where one part
// has settled. Its edges are snapped off unevenly, the top lip spalled, so the broken face shows from above.
export function brokenPlate(wide: number, long: number, high: number, seed: number) {
  const r = random(seed), fine = lightGraphics ? 35 : 60
  const nx = Math.max(8, Math.round(wide * fine)), nz = Math.max(8, Math.round(long * fine))
  const geo = new T.BoxGeometry(wide, high, long, nx, 4, nz)
  geo.clearGroups()
  const corner: [number, number] = [r() < .5 ? -1 : 1, r() < .5 ? -1 : 1], lean: [number, number] = [r() - .5, r() - .5]
  // Each side is a few straight breaks: the pull inwards at six points along it, joined by lines.
  const sides = [0, 1, 2, 3].map(() => [0, 1, 2, 3, 4, 5].map(() => r() * r() * .11))
  const pull = (side: number, t: number) => {
    const at = T.MathUtils.clamp(t, 0, .999) * 5, i = Math.floor(at)
    return T.MathUtils.lerp(sides[side][i], sides[side][i + 1], at - i)
  }
  // The ragged part of a break, in metres: small teeth all the way down and bites out of the top lip.
  const jag = (along: number, up: number, side: number) =>
    noise(along * 34 + side * 7 + seed, up * 2.6) * .012 + up * up * smooth(noise(along * 15 + side * 11, seed), .42, .74) * .016 - (up < .3 ? .004 : 0)
  // The crack: the grid row nearest its line is moved onto it, with a row close each side, so the groove is sharp.
  const k = Math.round(nz * (.38 + r() * .24)), half = .004, rest = long / 2 - .02 - half
  const crack = (x: number) => T.MathUtils.clamp((k / nz - .5) * long + (fbm(x * 7 + seed, 3) - .5) * .1 + (noise(x * 32, seed) - .5) * .016, -rest, rest)
  const row = (j: number, c: number) => {
    const knots = [[0, -long / 2], [k - 1, c - half], [k, c], [k + 1, c + half], [nz, long / 2]]
    const at = Math.max(1, knots.findIndex(([n]) => n >= j)), [a, from] = knots[at - 1], [b, to] = knots[at]
    return T.MathUtils.lerp(from, to, (j - a) / (b - a))
  }
  const p = geo.attributes.position, uv = geo.attributes.uv, normal = geo.attributes.normal, colour: number[] = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / wide + .5, v = p.getZ(i) / long + .5, up = p.getY(i) / high + .5
    const flank = Math.abs(normal.getY(i)) < .5, endFace = Math.abs(normal.getZ(i)) > .5
    const j = Math.round(v * nz)
    let x = p.getX(i), z = row(j, crack(x))
    const inX = pull(u < .5 ? 0 : 1, v) * wide + jag(v * long, up, u < .5 ? 0 : 1)
    const inZ = pull(v < .5 ? 2 : 3, u) * long + jag(u * wide, up, v < .5 ? 2 : 3)
    x += (u < .5 ? 1 : -1) * inX * Math.abs(u - .5) * 2
    z += (v < .5 ? 1 : -1) * inZ * Math.abs(v - .5) * 2
    // Break the chosen corner off along a ragged diagonal.
    const over = corner[0] * x / wide + corner[1] * z / long - .68 - (noise(u * 9 + seed, v * 9) - .5) * .09
    if (over > 0) { x -= corner[0] * over * wide / 2; z -= corner[1] * over * long / 2 }
    // Distance in from the nominal edge, in metres, and how much of the lip has spalled away there.
    const inside = Math.min((.5 - Math.abs(u - .5)) * wide, (.5 - Math.abs(v - .5)) * long)
    const spall = (1 - smooth(inside, 0, .04)) * smooth(noise(u * wide * 19 + seed, v * long * 19), .4, .72)
    const worn = (fbm(x * 6 + seed, z * 6) - .5) * .012 + (noise(x * 30, z * 30 + seed) - .5) * .003
    const groove = j === k ? .007 : 0, settled = j > k ? .004 : 0
    const y = up * (high + lean[0] * (u - .5) * high * 1.3 + lean[1] * (v - .5) * high * 1.3 - groove - settled - spall * Math.min(.016, high * .4))
      + (up > .99 ? worn : 0)
    p.setXYZ(i, x, y, z)
    let shade: number
    if (flank) {
      // The broken face: pale at the fresh lip, black with packed silt at the foot.
      uv.setXY(i, (endFace ? x : z) * FACE + seed * .137, .02 + up * .21)
      shade = (.3 + .85 * smooth(up, 0, .7)) * (.82 + .36 * noise(x * 60 + up * 9, z * 60))
    } else {
      uv.setXY(i, x / SPAN * (seed % 2 ? -1 : 1) + .5, .27 + (z / SPAN + .5) * .72)
      // Damp patches, pits, the pale chipped rim and the dirt in the crack.
      shade = .72 + .42 * smooth(fbm(x * 5 + seed, z * 5), .34, .68)
      shade *= 1 + .6 * Math.max(spall, (1 - smooth(inside, .004, .022)) * smooth(noise(x * 28, z * 28 + seed), .3, .6))
      if (noise(x * 55 + seed, z * 55) > .8) shade *= .62
      if (j === k) shade *= .2
    }
    colour.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  return geo
}

// Stones broken through in their mortar: angular, each lit on its upper edge with its own shadow under it.
// Drawn again one width to each side, so the sheet repeats along its length.
function aggregate(c: CanvasRenderingContext2D, seed: number, wide: number, top: number, high: number, count: number, size: number) {
  const r = random(seed), tones = ['#a19a8a', '#8b8271', '#5c574d', '#77705f', '#b0a995', '#86654c', '#46433c']
  c.fillStyle = '#726b5e'; c.fillRect(0, top, wide, high)
  for (let i = 0; i < count * 8; i++) {
    c.fillStyle = i % 2 ? 'rgba(38,34,27,.45)' : 'rgba(188,180,160,.4)'
    c.fillRect(r() * wide, top + r() * (high - 3), 1 + r() * 2.5, 1 + r() * 2.5)
  }
  for (let i = 0; i < count; i++) {
    const far = size * (.3 + r() * r() * .7), x = r() * wide, y = top + far + r() * (high - far * 2), turn = r() * 6, sides = 4 + Math.floor(r() * 4)
    const shape = Array.from({ length: sides }, (_, n) => { const a = turn + n / sides * Math.PI * 2, d = far * (.6 + r() * .4); return [Math.cos(a) * d, Math.sin(a) * d * .75] })
    const tone = tones[Math.floor(r() * tones.length)]
    for (const off of [-wide, 0, wide]) for (const [lift, fill] of [[far * .28, 'rgba(24,21,16,.75)'], [-1.5, '#bcb5a2'], [0, tone]] as const) {
      c.fillStyle = fill
      c.beginPath()
      for (const [dx, dy] of shape) c.lineTo(x + off + dx, y + dy + lift)
      c.fill()
    }
  }
}

// The weathered top over the broken face.
function atlas() {
  return canvasMap(1024, 1024, c => {
    const r = random(417)
    c.fillStyle = '#656156'; c.fillRect(0, 0, 1024, 1024)
    const tones = ['26,24,19', '150,144,128', '84,66,44', '46,48,42']
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024, y = r() * 768, far = 10 + r() * r() * 130, tone = tones[i % 4], blot = c.createRadialGradient(x, y, 0, x, y, far)
      blot.addColorStop(0, `rgba(${tone},${.14 + r() * .3})`); blot.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = blot; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    // Sand grain, then the stones that traffic has worn through the skin.
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = `rgba(${i % 3 ? '22,20,15' : '188,182,164'},${.15 + r() * .35})`
      c.fillRect(r() * 1024, r() * 768, 1 + r() * 2.4, 1 + r() * 2.4)
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['rgba(160,152,134,.55)', 'rgba(62,58,50,.55)', 'rgba(124,94,70,.45)'][i % 3]
      c.beginPath(); c.ellipse(r() * 1024, r() * 768, 2 + r() * r() * 9, 2 + r() * r() * 6, r() * 3, 0, 7); c.fill()
    }
    // Air holes and knocked out stones, each with a pale lower lip.
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024, y = r() * 768, far = 1.2 + r() * r() * 6
      for (const [lift, fill] of [[1.6, 'rgba(190,184,168,.6)'], [0, 'rgba(14,12,9,.8)']] as const) {
        c.fillStyle = fill; c.beginPath(); c.ellipse(x, y + lift, far, far * .7, 0, 0, 7); c.fill()
      }
    }
    // Hairlines wandering off from nowhere in particular.
    c.strokeStyle = 'rgba(16,14,10,.7)'
    for (let i = 0; i < 16; i++) {
      let x = r() * 1024, y = r() * 700, turn = r() * 6.3
      c.lineWidth = .8 + r() * 1.6; c.beginPath(); c.moveTo(x, y)
      for (let s = 0; s < 16; s++) { turn += (r() - .5) * 1.2; x += Math.cos(turn) * 11; y = Math.min(750, y + Math.sin(turn) * 11); c.lineTo(x, y) }
      c.stroke()
    }
    aggregate(c, 418, 1024, 768, 256, 520, 38)
  })
}

// Water lies in patches on the top. The broken face is rough and stays matt.
function gloss() {
  const map = canvasMap(512, 512, c => {
    const r = random(419)
    c.fillStyle = '#b0b0b0'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 360, far = 8 + r() * r() * 70, blot = c.createRadialGradient(x, y, 0, x, y, far)
      blot.addColorStop(0, 'rgba(24,24,24,.95)'); blot.addColorStop(.6, 'rgba(30,30,30,.75)'); blot.addColorStop(1, 'rgba(40,40,40,0)')
      c.fillStyle = blot; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    c.fillStyle = '#d6d6d6'; c.fillRect(0, 384, 512, 128)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

let made: { slab: T.MeshStandardMaterial, chips: T.MeshStandardMaterial } | undefined
// `slab` is for brokenPlate, `chips` for the lumps broken off it. `sky` is what the wet surfaces mirror.
export function brokenConcrete(sky: T.Texture) {
  if (made) return made
  const map = atlas(), stones = canvasMap(512, 512, c => aggregate(c, 420, 512, 0, 512, 420, 26))
  return made = {
    slab: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: 1, roughnessMap: gloss(), metalness: .05, vertexColors: true, envMap: sky, envMapIntensity: .34 }),
    chips: new T.MeshStandardMaterial({ map: stones, bumpMap: stones, bumpScale: 1.6, color: '#c4c0b6', roughness: .6, metalness: .05, flatShading: true, envMap: sky, envMapIntensity: .3 }),
  }
}
