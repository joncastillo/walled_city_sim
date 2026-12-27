import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

export type FallenSheet = {
  // Metres. The ridges run along Z.
  width: number, length: number,
  // Height of the -X edge, which rests on a wall. The +X edge lies on the floor, y = 0.
  rest: number,
  seed?: number,
}

// A corrugated sheet that has come down off its rails: creased across, one corner folded back,
// old nail holes along the laps and the tie wire still through two of them.
export function fallenSheet({ width, length, rest, seed = 12 }: FallenSheet) {
  const r = random(seed), g = new T.Group()
  const geometry = new T.PlaneGeometry(width, length, Math.round(width / .076) * 8, 110).rotateX(-Math.PI / 2)
  const run = Math.sqrt(width * width - rest * rest), slope = Math.asin(rest / width)
  const fold = cornerFold(width, length)
  // The nail holes, on the crowns of the ridges, where roofers nail.
  const nails: [number, number][] = []
  for (const v of [-length * .44, -length * .04, length * .43]) for (let n = 0; n < 4; n++)
    nails.push([(Math.round((width * (n / 3.4 - .44)) / .076 - .25) + .25) * .076, v])
  const sheet = new T.Mesh(geometry, rustedZinc(width, length, seed, nails))
  sheet.name = 'zinc'
  // Where a point of the flat sheet ends up. u and v are its own metres across and along; lift stands off its face.
  const shape = (u: number, v: number, lift = 0): XYZ => {
    // Past the fold line the corner rolls over a small radius and comes back above the sheet.
    const d = Math.max(0, fold.past(u, v))
    const turn = Math.min(d / fold.radius, fold.angle), tail = d - turn * fold.radius
    const reach = fold.radius * Math.sin(turn) + tail * Math.cos(turn)
    const rise = fold.radius * (1 - Math.cos(turn)) + tail * Math.sin(turn)
    const footU = u - fold.a * d, footV = v - fold.b * d
    // The bend flattens the corrugations where it crosses them.
    const flat = d > 0 ? 1 - .7 * Math.exp(-(((d - .035) / .045) ** 2)) : 1
    const off = .017 * Math.sin(u / .076 * Math.PI * 2) * flat + lift
    const su = footU + fold.a * (reach - Math.sin(turn) * off), sv = footV + fold.b * (reach - Math.sin(turn) * off)
    const high = rise + Math.cos(turn) * off
    const across = su / width + .5
    // A crease across the sheet where it hit, and a smaller dent near one end.
    const fromCrease = footV - length * .14 - footU * .22
    const crease = .085 * Math.exp(-Math.abs(fromCrease) / .09) * (.35 + .65 * (footU / width + .5))
    const dent = -.035 * Math.exp(-((footU - .1) ** 2 + (footV + length * .27) ** 2) / .012)
    const along = sv + (Math.abs(v) > length / 2 - .001 ? .014 * Math.sin(u * 47) + .008 * Math.sin(u * 113) : 0)
    const y = (1 - across) * rest + high * Math.cos(slope) + crease + dent
    return [-run / 2 + across * run + high * Math.sin(slope), Math.max(.004 + lift, y + .02), along]
  }
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getZ(i)
    position.setXYZ(i, ...shape(u, v))
    uv.setXY(i, u / width + .5, v / length + .5)
  }
  geometry.computeVertexNormals()
  g.add(sheet)
  // The rolled-over cut edges catch the light and show the thickness.
  const edge = aged('#3b2418')
  for (const v of [-length / 2, length / 2]) {
    const line: XYZ[] = []
    for (let i = 0; i <= 96; i++) line.push(shape(width * (i / 96 - .5), v, .001))
    wire(g, line, .0017, edge)
  }
  for (const u of [-width / 2, width / 2]) {
    const line: XYZ[] = []
    for (let i = 0; i <= 120; i++) line.push(shape(u, length * (i / 120 - .5), .001))
    wire(g, line, .0022, edge)
  }
  const hole = new T.MeshStandardMaterial({ color: '#0d0a08', roughness: 1 })
  const rust = aged('#6e3f24')
  for (const [u, v] of nails) {
    rod(g, shape(u, v, -.002), shape(u, v, .0025), .009, rust, 9)
    rod(g, shape(u, v), shape(u, v, .0035), .0045, hole, 8)
  }
  const jute = new T.MeshStandardMaterial({ color: '#54472f', roughness: 1 })
  const frayed = ([x, y, z]: XYZ) => {
    for (let i = 0; i < 5; i++) wire(g, [[x, y, z], [x + (r() - .5) * .06, Math.max(.006, y - .008), z + .02 + r() * .03]], .0009, jute)
  }
  // Each tie lies along the face of the sheet. The one by the far end trails over its edge to the floor.
  {
    const u = width * .27, v = -length * .44
    const line = [shape(u, v, .002), shape(u + .02, v + .015, .045), shape(u + .045, v + .06, .008), shape(u + .05, v + .13, .006), shape(u + .03, v + .2, .006)]
    wire(g, line, .0032, jute)
    frayed(line[line.length - 1])
  }
  {
    const u = -width * .22, v = length * .43
    const lip = shape(u + .04, length / 2, .009), end: XYZ = [lip[0] + .025, .008, lip[2] + .08]
    wire(g, [shape(u, v, .002), shape(u + .015, v + .012, .042), shape(u + .03, v + .045, .008), lip,
      [lip[0] + .012, lip[1] * .45, lip[2] + .035], end], .0032, jute)
    frayed(end)
  }
  // Grit, lumps of fallen plaster and flakes of rust have collected in the troughs since it came down.
  const lump = new T.DodecahedronGeometry(1, 0)
  const litter = ['#77705f', '#5a4c3a', '#5f3119', '#8d8776'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  for (let i = 0; i < 150; i++) {
    const trough = Math.floor(r() * Math.floor(width / .076)) + .75
    const u = T.MathUtils.clamp(trough * .076 - Math.ceil(width / .152) * .076 + (r() - .5) * .02, -width * .47, width * .47)
    // Thickest towards the wall end of the slope and round the crease.
    const v = i % 3 ? (r() - .5) * length * .94 : length * .14 + u * .22 + (r() - .5) * .14
    const size = i < 7 ? .009 + r() * .012 : .0022 + r() * .005
    // Nothing stays on the turned-up corner.
    if (fold.past(u, v) > -.02) continue
    const bit = new T.Mesh(lump, litter[i % 4])
    bit.position.set(...shape(u, v, size * .25))
    bit.scale.set(size * (1 + r()), size * .45, size * (.7 + r()))
    bit.rotation.set((r() - .5) * .5, r() * 3, (r() - .5) * .5)
    g.add(bit)
  }
  const shade = floorShade(run, length)
  g.add(shade)
  return g
}

// The bent corner at the +X, +Z end. The fold line runs from the long edge to the cut end; `past` is how far a
// point of the flat sheet lies beyond it, towards the corner.
function cornerFold(width: number, length: number) {
  const from = [width / 2, length * .27], to = [-width * .03, length / 2]
  const du = to[0] - from[0], dv = to[1] - from[1], far = Math.hypot(du, dv)
  const a = dv / far, b = -du / far
  return { a, b, radius: .028, angle: 2.4, past: (u: number, v: number) => (u - from[0]) * a + (v - from[1]) * b }
}

// Smooth value noise on a 64 by 64 lattice, sampled in any units.
function noise(seed: number) {
  const r = random(seed), lattice = Float32Array.from({ length: 4096 }, () => r())
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    const at = (col: number, row: number) => lattice[(row & 63) * 64 + (col & 63)]
    return T.MathUtils.lerp(T.MathUtils.lerp(at(i, j), at(i + 1, j), a), T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), a), b)
  }
}

// Old galvanising gone dull: grey spangle and white bloom, dirt lying in the troughs, and rust with ragged margins
// eating in from the cut ends, the sides and the troughs until it has gone through in places.
// The second map carries height in red, roughness in green and metalness in blue.
function rustedZinc(width: number, length: number, seed: number, nails: [number, number][]) {
  const fold = cornerFold(width, length)
  const W = 512, H = Math.round(W * length / width), perMetre = W / width
  const broad = noise(seed * 7), middle = noise(seed * 7 + 1), fine = noise(seed * 7 + 2), r = random(seed * 7 + 3)
  const surface = new Uint8ClampedArray(W * H * 4)
  const map = canvasMap(W, H, c => {
    const paint = c.createImageData(W, H), px = paint.data
    for (let row = 0; row < H; row++) for (let col = 0; col < W; col++) {
      const x = col / perMetre, y = row / perMetre
      // 1 at the bottom of a trough, 0 on a crest.
      const trough = .5 - .5 * Math.sin((x - width / 2) / .076 * Math.PI * 2)
      const end = Math.min(y, length - y), side = Math.min(x, width - x)
      const wander = middle(x * 26, y * 22), grit = fine(x * 170, y * 170), bloom = broad(x * 9 + 31, y * 7)
      // The same point in the sheet's own metres. The picture's top row is the +Z end.
      const u = x - width / 2, v = length / 2 - y
      // The zinc cracks where it was bent, and rust has started there and round each nail.
      const bent = Math.exp(-(((fold.past(u, v) - .033) / .018) ** 2))
      const creased = Math.exp(-Math.abs(v - length * .14 - u * .22) / .014)
      let nailed = 0
      for (const [nu, nv] of nails) nailed = Math.max(nailed, Math.exp(-Math.hypot(u - nu, (v - nv) * .7) / .013))
      const eaten = broad(x * 6, y * 4.5) * .55 + wander * .3 + fine(x * 75, y * 75) * .15
        + .34 * Math.exp(-end / .09) + .2 * Math.exp(-side / .035) + .07 * trough * middle(x * 40, y * 4)
        + (.2 * bent + .14 * creased) * (.4 + grit) + .3 * nailed
      const stain = T.MathUtils.smoothstep(eaten, .55, .7), rust = T.MathUtils.smoothstep(eaten, .66, .7)
      const deep = T.MathUtils.smoothstep(eaten + (grit - .5) * .2, .74, .86)
      const spangle = fine(x * 55 + 9, y * 55)
      let red = 134 + (spangle - .5) * 30, green = 132 + (spangle - .5) * 30, blue = 121 + (spangle - .5) * 30
      const white = T.MathUtils.smoothstep(bloom, .58, .82) * (1 - stain)
      red += white * 30; green += white * 30; blue += white * 28
      // Zinc browns before it breaks.
      red += stain * 12; green -= stain * 16; blue -= stain * 34
      const orange = fine(x * 34, y * 34 + 17)
      red = T.MathUtils.lerp(red, 112 + orange * 30 - deep * 60, rust)
      green = T.MathUtils.lerp(green, 68 + orange * 24 - deep * 34, rust)
      blue = T.MathUtils.lerp(blue, 42 + orange * 8 - deep * 20, rust)
      const dirt = trough * trough * (.55 * middle(x * 11, y * 9))
      red = T.MathUtils.lerp(red, 92, dirt); green = T.MathUtils.lerp(green, 77, dirt); blue = T.MathUtils.lerp(blue, 56, dirt)
      const speck = (grit - .5) * (rust > .5 ? 62 : 24), at = (row * W + col) * 4
      px[at] = red + speck; px[at + 1] = green + speck; px[at + 2] = blue + speck
      // Right through, only near the two ends.
      px[at + 3] = end < .2 && eaten + (grit - .5) * .12 > 1.04 ? 0 : 255
      surface[at] = 118 + rust * 40 + deep * 70 * (grit - .5) + dirt * 30 + (grit - .5) * 36
      surface[at + 1] = 255 * Math.min(1, .46 + .3 * white + .46 * rust + .3 * dirt)
      surface[at + 2] = 255 * .3 * (1 - rust) * (1 - dirt) * (1 - .6 * white)
      surface[at + 3] = 255
    }
    c.putImageData(paint, 0, 0)
    // Scrapes down to bright metal where it was dragged off the rails.
    c.lineCap = 'round'
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H
      c.strokeStyle = 'rgba(190,188,176,' + (.14 + r() * .25) + ')'
      c.lineWidth = .7 + r() * 1.4
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 26, y + 20 + r() * 80); c.globalCompositeOperation = 'source-atop'; c.stroke()
    }
  })
  const response = canvasMap(W, H, c => c.putImageData(new ImageData(surface, W, H), 0, 0))
  response.colorSpace = T.NoColorSpace
  const zinc = new T.MeshStandardMaterial({ map, bumpMap: response, bumpScale: 1.2, roughnessMap: response, metalnessMap: response,
    roughness: 1, metalness: 1, alphaTest: .5, side: T.DoubleSide })
  // The underside was sheltered from the weather, so it is greyer and less rusty. It shows on the turned-up corner.
  zinc.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))) * vec3(1.2, 1.25, 1.22) + .035, .65);`)
  }
  zinc.customProgramCacheKey = () => 'fallen-sheet'
  return zinc
}

// The dark the sheet traps under itself, deepest where its low edge meets the floor.
function floorShade(run: number, length: number) {
  const map = canvasMap(128, 256, c => {
    c.filter = 'blur(9px)'
    c.fillStyle = 'rgba(0,0,0,.62)'
    c.fillRect(20, 16, 90, 224)
    c.fillStyle = 'rgba(0,0,0,.5)'
    c.fillRect(92, 20, 18, 216)
  })
  const shade = new T.Mesh(new T.PlaneGeometry(run * 128 / 92, length * 256 / 224).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  shade.position.y = .0025
  shade.raycast = () => {}
  return shade
}
