import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

export type FallenSheet = {
  // Metres. The ridges run along Z.
  width: number, length: number,
  // Height of the -X edge, which rests on a wall. The +X edge lies on the floor, y = 0.
  rest: number,
  seed?: number,
}

// A corrugated sheet that has come down off its rails: creased across, one corner folded up,
// old nail holes along the laps and the tie wire still through two of them.
export function fallenSheet({ width, length, rest, seed = 12 }: FallenSheet) {
  const r = random(seed), g = new T.Group()
  const geometry = new T.PlaneGeometry(width, length, Math.round(width / .076) * 8, 40).rotateX(-Math.PI / 2)
  const sheet = new T.Mesh(geometry, rustedZinc(width, length, seed))
  const run = Math.sqrt(width * width - rest * rest), slope = Math.asin(rest / width)
  // Where a point of the flat sheet ends up. u and v are its own metres across and along.
  const shape = (u: number, v: number, lift = 0): XYZ => {
    const across = u / width + .5
    const ridge = .017 * Math.sin(u / .076 * Math.PI * 2)
    // A crease across the sheet where it hit, and a smaller dent near one end.
    const fromCrease = v - length * .14 - u * .22
    const crease = .085 * Math.exp(-Math.abs(fromCrease) / .09) * (.35 + .65 * across)
    const dent = -.035 * Math.exp(-((u - .1) ** 2 + (v + length * .27) ** 2) / .012)
    // The corner nearest the walker curls back over itself.
    const curl = Math.max(0, u / width + v / length - .68)
    const along = v + (Math.abs(v) > length / 2 - .001 ? .014 * Math.sin(u * 47) + .008 * Math.sin(u * 113) : 0)
    const y = (1 - across) * rest + ridge * Math.cos(slope) + crease + dent + curl * curl * 2.4 + lift
    return [-run / 2 + across * run + ridge * Math.sin(slope) - curl * curl * .5, Math.max(.004 + lift, y + .02), along]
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
    for (let i = 0; i <= 40; i++) line.push(shape(u, length * (i / 40 - .5), .001))
    wire(g, line, .0022, edge)
  }
  const hole = new T.MeshStandardMaterial({ color: '#0d0a08', roughness: 1 })
  const rust = aged('#6e3f24')
  for (const v of [-length * .44, -length * .04, length * .43]) for (let n = 0; n < 4; n++) {
    // On the crowns of the ridges, where roofers nail.
    const u = (Math.round((width * (n / 3.4 - .44)) / .076 - .25) + .25) * .076
    const [x, y, z] = shape(u, v)
    rod(g, [x, y - .002, z], [x, y + .0025, z], .009, rust, 9)
    rod(g, [x, y, z], [x, y + .0035, z], .0045, hole, 8)
  }
  const jute = new T.MeshStandardMaterial({ color: '#54472f', roughness: 1 })
  for (const [u, v] of [[width * .27, -length * .44], [width * .05, length * .43]]) {
    const [x, y, z] = shape(u, v)
    wire(g, [[x, y, z], [x + .02, y + .045, z + .01], [x + .07, y + .012, z + .05], [x + .1, Math.max(.008, y - .03), z + .13], [x + .08, Math.max(.008, y - .05), z + .2]], .0032, jute)
    for (let i = 0; i < 5; i++) wire(g, [[x + .08, Math.max(.008, y - .05), z + .2], [x + .06 + r() * .06, Math.max(.006, y - .06), z + .23 + r() * .03]], .0009, jute)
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
function rustedZinc(width: number, length: number, seed: number) {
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
      const eaten = broad(x * 6, y * 4.5) * .55 + wander * .3 + fine(x * 75, y * 75) * .15
        + .34 * Math.exp(-end / .09) + .2 * Math.exp(-side / .035) + .07 * trough * middle(x * 40, y * 4)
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
  return new T.MeshStandardMaterial({ map, bumpMap: response, bumpScale: 1.2, roughnessMap: response, metalnessMap: response,
    roughness: 1, metalness: 1, alphaTest: .5, side: T.DoubleSide })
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
