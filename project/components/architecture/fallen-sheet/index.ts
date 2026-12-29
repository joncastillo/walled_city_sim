import * as T from 'three'
import { random, wire, type XYZ } from '../../../../engine/objects'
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
    const distance = fold.past(u, v)
    const d = Math.max(0, distance)
    const turn = Math.min(d / fold.radius, fold.angle), tail = d - turn * fold.radius
    const reach = fold.radius * Math.sin(turn) + tail * Math.cos(turn)
    const rise = fold.radius * (1 - Math.cos(turn)) + tail * Math.sin(turn)
    const footU = u - fold.a * d, footV = v - fold.b * d
    // The bend flattens the corrugations where it crosses them.
    const flat = 1 - .86 * Math.exp(-(((distance - fold.middle) / .054) ** 2))
    const off = .017 * Math.sin(u / .076 * Math.PI * 2) * flat + lift
    const su = footU + fold.a * (reach - Math.sin(turn) * off), sv = footV + fold.b * (reach - Math.sin(turn) * off)
    const high = rise + Math.cos(turn) * off
    const across = su / width + .5
    // A crease across the sheet where it hit, and a smaller dent near one end.
    const fromCrease = footV - length * .14 - footU * .22
    const crease = .085 * Math.exp(-Math.abs(fromCrease) / .09) * (.35 + .65 * (footU / width + .5))
    const dent = -.035 * Math.exp(-((footU - .1) ** 2 + (footV + length * .27) ** 2) / .012)
    // Let the torn edge wander over several rows so it cannot double back over the last row.
    const end = Math.max(0, length / 2 - Math.abs(v))
    const ragged = .007 * Math.sin(u * 47) + .003 * Math.sin(u * 113)
    const along = sv + ragged * Math.exp(-end / .032)
    // The last flute has been crushed against the paving. Leave room for the cut rim and shade.
    const contact = T.MathUtils.smoothstep(su, width / 2 - .04, width / 2)
    const y = (1 - across) * rest + high * Math.cos(slope) + crease + dent
    return [-run / 2 + across * run + high * Math.sin(slope), Math.max(.0045 + lift, y + .02 - .021 * contact), along]
  }
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getZ(i)
    position.setXYZ(i, ...shape(u, v))
    uv.setXY(i, u / width + .5, v / length + .5)
  }
  geometry.computeVertexNormals()
  g.add(sheet)
  g.add(cutRim(geometry))
  const jute = new T.MeshStandardMaterial({ color: '#54472f', roughness: 1 })
  const frayed = ([x, y, z]: XYZ) => {
    for (const strand of [-1, 0, 1]) {
      const start: XYZ = [x + strand * .002, y, z + .0022]
      const tip: XYZ = [x + strand * (.009 + r() * .012), Math.max(.005, y - .004), z + .022 + r() * .025]
      wire(g, [start, tip], .00075, jute)
    }
  }
  // Each tie lies along the face of the sheet. The one by the far end trails over its edge to the floor.
  {
    const [u, v] = nails[2]
    const line = [shape(u, v, .003), shape(u, v + .013, .038), shape(u + .012, v + .06, .014),
      shape(u + .008, v + .13, .009), shape(u, v + .2, .013)]
    wire(g, line, .0032, jute)
    frayed(line[line.length - 1])
  }
  {
    const [u, v] = nails[9]
    const lip = shape(u, length / 2, .012), end: XYZ = [lip[0] + .025, .008, lip[2] + .08]
    wire(g, [shape(u, v, .002), shape(u, v + .012, .042), shape(u - .009, v + .045, .014), lip,
      [lip[0] + .012, lip[1] * .45, lip[2] + .035], end], .0032, jute)
    frayed(end)
  }
  addGrit(g, geometry, r, fold)
  const shade = floorShade(run, length)
  g.add(shade)
  return g
}

// Follow the exact perimeter of the deformed grid, including the crushed flutes in the fold.
function cutRim(grid: T.PlaneGeometry) {
  const { position, normal } = grid.attributes
  const { widthSegments: w, heightSegments: h } = grid.parameters
  const perimeter: number[] = []
  for (let x = 0; x < w; x++) perimeter.push(x)
  for (let z = 0; z < h; z++) perimeter.push(z * (w + 1) + w)
  for (let x = w; x > 0; x--) perimeter.push(h * (w + 1) + x)
  for (let z = h; z > 0; z--) perimeter.push(z * (w + 1))

  const points: number[] = [], indices: number[] = [], colors: number[] = []
  perimeter.forEach((index, i) => {
    const top = new T.Vector3().fromBufferAttribute(position, index)
    const outward = new T.Vector3().fromBufferAttribute(normal, index)
    points.push(...top.toArray(), ...top.addScaledVector(outward, -.0009).toArray())
    const oxide = new T.Color('#854524').multiplyScalar(.75 + .28 * Math.sin(i * 1.7) + .2 * Math.sin(i * .32))
    colors.push(...oxide.toArray(), ...oxide.multiplyScalar(.48).toArray())
    const a = i * 2, b = (i + 1) % perimeter.length * 2
    indices.push(a, b, a + 1, b, b + 1, a + 1)
  })
  const rim = new T.BufferGeometry()
  rim.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  rim.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  rim.setIndex(indices)
  rim.computeVertexNormals()
  const edge = new T.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: T.DoubleSide })
  return new T.Mesh(rim, edge)
}

// The bent corner at the +X, +Z end. The fold line runs from the long edge to the cut end; `past` is how far a
// point of the flat sheet lies beyond it, towards the corner.
function cornerFold(width: number, length: number) {
  const from = [width / 2, length * .27], to = [-width * .03, length / 2]
  const du = to[0] - from[0], dv = to[1] - from[1], far = Math.hypot(du, dv)
  const a = dv / far, b = -du / far
  const radius = .036, angle = 2.18
  return { a, b, radius, angle, middle: radius * angle / 2, past: (u: number, v: number) => (u - from[0]) * a + (v - from[1]) * b }
}

// Keep each chip inside a single triangle in a trough. Its lowest point just clears that face.
function addGrit(group: T.Group, grid: T.PlaneGeometry, r: () => number, fold: ReturnType<typeof cornerFold>) {
  const { width, height: length, widthSegments: w, heightSegments: h } = grid.parameters
  const index = grid.getIndex()!, position = grid.attributes.position
  const lump = new T.DodecahedronGeometry(1, 0)
  const finishes = ['#77705f', '#5a4c3a', '#5f3119', '#8d8776'].map(color =>
    new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  const used = new Set<number>()
  const up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < 150; i++) {
    const u = (Math.floor(r() * Math.floor(width / .076)) - Math.floor(width / .152) - .25) * .076
    const v = i % 3 ? (r() - .5) * length * .9 : length * .14 + u * .22 + (r() - .5) * .14
    if (fold.past(u, v) > -.07 || Math.abs(u) >= width / 2 || Math.abs(v) >= length / 2) continue
    const col = Math.floor((u / width + .5) * w), row = Math.floor((v / length + .5) * h)
    const face = (row * w + col) * 2 + Math.floor(r() * 2)
    if (used.has(face)) continue
    used.add(face)
    const point = (n: number) => new T.Vector3().fromBufferAttribute(position, index.getX(face * 3 + n))
    const triangle = new T.Triangle(point(0), point(1), point(2))
    const { a, b, c } = triangle
    const longest = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a))
    const radius = 2 * triangle.getArea() / (3 * longest) * (.5 + .44 * r())
    const normal = triangle.getNormal(new T.Vector3())
    const bit = new T.Mesh(lump, finishes[i % finishes.length])
    triangle.getMidpoint(bit.position).addScaledVector(normal, radius * .46)
    bit.scale.set(radius, radius * .45, radius * (.5 + .5 * r()))
    bit.quaternion.setFromUnitVectors(up, normal)
    bit.rotateY(r() * Math.PI)
    group.add(bit)
  }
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
      const bent = Math.exp(-(((fold.past(u, v) - fold.middle) / .018) ** 2))
      const creased = Math.exp(-Math.abs(v - length * .14 - u * .22) / .014)
      let nearest = Infinity
      for (const [nu, nv] of nails) nearest = Math.min(nearest, (u - nu) ** 2 + (v - nv) ** 2)
      const distance = Math.sqrt(nearest)
      const nailed = Math.exp(-distance / .013)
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
      const perforated = end < .2 && eaten + (grit - .5) * .12 > 1.04
      px[at + 3] = perforated || distance < .005 + .0015 * grit ? 0 : 255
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
  for (const texture of [map, response]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  response.colorSpace = T.NoColorSpace
  const zinc = new T.MeshStandardMaterial({ map, bumpMap: response, bumpScale: .0016, roughnessMap: response, metalnessMap: response,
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
