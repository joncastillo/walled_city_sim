import * as T from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { random } from '../../../engine/objects'
import { lightGraphics } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { fbm, noise } from './index'

// A broken cast concrete slab: its geometry and the two materials it takes. The slab's one material holds an
// atlas, the weathered top above and the broken face below, so a placed piece stays a single draw.

const smooth = T.MathUtils.smoothstep
// Metres of slab top that one width of the atlas covers, and repeats of the broken face in a metre.
const SPAN = 1.15, FACE = 3

// A thick plate heaved out of the floor: flat topped, tipped, one corner gone and a crack across it where one part
// has settled. Its edges are snapped off unevenly, the top lip spalled, so the broken face shows from above.
export function brokenPlate(wide: number, long: number, high: number, seed: number) {
  const r = random(seed), fine = lightGraphics ? 35 : 100
  const nx = Math.max(8, Math.round(wide * fine)), nz = Math.max(8, Math.round(long * fine))
  const geo = new T.BoxGeometry(wide, high, long, nx, lightGraphics ? 4 : 7, nz)
  geo.clearGroups()
  const corner: [number, number] = [r() < .5 ? -1 : 1, r() < .5 ? -1 : 1], lean: [number, number] = [r() - .5, r() - .5]
  // Each side is a few straight breaks: the pull inwards at points along it, joined by lines. Now and then
  // a wedge has come away and the line turns sharply in.
  const sides = [0, 1, 2, 3].map(() => Array.from({ length: 9 }, () => r() * r() * .08 + (r() < .12 ? .06 + r() * .05 : 0)))
  const pull = (side: number, t: number) => {
    const at = T.MathUtils.clamp(t, 0, .999) * 8, i = Math.floor(at)
    return T.MathUtils.lerp(sides[side][i], sides[side][i + 1], at - i)
  }
  // The ragged part of a break, in metres. Concrete parts round its stones: angular teeth and hollows the size
  // of a stone, a face that slopes one way or the other, and bites out of the top lip.
  const jag = (along: number, up: number, side: number) => {
    const tall = up * high
    return cells(along / .022 + side * 17 + seed, tall / .016) * .009 + noise(along * 90 + side * 5, tall * 130 + seed) * .003
      + (noise(along * 7 + side * 3, seed) - .35) * high * .5 * up
      + up * up * up * smooth(noise(along * 19 + side * 11, seed), .45, .62) * .016
  }
  // The crack: the grid row nearest its line is moved onto it, with a row close each side, so the groove is sharp.
  const k = Math.round(nz * (.38 + r() * .24)), half = .004, rest = long / 2 - .02 - half
  const crack = (x: number) => T.MathUtils.clamp((k / nz - .5) * long + (fbm(x * 7 + seed, 3) - .5) * .1 + (noise(x * 32, seed) - .5) * .016, -rest, rest)
  const row = (j: number, c: number) => {
    const knots = [[0, -long / 2], [k - 1, c - half], [k, c], [k + 1, c + half], [nz, long / 2]]
    const at = Math.max(1, knots.findIndex(([n]) => n >= j)), [a, from] = knots[at - 1], [b, to] = knots[at]
    return T.MathUtils.lerp(from, to, (j - a) / (b - a))
  }
  const p = geo.attributes.position, uv = geo.attributes.uv, normal = geo.attributes.normal, colour: number[] = []
  const flanks: boolean[] = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / wide + .5, v = p.getZ(i) / long + .5, up = p.getY(i) / high + .5
    const flank = Math.abs(normal.getY(i)) < .5
    flanks.push(flank)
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
    const spall = (1 - smooth(inside, 0, .03)) * smooth(noise(u * wide * 27 + seed, v * long * 27), .48, .66)
    const worn = (fbm(x * 6 + seed, z * 6) - .5) * .01 + (noise(x * 30, z * 30 + seed) - .5) * .003
    const groove = j === k ? Math.min(.007, high * .14) : 0, settled = j > k ? .004 : 0
    const y = up * (high + lean[0] * (u - .5) * high * 1.3 + lean[1] * (v - .5) * high * 1.3 - groove - settled - spall * Math.min(.008, high * .25))
      + (up > .99 ? worn : 0)
    p.setXYZ(i, x, y, z)
    let shade: number
    if (flank) {
      // The broken face: pale at the fresh lip, dark with packed silt at the foot. The picture keeps one scale
      // up and along, so a thin piece is not streaked.
      uv.setXY(i, 0, .006 + Math.min(.238, up * high * FACE))
      shade = (.42 + .7 * smooth(up, 0, .65)) * (.85 + .3 * noise(x * 45 + y * 60, z * 45))
    } else {
      uv.setXY(i, x / SPAN * (seed % 2 ? -1 : 1) + .5, .27 + (z / SPAN + .5) * .72)
      // Damp patches, pits, the pale chipped rim and the dirt in the crack.
      shade = .72 + .42 * smooth(fbm(x * 5 + seed, z * 5), .34, .68)
      shade *= 1 + .75 * Math.max(spall, (1 - smooth(inside, .002, .014)) * smooth(noise(x * 40, z * 40 + seed), .3, .6))
      if (noise(x * 55 + seed, z * 55) > .8) shade *= .62
      if (j === k) shade *= .2
    }
    colour.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  // The top stays smooth. Every triangle of the broken face keeps its own normal, so the break reads as hard
  // little planes and the lip as a sharp arris.
  const out = geo.toNonIndexed(), from = geo.index!, at = out.attributes.position, lit = out.attributes.normal
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    if (!flanks[from.getX(i)]) continue
    a.fromBufferAttribute(at, i); b.fromBufferAttribute(at, i + 1); c.fromBufferAttribute(at, i + 2)
    c.sub(b).cross(a.sub(b)).normalize()
    // The picture is laid along whichever way this facet runs, so that no facet is streaked.
    const map = out.attributes.uv, alongZ = Math.abs(c.x) > Math.abs(c.z)
    for (let n = 0; n < 3; n++) {
      lit.setXYZ(i + n, c.x, c.y, c.z)
      map.setX(i + n, (alongZ ? at.getZ(i + n) : at.getX(i + n)) * FACE + seed * .137)
    }
  }
  return out
}

// How far into the nearest of a scatter of points, one to each unit square: flat facets that meet in ridges.
function cells(x: number, y: number) {
  let near = 9, lift = 0
  for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) for (let k = Math.floor(y) - 1; k <= Math.floor(y) + 1; k++) {
    const d = Math.hypot(i + noise(i * 7.31 + .5, k * 3.17) - x, k + noise(i * 2.73, k * 9.11 + .5) - y)
    if (d < near) { near = d; lift = noise(i * 5.93 + .37, k * 4.41 + .71) }
  }
  return lift + near * .4 - .5
}

// A fragment snapped off the slab: flat fractured faces and sharp arrises, not a rounded pebble. `w` and `d`
// are half widths, `h` its height. It stands on y = 0.
export function shard(w: number, h: number, d: number, seed: number, material: T.Material) {
  const r = random(seed), points: T.Vector3[] = []
  for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1])
    points.push(new T.Vector3(x * w * (.45 + r() * .55), y * h * (.4 + r() * .6), z * d * (.45 + r() * .55)))
  for (let i = 0; i < 5; i++) points.push(new T.Vector3((r() - .5) * 2.1 * w, r() * h, (r() - .5) * 2.1 * d))
  const geo = new ConvexGeometry(points), p = geo.attributes.position, n = geo.attributes.normal, uv: number[] = []
  geo.computeBoundingBox()
  const low = geo.boundingBox!.min.y
  geo.translate(0, -low, 0)
  // The picture is laid on each face from the side it looks to most.
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
    const flat = ay > ax && ay > az
    uv.push((flat || az > ax ? p.getX(i) : p.getZ(i)) * 4 + seed * .31, (flat ? p.getZ(i) : p.getY(i)) * 4 + seed * .17)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return new T.Mesh(geo, material)
}

// The ground that the given pieces cover, seen from above, on a 6 mm grid: the height of the highest point over
// each square. Loose things are placed by it, so that none runs into a slab. Call it with the pieces' matrices
// up to date; positions are in their parent's frame.
export function footprint(pieces: T.Mesh[]) {
  const cell = .006, top = new Map<string, number>(), at = new T.Vector3()
  for (const piece of pieces) {
    piece.updateMatrix()
    const p = piece.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      at.fromBufferAttribute(p, i).applyMatrix4(piece.matrix)
      const key = Math.round(at.x / cell) + ',' + Math.round(at.z / cell)
      top.set(key, Math.max(at.y, top.get(key) ?? -1))
    }
  }
  return {
    // The highest point within `far` of a spot, or undefined where nothing covers it.
    under(x: number, z: number, far = cell) {
      let high: number | undefined
      const n = Math.ceil(far / cell), i = Math.round(x / cell), k = Math.round(z / cell)
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
        if (a * a + b * b > n * n + 1) continue
        const y = top.get((i + a) + ',' + (k + b))
        if (y !== undefined && !(high! >= y)) high = y
      }
      return high
    },
  }
}

// Concrete snapped through: mostly grey mortar and sand, with here and there a broken stone lying flush in it.
// Drawn again one width to each side, so the sheet repeats along its length.
function aggregate(c: CanvasRenderingContext2D, seed: number, wide: number, top: number, high: number, count: number, size: number) {
  const r = random(seed), tones = ['#8d877a', '#7d776b', '#615d54', '#858074', '#9a9485', '#7c6a59', '#55524a']
  c.save()
  c.beginPath(); c.rect(0, top, wide, high); c.clip()
  c.fillStyle = '#777267'; c.fillRect(0, top, wide, high)
  for (let i = 0; i < count; i++) {
    const x = r() * wide, y = top + r() * high, far = 6 + r() * 30, tone = i % 2 ? '52,48,40' : '160,154,140'
    for (const off of [-wide, 0, wide]) {
      const blot = c.createRadialGradient(x + off, y, 0, x + off, y, far)
      blot.addColorStop(0, `rgba(${tone},${.12 + (i % 5) * .05})`); blot.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = blot; c.fillRect(x + off - far, y - far, far * 2, far * 2)
    }
  }
  for (let i = 0; i < count; i++) {
    const far = size * (.15 + r() * r() * r() * .85), x = r() * wide, y = top + r() * high, turn = r() * 6, sides = 4 + Math.floor(r() * 4)
    const shape = Array.from({ length: sides }, (_, n) => { const a = turn + n / sides * Math.PI * 2, d = far * (.5 + r() * .6); return [Math.cos(a) * d, Math.sin(a) * d * .75] })
    const tone = tones[Math.floor(r() * tones.length)]
    for (const off of [-wide, 0, wide]) for (const [lift, fill] of [[1.8, 'rgba(34,30,24,.55)'], [-1, 'rgba(176,170,154,.5)'], [0, tone]] as const) {
      c.fillStyle = fill
      c.beginPath()
      for (const [dx, dy] of shape) c.lineTo(x + off + dx, y + dy + lift)
      c.fill()
    }
  }
  // Sand and pinholes over mortar and stones alike.
  for (let i = 0; i < wide * high / 22; i++) {
    c.fillStyle = i % 2 ? 'rgba(34,31,24,.5)' : 'rgba(184,177,160,.4)'
    c.fillRect(r() * wide, top + r() * high, 1 + r() * 2.2, 1 + r() * 2.2)
  }
  c.restore()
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
      c.fillStyle = i % 3 ? `rgba(22,20,15,${.12 + r() * .3})` : `rgba(164,158,142,${.08 + r() * .22})`
      c.fillRect(r() * 1024, r() * 768, .8 + r() * r() * 3, .8 + r() * r() * 3)
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['rgba(150,143,127,.3)', 'rgba(66,62,54,.32)', 'rgba(116,92,72,.25)'][i % 3]
      c.beginPath(); c.ellipse(r() * 1024, r() * 768, 1.5 + r() * r() * r() * 11, 1.5 + r() * r() * r() * 8, r() * 3, 0, 7); c.fill()
    }
    // Air holes and knocked out stones, each with a pale lower lip.
    for (let i = 0; i < 150; i++) {
      const x = r() * 1024, y = r() * 768, far = 1 + r() * r() * r() * 6
      for (const [lift, fill] of [[1.6, 'rgba(190,184,168,.6)'], [0, 'rgba(14,12,9,.8)']] as const) {
        c.fillStyle = fill; c.beginPath(); c.ellipse(x, y + lift, far, far * .7, 0, 0, 7); c.fill()
      }
    }
    // Hairlines wandering off from nowhere in particular.
    c.strokeStyle = 'rgba(24,21,15,.45)'
    for (let i = 0; i < 9; i++) {
      let x = r() * 1024, y = r() * 700, turn = r() * 6.3
      c.lineWidth = .7 + r() * .8; c.beginPath(); c.moveTo(x, y)
      for (let s = 0; s < 16; s++) { turn += (r() - .5) * .9; x += Math.cos(turn) * 6; y = Math.min(750, y + Math.sin(turn) * 6); c.lineTo(x, y) }
      c.stroke()
    }
    aggregate(c, 418, 1024, 768, 256, 420, 34)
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
// `slab` is for brokenPlate, `chips` for the fragments broken off it. `sky` is what the wet surfaces mirror.
export function brokenConcrete(sky: T.Texture) {
  if (made) return made
  const map = atlas(), stones = canvasMap(512, 512, c => aggregate(c, 420, 512, 0, 512, 420, 26))
  return made = {
    slab: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: 1, roughnessMap: gloss(), metalness: .05, vertexColors: true, envMap: sky, envMapIntensity: .34 }),
    chips: new T.MeshStandardMaterial({ map: stones, bumpMap: stones, bumpScale: 1.6, color: '#d6d2c8', roughness: .55, metalness: .05, flatShading: true, envMap: sky, envMapIntensity: .3 }),
  }
}
