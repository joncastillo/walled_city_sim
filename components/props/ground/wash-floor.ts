import * as T from 'three'
import { random } from '../../../engine/objects'
import { lightGraphics } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { dots, fbm, grit, lampSmears, lump, noise, puddle } from './index'

// The wash place under the taps (P27): small wet mosaic setts, each one laid and domed, in a sunk cement
// bed with a broken patch of repair, a worn cast kerb along the front and a round floor gully.
// Metres, floor at y = 0, front toward -Z, wall toward +Z.

const PITCH = .032
const BED = .0012, CROWN = .0046 // heights of the cement bed and of a sett's face

type At = [number, number]
type Floor = { wide: number, long: number, drain: At, cut: number, patch: At }

// What has gathered on the floor, painted once over setts and cement alike: canvas top is the front (-Z).
function grime({ wide, long, drain, cut }: Floor, seed: number) {
  const w = 1536, h = Math.round(w * long / wide), k = w / wide
  const r = random(seed), px = (drain[0] / wide + .5) * w, py = (drain[1] / long + .5) * h
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, far: number, tone: string, a: number) => {
    const soft = c.createRadialGradient(x, y, 0, x, y, far)
    soft.addColorStop(0, `rgba(${tone},${a})`); soft.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
  }
  const colour = canvasMap(w, h, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) blot(c, r() * w, r() * h, 20 + r() * 90, '86,66,34', .18 + r() * .22)
    // Black-green slime in the angle of the wall, and silt banked behind the kerb.
    for (let i = 0; i < 110; i++) blot(c, r() * w, h - r() * r() * h * .28, 10 + r() * 46, '22,34,12', .25 + r() * .35)
    for (let i = 0; i < 70; i++) blot(c, r() * w, r() * r() * h * .12, 6 + r() * 26, '42,30,14', .4 + r() * .35)
    // Soap scum and lime in a broken ring round the gully, dirt drawn into its mouth.
    for (let i = 0; i < 90; i++) {
      const a = r() * 7, far = (cut + r() * r() * .09) * k
      blot(c, px + Math.cos(a) * far, py + Math.sin(a) * far, 3 + r() * 13, '226,222,200', .25 + r() * .3)
    }
    blot(c, px, py, (cut + .05) * k, '30,20,8', .5)
    // A settlement crack wandering from the wall into the gully, black with what it holds.
    for (const [wet, thick] of [['rgba(40,28,12,.35)', 9], ['rgba(10,7,3,.9)', 2.4]] as const) {
      const step = random(seed + 77)
      c.strokeStyle = wet; c.lineWidth = thick; c.lineJoin = 'round'
      c.beginPath(); c.moveTo(px - .46 * k, h)
      for (let i = 1; i <= 16; i++) c.lineTo(T.MathUtils.lerp(px - .46 * k, px, i / 16) + (step() - .5) * 34 * (i < 16 ? 1 : 0), T.MathUtils.lerp(h, py, (i / 16) ** 1.3) + (step() - .5) * 26)
      c.stroke()
    }
    // Specks, hairs and crazing in the glaze.
    for (let i = 0; i < 5200; i++) { c.fillStyle = i % 6 ? `rgba(34,24,10,${.2 + r() * .5})` : 'rgba(255,250,230,.55)'; c.fillRect(r() * w, r() * h, 1 + r() * r() * 3, 1 + r() * r() * 3) }
    c.lineWidth = .8
    for (let i = 0; i < 420; i++) {
      let x = r() * w, y = r() * h
      c.strokeStyle = i % 9 ? `rgba(52,38,16,${.2 + r() * .3})` : 'rgba(14,10,6,.7)'
      c.beginPath(); c.moveTo(x, y)
      for (let n = 0; n < 3; n++) c.lineTo(x += (r() - .5) * 18, y += (r() - .5) * 18)
      c.stroke()
    }
  })
  // Gloss follows the water: a sheet running to the gully, pools in the low places, matt where silt lies.
  const gloss = canvasMap(512, Math.round(512 * long / wide), c => {
    const gw = c.canvas.width, gh = c.canvas.height, img = c.createImageData(gw, gh)
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = (i / gw - .5) * wide, z = (j / gh - .5) * long
      const near = 1 - Math.min(1, Math.hypot(x - drain[0], z - drain[1]) / .5)
      const wet = T.MathUtils.smoothstep(fbm(x * 4 + seed, z * 5) + near * .2, .42, .62)
      const v = 255 * T.MathUtils.lerp(.3 + .22 * noise(x * 45, z * 45), .06, wet)
      img.data.set([v, v, v, 255], (j * gw + i) * 4)
    }
    c.putImageData(img, 0, 0)
  })
  gloss.colorSpace = T.NoColorSpace
  return { colour, gloss }
}

// Where the mortar repair lies: under 1 inside its ragged outline.
const inPatch = ([px, pz]: At, x: number, z: number) => Math.hypot((x - px) / .15, (z - pz) / .11) + (fbm(x * 17, z * 17) - .5) * .9

// Every sett is its own little pillow of glaze, laid by hand: rows wander, some sit low or tipped, a few
// are chipped or gone, and those at the gully and the kerb are cut to fit.
function setts(floor: Floor, seed: number, kerb: At) {
  const { wide, long, drain, cut, patch } = floor
  const r = random(seed + 3)
  const position: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  const across = lightGraphics ? [-1, -.72, .72, 1] : [-1, -.74, 0, .74, 1]
  const n = across.length
  const rows = Math.floor(long / PITCH), cols = Math.floor(wide / PITCH) + 1
  const tone = new T.Color()
  for (let row = 0; row < rows; row++) {
    const shift = (r() - .5) * .014
    for (let col = 0; col < cols; col++) {
      const cx = -wide / 2 + (col + .5) * PITCH + shift + (r() - .5) * .0025
      const cz = -long / 2 + (row + .5) * PITCH + Math.sin(cx * 4.3 + seed) * .006 + Math.sin(cx * 13 + row) * .0015 + (r() - .5) * .002
      const half = .0138 + r() * .001, turn = (r() - .5) * .09, pick = r(), lost = r(), chip = r() < .08 ? Math.floor(r() * 4) : -1
      const sunk = r() < .06 ? .0012 : r() * .0004, tipX = (r() - .5) * .07, tipZ = (r() - .5) * .07
      // The open ends break up raggedly; a few have lifted elsewhere.
      const fromEnd = wide / 2 - Math.abs(cx)
      if (lost < .012 || (fromEnd < .09 && lost < .55 * (1 - fromEnd / .09)) || cx - half < -wide / 2 || cx + half > wide / 2) continue
      if (Math.hypot(cx - drain[0], cz - drain[1]) < cut + .006 || inPatch(patch, cx, cz) < 1) continue
      tone.set(pick > .94 ? '#5d7568' : pick > .86 ? '#e6dcb6' : pick < .08 ? '#86603a' : pick < .4 ? '#b39b66' : '#c9b37c').multiplyScalar(.82 + r() * .3)
      const base = position.length / 3, cos = Math.cos(turn), sin = Math.sin(turn)
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const rim = i === 0 || j === 0 || i === n - 1 || j === n - 1
        let u = across[i] * half, v = across[j] * half
        const corner = (i === 0 || i === n - 1) && (j === 0 || j === n - 1)
        if (corner) { u *= .86; v *= .86 }
        const chipped = chip >= 0 && i > n / 2 === chip % 2 > 0 && j > n / 2 === chip > 1
        if (chipped && corner) { u *= .55; v *= .55 }
        let x = cx + u * cos - v * sin, z = cz + u * sin + v * cos
        const far = Math.hypot(x - drain[0], z - drain[1])
        if (far < cut) { x = drain[0] + (x - drain[0]) * cut / far; z = drain[1] + (z - drain[1]) * cut / far }
        if (x > kerb[0] - .004 && x < kerb[1] + .004) z = Math.max(z, -long / 2 + .023)
        const y = rim ? BED : CROWN - sunk + u * tipX * .5 + v * tipZ * .5 + (i === 2 && j === 2 && n === 5 ? .0004 : 0) - (chipped ? .0012 : 0)
        position.push(x, y, z)
        uv.push(x / wide + .5, .5 - z / long)
        // The rim is stained by the joint; a chip shows the dull body under the glaze.
        const shade = rim ? .42 : 1
        if (chipped && corner) colour.push(.2, .17, .12)
        else colour.push(tone.r * shade, tone.g * shade, tone.b * shade)
        if (i && j) {
          const a = base + j * n + i
          index.push(a - n - 1, a - 1, a - n, a - n, a - 1, a)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// A sheet of cement in the floor's own frame: `at` gives each point's place and height for u, v in 0..1.
function cement({ wide, long }: Floor, across: number, down: number, tint: string, seed: number, at: (u: number, v: number) => [number, number, number]) {
  const geo = new T.PlaneGeometry(1, 1, across, down)
  const p = geo.attributes.position, uv = geo.attributes.uv, colour: number[] = [], base = new T.Color(tint)
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), [x, y, z] = at(u, 1 - uv.getY(i))
    p.setXYZ(i, x, y, z)
    uv.setXY(i, x / wide + .5, .5 - z / long)
    const k = .7 + .6 * fbm(x * 31 + seed, z * 31) + (noise(x * 160, z * 160) - .5) * .5
    colour.push(base.r * k, base.g * k, base.b * k)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  return geo
}

// A cast upstand in worn lengths: rounded, pitted and chipped along its arris, the foot dark with damp.
function kerbRun(g: T.Group, from: number, to: number, z: number, seed: number) {
  const r = random(seed)
  const sand = dots('#c2baa8', ['#ada593', '#d0c9b8', '#8d8575', '#b5ac99'], seed, 1500, 3)
  const concrete = new T.MeshStandardMaterial({ map: sand, bumpMap: grit(seed + 1, 2), bumpScale: .9, color: '#a89d85', roughness: .4, metalness: .08, envMap: lampSmears(), envMapIntensity: .25, vertexColors: true })
  const deep = .06, edge = .012
  for (let x = from; x < to - .02;) {
    const long = Math.min(to - x, .26 + r() * .3), high = .03 + r() * .005, span = long - .005
    const geo = new T.BoxGeometry(span, high, deep, Math.ceil(span / (lightGraphics ? .024 : .009)), 5, lightGraphics ? 5 : 9)
    const p = geo.attributes.position, uv = geo.attributes.uv, colour: number[] = []
    for (let i = 0; i < p.count; i++) {
      let px = p.getX(i), py = p.getY(i), pz = p.getZ(i)
      // Round every arris by drawing the skin in to a smaller core.
      const cx = T.MathUtils.clamp(px, -span / 2 + edge, span / 2 - edge), cy = T.MathUtils.clamp(py, -high / 2 + edge, high / 2 - edge), cz = T.MathUtils.clamp(pz, -deep / 2 + edge, deep / 2 - edge)
      const out = Math.hypot(px - cx, py - cy, pz - cz)
      if (out > 0) { px = cx + (px - cx) * edge / out; py = cy + (py - cy) * edge / out; pz = cz + (pz - cz) * edge / out }
      const at = px + x + long / 2, up = py / high + .5
      // Bites knocked out of the top edges, and a surface nowhere quite true.
      const bite = up > .6 ? T.MathUtils.smoothstep(fbm(at * 23 + seed, pz * 40), .58, .74) * Math.min(1, Math.abs(pz) / deep * 2.6) : 0
      const lumpy = (fbm(at * 40, (pz + py) * 40 + seed) - .5) * .004
      py += lumpy - bite * .009
      pz *= 1 - bite * .12
      p.setXYZ(i, px, py, pz + Math.sin(at * 19) * .002 + lumpy * .6)
      uv.setXY(i, at * 4, (p.getZ(i) + py) * 4)
      const shade = (.3 + .7 * Math.min(1, up * 1.4)) * (.72 + .55 * fbm(at * 9, pz * 22 + seed)) * (1 - bite * .35) * (noise(at * 190, pz * 190 + py * 90) > .86 ? .72 : 1)
      colour.push(shade, shade * .97, shade * .9)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, concrete)
    m.position.set(x + long / 2, high / 2 - .002, z)
    m.rotation.y = (r() - .5) * .018
    m.castShadow = m.receiveShadow = true
    g.add(m)
    x += long
  }
  const loose = new T.MeshStandardMaterial({ color: '#6b6352', roughness: .5 })
  for (let i = 0; i < (to - from) * 70; i++) {
    const s = .002 + r() * r() * .006, bit = lump(s, s * .7, s, 3100 + i % 30, loose)
    bit.position.set(from + r() * (to - from), 0, z + (r() < .6 ? 1 : -1) * (deep / 2 + .012 + r() * r() * .012))
    g.add(bit)
  }
}

// A round floor gully: dark sump, a flat cast seat and a slotted grate, rust bled into it, hair and scum caught.
export function floorDrain(radius = .14, seed = 8) {
  const g = new T.Group(), r = random(seed)
  const scale = dots('#776857', ['rgba(112,58,22,.4)', 'rgba(36,28,20,.35)', 'rgba(150,92,44,.25)', 'rgba(170,160,140,.2)'], seed, 900, 9)
  scale.repeat.setScalar(11)
  const iron = new T.MeshStandardMaterial({ map: scale, bumpMap: grit(seed, 9), bumpScale: 1.2, roughness: .38, metalness: .6, envMap: lampSmears(), envMapIntensity: .5 })
  const rust = new T.MeshStandardMaterial({ color: '#4e3019', roughness: .55, metalness: .3 })
  const sump = new T.Mesh(new T.CircleGeometry(radius, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#030302' }))
  sump.position.y = .0022
  g.add(sump)
  // The seat: a flat flange with turned edges, not a ring of pipe.
  const profile = [[radius - .006, .002], [radius - .004, .0088], [radius, .0098], [radius + .013, .0092], [radius + .017, .002]].map(([x, y]) => new T.Vector2(x, y))
  // A lathe faces up only when its profile runs from the outside in.
  profile.reverse()
  const seat = new T.LatheGeometry(profile, 48)
  g.add(new T.Mesh(seat, iron))
  const inner = radius - .008, plate = new T.Shape()
  plate.absarc(0, 0, inner, 0, Math.PI * 2, false)
  const pitch = inner / 4.3, slot = pitch * .46
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch, far = Math.sqrt(inner * inner - (Math.abs(x) + slot / 2) ** 2) - .012
    for (const side of [-1, 1]) {
      const hole = new T.Path(), from = .007, end = slot / 2
      if (far < from + slot) continue
      hole.absarc(x, side * (from + end), end, side > 0 ? Math.PI : 0, side > 0 ? Math.PI * 2 : Math.PI, false)
      hole.absarc(x, side * (far - end), end, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : Math.PI * 2, false)
      plate.holes.push(hole)
    }
  }
  const grate = new T.Mesh(new T.ExtrudeGeometry(plate, { depth: .003, bevelEnabled: true, bevelThickness: .0009, bevelSize: .0009, bevelOffset: -.0009, bevelSegments: 1, curveSegments: 20 }).rotateX(-Math.PI / 2), iron)
  grate.position.y = .0045
  grate.rotation.y = .35
  grate.receiveShadow = true
  g.add(grate)
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.3, far = radius * (i < 26 ? .96 + r() * .24 : r() * .8), s = .0012 + r() * r() * .0048
    const bit = lump(s, s * .5, s * 1.4, seed + i, i % 3 ? rust : iron)
    // Grit lies on the grate or on the collar beyond the seat.
    bit.position.set(Math.cos(a) * far, far < radius - .008 ? .0088 : far > radius + .017 ? .0052 : .0098, Math.sin(a) * far)
    g.add(bit)
  }
  // A clot of hair snagged across the slots.
  const hair = new T.MeshStandardMaterial({ color: '#0d0b09', roughness: .3 })
  for (let i = 0; i < 7; i++) {
    const points = Array.from({ length: 6 }, (_, k) => new T.Vector3(radius * .25 + (k - 2.5) * .01 + (r() - .5) * .011, .0092 + r() * .0012, -radius * .3 + (r() - .5) * .024))
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, .00028, 3), hair))
  }
  return g
}

// kerb is the run of the front upstand in local X; leave a gap where something lies across the edge.
export function washFloor(wide = 1.8, long = 1.2, seed = 12, drainAt: At = [wide * .18, -long * .06], kerb: At = [-wide / 2, wide / 2]) {
  const g = new T.Group()
  const radius = .11, cut = radius + .04
  const floor: Floor = { wide, long, drain: drainAt, cut, patch: [-wide * .24, long * .06] }
  const { colour, gloss } = grime(floor, seed)
  const glaze = new T.MeshStandardMaterial({ map: colour, color: '#e9e2d0', vertexColors: true, roughness: 1, roughnessMap: gloss, metalness: .14, envMap: lampSmears(), envMapIntensity: .55, emissive: '#c8b890', emissiveMap: colour, emissiveIntensity: .008 })
  const mortar = new T.MeshStandardMaterial({ map: colour, vertexColors: true, roughness: .55, metalness: .08, bumpMap: grit(seed + 2, 12), bumpScale: 1.4, envMap: lampSmears(), envMapIntensity: .2 })
  const add = (geo: T.BufferGeometry, material: T.Material) => {
    const m = new T.Mesh(geo, material)
    m.receiveShadow = true
    g.add(m)
  }
  add(setts(floor, seed, kerb), glaze)
  // The bed seen in the joints, its open edges crumbled rather than ruled.
  add(cement(floor, Math.round(wide * 45), Math.round(long * 45), '#655b45', seed, (u, v) => {
    let x = (u - .5) * wide, z = (v - .5) * long
    const end = u === 0 || u === 1
    if (end) x += (fbm(z * 19, seed) - .55) * .09
    return [x, end ? .0004 : BED, z]
  }), mortar)
  // The patch where a run of setts came up and was made good with a trowel.
  const [px, pz] = floor.patch
  add(cement(floor, 56, 16, '#6c6554', seed + 9, (u, v) => {
    const a = u * Math.PI * 2, ragged = v * (1 + (fbm(Math.cos(a) * 3 + seed, Math.sin(a) * 3) - .5) * .7)
    const x = px - Math.cos(a) * ragged * .157, z = pz + Math.sin(a) * ragged * .117
    // Left humped in the middle, scraped by the trowel and feathered out over the bed.
    const trowel = (fbm(x * 14 + z * 9, z * 46) - .5) * .0036 + (noise(x * 120, z * 120) - .5) * .0008
    return [x, v > .99 ? BED + .0002 : .0038 + trowel * (1 - v * .5), z]
  }), mortar)
  // The cement collar the gully is bedded in.
  add(cement(floor, 56, 3, '#857c68', seed + 4, (u, v) => {
    const a = u * Math.PI * 2, far = T.MathUtils.lerp(radius + .012, cut + .005 + (fbm(Math.cos(a) * 4, Math.sin(a) * 4 + seed) - .5) * .022, v)
    return [drainAt[0] - Math.cos(a) * far, v > .99 ? BED + .0003 : .0042 + (noise(u * 40, v * 5) - .5) * .001, drainAt[1] + Math.sin(a) * far]
  }), mortar)
  const drain = floorDrain(radius, seed)
  drain.position.set(drainAt[0], 0, drainAt[1])
  g.add(drain)
  kerbRun(g, kerb[0], kerb[1], -long / 2 - .012, seed + 5)
  // Water standing in the low places and running from the taps to the drain, thin enough to see the setts through.
  const r = random(seed + 31)
  for (let i = 0; i < 7; i++) {
    const t = i / 7, film = puddle(.08 + r() * .15, .05 + r() * .1, seed + i * 7, 1.4)
    film.position.set(T.MathUtils.lerp(wide * .34, drainAt[0], t) + (r() - .5) * .12, .0025 + i * .0001, T.MathUtils.lerp(long * .24, drainAt[1], t) + (r() - .5) * .12)
    film.traverse(o => { if (o instanceof T.Mesh) (o.material as T.MeshStandardMaterial).opacity = .42 })
    g.add(film)
  }
  return g
}
