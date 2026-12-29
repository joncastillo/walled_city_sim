// A used cotton face towel thrown over a pole and pegged: thick terry with a woven border and end fringe, slid a
// little askew, so no hem hangs level. Metres. The pole runs along x through the origin and the front flap hangs
// toward -z. Both flaps take the same folds, so they never cross.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { suspend } from '../../../../engine/cloth'
import { canvasMap } from '../../../materials/canvas-map'
import { solid, worn } from '../cloth/print'

export type PoleTowel = {
  seed: number, pole: number, wide: number, front: number, back: number
  colour: string, band: string
  // How much longer the front hangs at its +x edge than in the middle (the back is shorter by the same).
  skew?: number
  // How far the cloth has drawn in below the pole, as a share of its width.
  gather?: number
  // The side of the front flap's bottom corner that has flipped up on itself, and how far.
  corner?: { side: 1 | -1, size: number }
  // The morning greeting woven across the front.
  word?: boolean
  // Something stands close behind the pole: the back flap hangs flat and the front folds only outward.
  flatBack?: boolean
  // Stirs in the wind. Leave off where there is no room behind it.
  sways?: boolean
}

const thick = .006
const [across, hanging, around] = [28, 44, 8]

// The whole cloth painted once, front end at the top of the canvas. Drawn in millimetres.
const skins = new Map<string, T.MeshStandardMaterial>()
function skin(o: PoleTowel, length: number) {
  const key = [o.seed, o.colour, o.band, o.wide, o.front, o.skew, length.toFixed(3), o.word].join()
  let made = skins.get(key)
  if (made) return made
  const [W, L] = [o.wide * 1000, length * 1000], [w, h] = [256, 1024]
  const mm = (c: CanvasRenderingContext2D) => c.setTransform(w / W, 0, 0, h / L, 0, 0)
  // Terry loops in staggered rows, about 4 mm apart.
  const loops = (c: CanvasRenderingContext2D, r: () => number, dark: string, pale: string) => {
    for (let y = 0, row = 0; y < L; y += 3.6, row++) for (let x = (row % 2) * 2; x < W; x += 4) {
      const px = x + r() * 1.6, py = y + r() * 1.6
      const size = .9 + r() * .65
      c.fillStyle = dark; c.beginPath(); c.arc(px + .7, py + .9, size + .3, 0, Math.PI * 2); c.fill()
      c.fillStyle = pale; c.beginPath(); c.arc(px, py, size, 0, Math.PI * 2); c.fill()
    }
  }
  // Distances from either end that are woven flat: the hem and the border.
  const flats: [number, number][] = [[0, 14], [42, 134]]
  const both = (draw: (at: number, tall: number) => void, at: number, tall: number) => { draw(at, tall); draw(L - at - tall, tall) }
  const stitches = (c: CanvasRenderingContext2D, thread: string) => {
    c.fillStyle = thread
    for (let x = 0; x < W; x += 5) { c.fillRect(x, 10, 3, 1.2); c.fillRect(x, L - 11, 3, 1.2) }
    for (let y = 0; y < L; y += 5) { c.fillRect(5, y, 1.2, 3); c.fillRect(W - 6, y, 1.2, 3) }
  }
  const map = canvasMap(w, h, c => {
    const r = random(o.seed)
    c.fillStyle = o.colour; c.fillRect(0, 0, w, h)
    mm(c)
    loops(c, r, 'rgba(50,34,22,.22)', 'rgba(255,248,230,.2)')
    for (const [at, tall] of flats) both((y, t) => {
      c.fillStyle = o.colour; c.fillRect(0, y, W, t)
      for (let k = 1; k < t; k += 2.6) { c.fillStyle = 'rgba(60,40,26,.13)'; c.fillRect(0, y + k, W, 1) }
    }, at, tall)
    c.fillStyle = o.band
    for (const [at, tall] of [[46, 5], [55, 2], [122, 2], [127, 5]]) both((y, t) => c.fillRect(0, y, W, t), at, tall)
    if (o.word) {
      // Turned half round: the front end is the top of the canvas but the bottom of the hanging flap.
      c.save()
      c.translate(W / 2, 89); c.rotate(Math.PI)
      c.font = `bold ${Math.min(58, W / 4.8)}px "Microsoft JhengHei", "PMingLiU", "Noto Serif CJK TC", serif`
      c.textAlign = 'center'; c.textBaseline = 'middle'
      for (const [i, glyph] of [...'\u795d\u541b\u65e9\u5b89'].entries()) c.fillText(glyph, (i - 1.5) * W * .22, 0)
      c.restore()
    } else {
      for (const [at, tall] of [[70, 16], [92, 4]]) both((y, t) => c.fillRect(0, y, W, t), at, tall)
    }
    // Stitching along both hems and the two side edges.
    stitches(c, 'rgba(58,40,26,.45)')
    // Threads washed out of the dyed parts, then grey hems and soft old marks.
    for (let i = 0; i < 1100; i++) { c.fillStyle = 'rgba(232,224,206,.22)'; c.fillRect(r() * W, r() * L, 1 + r() * 3, 1) }
    for (const [from, to] of [[0, 130], [L, L - 130]]) {
      const grime = c.createLinearGradient(0, from, 0, to)
      grime.addColorStop(0, 'rgba(74,56,34,.34)'); grime.addColorStop(1, 'rgba(74,56,34,0)')
      c.fillStyle = grime; c.fillRect(0, Math.min(from, to), W, 130)
    }
    // Rust taken from the pole, broken where the cloth has been moved.
    const lie = o.front * 1000 + o.pole * Math.PI * 500, lean = (o.skew ?? 0) * 1000
    for (let x = 0; x < W; x += 3) {
      c.fillStyle = `rgba(122,62,26,${.04 + r() * .2})`
      c.fillRect(x, lie + lean * (x / W * 2 - 1) - 8 + r() * 8, 4, 5 + r() * 10)
    }
    c.setTransform(1, 0, 0, 1, 0, 0)
    worn(c, r, w, h, .7)
  })
  const bumpMap = canvasMap(w, h, c => {
    const r = random(o.seed)
    c.fillStyle = '#707070'; c.fillRect(0, 0, w, h)
    mm(c)
    loops(c, r, '#303030', '#e0e0e0')
    for (const [at, tall] of flats) both((y, t) => {
      c.fillStyle = '#777777'; c.fillRect(0, y, W, t)
      for (let k = 1; k < t; k += 2.6) { c.fillStyle = '#5a5a5a'; c.fillRect(0, y + k, W, 1.2) }
    }, at, tall)
    stitches(c, '#404040')
  })
  for (const texture of [map, bumpMap]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  bumpMap.colorSpace = T.NoColorSpace
  made = new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .82, roughness: 1, side: T.DoubleSide, vertexColors: true })
  // Daylight comes through thin cotton; the glow keeps the shade of the folds.
  made.emissive.set('#ffffff')
  made.emissiveMap = map
  made.emissiveIntensity = .09
  made.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
  }
  made.customProgramCacheKey = () => 'pole-towel'
  skins.set(key, made)
  return made
}

export function poleTowel(o: PoleTowel) {
  const r = random(o.seed * 13 + 5), phase = r() * 6.3
  const skew = o.skew ?? 0, gather = o.gather ?? 0
  // The middle of the cloth's thickness, round the pole.
  const R = o.pole + thick / 2 + .001, half = R * Math.PI / 2
  const length = o.front + o.back + 2 * half
  const rows = hanging * 2 + around
  const mid: T.Vector3[] = [], uv: number[] = [], shade: number[] = [], turned: boolean[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= across; i++) {
    const s = i / across * 2 - 1
    const front = o.front + skew * s, back = o.back - skew * s
    // Distance along the cloth from the top of the pole, negative down the front.
    const d = j <= hanging ? T.MathUtils.lerp(-half - front, -half, j / hanging)
      : j <= hanging + around ? -half + 2 * half * (j - hanging) / around
      : T.MathUtils.lerp(half, half + back, (j - hanging - around) / hanging)
    const side = d < 0 ? -1 : 1
    let x = s * o.wide / 2, low = Math.max(0, Math.abs(d) - half), lifted = 0
    if (o.corner && side < 0) {
      const over = o.corner.side * x - o.wide / 2 + low - (o.front + skew * o.corner.side) + o.corner.size
      if (over > 0) {
        // Roll around the diagonal crease, then continue along its tangent.
        const travel = over / Math.SQRT2, radius = .018
        const angle = Math.min(travel / radius, 2.35), tail = travel - radius * angle
        const retreat = (travel - radius * Math.sin(angle) - tail * Math.cos(angle)) / Math.SQRT2
        x -= o.corner.side * retreat
        low -= retreat
        lifted = radius * (1 - Math.cos(angle)) + tail * Math.sin(angle)
      }
    }
    // Still at the pegs, opening out below.
    const grow = T.MathUtils.smoothstep(low, .035, .18), at = x / o.wide * 2
    const wave = Math.sin(at * 5.2 + phase + low * 4) + .4 * Math.sin(at * 11 - phase + low * 9)
    const fold = wave * (.008 + .024 * gather) * grow
    x *= 1 - gather * Math.exp(-(((low - .15) / .13) ** 2)) - .045 * grow * Math.sin(low * 8 + phase)
    x += .007 * Math.sin(low * 11 + phase * 2) * grow
    let y: number, z: number
    if (Math.abs(d) <= half) {
      y = R * Math.cos(d / R)
      z = R * Math.sin(d / R)
    } else {
      y = -low - grow * (.008 * Math.sin(at * 3.4 + phase + side) + .012 * gather * at * at)
      z = side * R
      if (!o.flatBack) z += fold
      else if (side < 0) z -= (fold + .013 + .024 * gather) * grow
    }
    // A loose selvage rolls out most at the longer corner. Keep the peg line fixed.
    if (side < 0) {
      const free = T.MathUtils.smoothstep(low, .08, o.front)
      const curl = Math.abs(at) ** 5 * (.016 + .009 * Math.sin(phase + low * 13 + at))
      z -= lifted + free * (curl + .012 * (1 + at * Math.sign(skew)))
      x += free * skew * .32
    }
    mid.push(new T.Vector3(x, y, z))
    uv.push(i / across, 1 - (d + half + front) / length)
    turned.push(lifted > 0)
    // Valleys sit in shade, and the last damp inches near each hem are darker.
    const end = Math.min(d + half + front, half + back - d)
    const tone = .93 + side * .07 * wave * grow - .09 * Math.max(0, 1 - end / .09) + .04 * T.MathUtils.smoothstep(lifted, 0, .03)
    shade.push(tone, tone, tone)
  }
  // Give the sheet its thickness, facing out from the pole on one side and in on the other.
  const row = across + 1, count = mid.length
  const du = new T.Vector3(), dv = new T.Vector3(), normal = new T.Vector3()
  const at: number[] = [], uvs: number[] = [], colours: number[] = [], index: number[] = []
  for (const face of [1, -1]) for (let k = 0; k < count; k++) {
    const i = k % row, j = (k - i) / row
    du.subVectors(mid[k + (i < across ? 1 : 0)], mid[k - (i > 0 ? 1 : 0)])
    dv.subVectors(mid[k + (j < rows ? row : 0)], mid[k - (j > 0 ? row : 0)])
    normal.crossVectors(dv, du).normalize()
    const p = mid[k].clone().addScaledVector(normal, face * thick / 2)
    at.push(p.x, p.y, p.z)
    uvs.push(uv[k * 2], uv[k * 2 + 1])
    const dim = face > 0 ? 1 : .8
    colours.push(shade[k * 3] * dim, shade[k * 3 + 1] * dim, shade[k * 3 + 2] * dim)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) {
    const p = j * row + i, q = p + row
    index.push(p, q, p + 1, p + 1, q, q + 1)
    index.push(p + count, p + 1 + count, q + count, p + 1 + count, q + 1 + count, q + count)
  }
  // The four edges, with their own points so their shading stays crisp.
  const edge = (ids: number[], flip: boolean) => {
    const base = at.length / 3
    for (const k of ids) for (const from of [k, k + count]) {
      at.push(at[from * 3], at[from * 3 + 1], at[from * 3 + 2])
      uvs.push(uvs[from * 2], uvs[from * 2 + 1])
      colours.push(colours[from * 3] * .92, colours[from * 3 + 1] * .92, colours[from * 3 + 2] * .92)
    }
    for (let n = 0; n < ids.length - 1; n++) {
      const a = base + n * 2, tris = [a, a + 1, a + 2, a + 2, a + 1, a + 3]
      index.push(...(flip ? tris.reverse() : tris))
    }
  }
  const down = Array.from({ length: rows + 1 }, (_, j) => j), wide = Array.from({ length: row }, (_, i) => i)
  edge(down.map(j => j * row), false)
  edge(down.map(j => j * row + across), true)
  edge(wide, true)
  edge(wide.map(i => rows * row + i), false)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const cloth = new T.Group()
  const body = new T.Mesh(geometry, skin(o, length))
  body.castShadow = body.receiveShadow = false
  cloth.add(body)

  // Knotted warp ends below both hems, uneven, some lost in the wash.
  const strands: T.BufferGeometry[] = []
  for (const j of [0, rows]) for (let k = 0; k < 46; k++) {
    const t = (k + .36 + r() * .28) / 46 * across, i = Math.min(across - 1, Math.floor(t))
    const a = j * row + i
    if (r() < .08 || turned[a] || turned[a + 1]) continue
    // Start on the actual hem triangles. A sloping hem cuts through a level cylinder rim.
    const point = (k: number) => new T.Vector3().fromArray(at, k * 3)
    const root = (u: number, depth: number) => {
      const back = u + depth > 1
      const origin = back ? point(a + 1 + count) : point(a)
      const along = point(a + 1).sub(origin), across = point(a + count).sub(origin)
      return origin.addScaledVector(along, back ? 1 - depth : u).addScaledVector(across, back ? 1 - u : depth)
    }
    const u = t - i, from = root(u, .5)
    const drop = .011 + r() * .016
    const strand = new T.CylinderGeometry(.001, .0004, drop, 3, 1, true)
    strand.translate(0, -drop / 2, 0)
    strand.rotateZ((r() - .5) * .1)
    strand.translate(from.x, from.y, from.z)
    const rim = strand.attributes.position
    const span = Math.min(.001 / mid[a].distanceTo(mid[a + 1]), u, 1 - u)
    for (let n = 0; n <= 3; n++) {
      const angle = n * Math.PI * 2 / 3
      const p = root(u + span * Math.sin(angle), .5 + (j ? -.16 : .16) * Math.cos(angle))
      rim.setXYZ(n, p.x, p.y - .0002, p.z)
    }
    strand.computeVertexNormals()
    strands.push(strand)
  }
  const fringe = new T.Mesh(mergeGeometries(strands)!, solid(o.colour, 1))
  cloth.add(fringe)

  // Two sprung wooden pegs astride pole and cloth, neither quite upright.
  const sticks: T.BufferGeometry[] = [], coils: T.BufferGeometry[] = []
  const out = R + thick / 2 + .0032
  for (const end of [-1, 1]) {
    const x = end * (o.wide / 2 - .04 - r() * .02), tilt = (r() - .5) * .3
    const place = (g: T.BufferGeometry, list: T.BufferGeometry[]) => { g.rotateZ(tilt); g.translate(x, 0, 0); list.push(g) }
    for (const face of [-1, 1]) {
      const stick = new T.BoxGeometry(.011, .074, .006)
      stick.translate(0, -.004, face * out)
      place(stick, sticks)
    }
    const coil = new T.CylinderGeometry(.0026, .0026, 2 * (out - .003), 6, 1, true)
    coil.rotateX(Math.PI / 2)
    coil.translate(0, R + thick / 2 + .004, 0)
    place(coil, coils)
  }
  const towel = new T.Group()
  towel.add(cloth,
    new T.Mesh(mergeGeometries(sticks)!, solid('#a98258', .8)),
    new T.Mesh(mergeGeometries(coils)!, solid('#77736a', .45, .7)))
  if (o.sways) suspend(cloth, o.wide, o.front, .07, .007, 2.2)
  return towel
}
