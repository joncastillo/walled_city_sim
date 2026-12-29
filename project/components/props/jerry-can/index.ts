import * as T from 'three'
import { random } from '../../../../engine/objects'
import { closure, grip } from './fittings'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// A pressed steel fuel can of the three-handle pattern: welded round its middle, both faces stiffened with a
// cross pressed into them, a slanted filler with a clamp cap on a chain. Stands on y = 0, faces +z; 29 x 43 x 15 cm.
const W = .29, H = .375, D = .15

// The shell's two half pressings each take one half of the enamel sheet. 'SPAN' is the width of a half, unfolded
// from the face round to the weld, and the sheet's height is the can's.
const SPAN = .46, FOOT = .0045, EDGE = .016, PRESS = .162

const ramp = (v: number, a: number, b: number) => T.MathUtils.smoothstep(v, a, b)
// Distance to a rounded rectangle round (0, PRESS), negative inside.
function panel(x: number, y: number, w: number, h: number, round: number) {
  const dx = Math.abs(x) - w + round, dy = Math.abs(y - PRESS) - h + round
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - round
}
// The arms of the stiffening cross, as distance from either diagonal.
function cross(x: number, y: number) {
  const px = Math.abs(x), py = Math.abs(y - PRESS), t = T.MathUtils.clamp((px * .08 + py * .096) / (.08 * .08 + .096 * .096), 0, 1)
  return Math.hypot(px - .08 * t, py - .096 * t)
}
// How deep the die pressed each face: a narrow groove for the frame and a flat-floored channel for the cross,
// which stops short of the flat boss in the middle.
function pressed(x: number, y: number) {
  const frame = Math.exp(-((panel(x, y, .11, .123, .024) / .0055) ** 2))
  const arms = (1 - ramp(cross(x, y), .007, .016)) * ramp(panel(x, y, .054, .038, .016), 0, .007)
  return -.0036 * frame - .0045 * arms
}

// The shoulder under the filler is cut off on the slant: the right edge at each height.
const SHOULDER = [[H - .085, W / 2], [H - .062, W / 2 - .005], [H - .048, W / 2 - .017], [H - .01, .07], [H, .048]]
function rightEdge(y: number) {
  let i = 1
  while (i < SHOULDER.length - 1 && y > SHOULDER[i][0]) i++
  const [y0, x0] = SHOULDER[i - 1], [y1, x1] = SHOULDER[i]
  return T.MathUtils.lerp(x0, x1, T.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1))
}
// How far a rounded corner of radius 'r' has drawn in, 'near' metres from the end.
const drawnIn = (near: number, r: number) => near < r ? r - Math.sqrt(Math.max(0, r * r - (r - near) ** 2)) : 0
function across(y: number) {
  const corner = Math.max(drawnIn(y - FOOT, .034), drawnIn(H - y, .03))
  return { left: -W / 2 + corner, right: rightEdge(y) - Math.max(drawnIn(y - FOOT, .034), drawnIn(H - y, .012)), deep: D / 2 - Math.max(drawnIn(y - FOOT, EDGE), drawnIn(H - y, EDGE)) }
}
function heights(steps: number) {
  const ends = Array.from({ length: 9 }, (_, k) => EDGE * (1 - Math.cos(k / 8 * Math.PI / 2)))
  const flat = Array.from({ length: steps - 1 }, (_, k) => FOOT + EDGE + (k + 1) / steps * (H - FOOT - EDGE * 2))
  return [...ends.map(e => FOOT + e), ...flat, ...ends.map(e => H - e).reverse()]
}

// One pressing, face and rounded edges together, closed at the roof and the floor. 'face' is 1 for the front.
function pressing(face: number) {
  const low = tier === 'low', columns = low ? 44 : 80, ys = heights(low ? 70 : 120)
  const position: number[] = [], uv: number[] = [], index: number[] = []
  let wide = 0
  for (const y of ys) {
    const { left, right, deep } = across(y), r = Math.min(EDGE, deep)
    // [x, z, distance round from the middle of the face]
    const row: [number, number, number][] = []
    const corner = (end: number, side: number, turn: number) => {
      const x = end - side * r + side * r * Math.sin(turn)
      row.push([x, deep - r + r * Math.cos(turn), end - side * r + side * r * turn])
    }
    // Roll the weld into the two halves. Its bottom edge bears on the tiles.
    const flank = (end: number, side: number, z: number) => {
      const run = r * (Math.PI / 2 - 1) + deep - r - z
      row.push([end, z, end + side * run])
    }
    const depths = [0, .0016, .003, .0045, .006, (deep - r) / 2]
    for (const z of depths) flank(left, -1, z)
    for (let k = 6; k > 0; k--) corner(left, -1, k / 6 * Math.PI / 2)
    for (let k = 0; k <= columns; k++) { const x = T.MathUtils.lerp(left + r, right - r, k / columns); row.push([x, deep, x]) }
    for (let k = 1; k <= 6; k++) corner(right, 1, k / 6 * Math.PI / 2)
    for (const z of depths.reverse()) flank(right, 1, z)
    wide = row.length
    for (const [x, z, round] of row) {
      const sink = z > deep - .0001 ? pressed(x, y) : 0
      const bead = 1 - ramp(z, .001, .005)
      const rise = ramp(y, FOOT, FOOT + .034) * (1 - ramp(y, H - .12, H - .085))
      position.push(x + Math.sign(x) * .003 * bead * rise, y - .0042 * bead * (1 - ramp(y, FOOT, .0385)), face * (z + sink))
      uv.push((face > 0 ? .25 : .75) + face * round / SPAN * .5, y / H)
    }
  }
  const tri = (a: number, b: number, c: number) => face > 0 ? index.push(a, b, c) : index.push(a, c, b)
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < wide - 1; i++) {
    const a = j * wide + i
    tri(a, a + 1, a + wide + 1); tri(a, a + wide + 1, a + wide)
  }
  // Flat caps, with their own points so the rounded edge keeps its shading.
  for (const [j, up] of [[0, -1], [ys.length - 1, 1]]) {
    const first = position.length / 3
    const bands = [0, .0016, .003, .0045, .006]
    const stride = bands.length + 1
    for (let i = 6; i < wide - 6; i++) {
      const at = j * wide + i, edge = position[at * 3 + 2] * face
      for (const z of [...bands, edge]) {
        const bead = up < 0 ? .0042 * (1 - ramp(z, .001, .005)) : 0
        position.push(position[at * 3], position[at * 3 + 1] - bead, face * z)
        uv.push(uv[at * 2], uv[at * 2 + 1] + up * (z - edge) / H)
      }
      if (i === 6) continue
      for (let k = 0; k < stride - 1; k++) {
        const a = first + (i - 7) * stride + k, b = a + stride
        if (up > 0) { tri(a, a + 1, b); tri(b, a + 1, b + 1) }
        else { tri(a, b, a + 1); tri(b, b + 1, a + 1) }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// A knock in the paint: a ragged outline, longer one way than the other.
type Chip = { x: number, y: number, edge: [number, number][] }
function chip(r: () => number, x: number, y: number, size: number): Chip {
  const lean = r() * 3.14, long = 1 + r() * 1.4
  return { x, y, edge: Array.from({ length: 13 }, (_, k) => {
    const a = k / 13 * Math.PI * 2, far = size * (.45 + r() * .75), u = Math.cos(a) * far * long, v = Math.sin(a) * far
    return [u * Math.cos(lean) - v * Math.sin(lean), u * Math.sin(lean) + v * Math.cos(lean)]
  }) }
}
function fillChip(c: CanvasRenderingContext2D, { x, y, edge }: Chip, grow: number, colour: string) {
  c.fillStyle = colour; c.beginPath()
  edge.forEach(([u, v], k) => c[k ? 'lineTo' : 'moveTo'](x + u * grow, y + v * grow))
  c.fill()
}
function soft(c: CanvasRenderingContext2D, x: number, y: number, size: number, tone: string, alpha: number) {
  const s = c.createRadialGradient(x, y, 0, x, y, size)
  s.addColorStop(0, `rgba(${tone},${alpha})`); s.addColorStop(1, `rgba(${tone},0)`)
  c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
}

// Old red enamel, still glossy: faded a little unevenly, knocked to rust only where a can gets knocked (its foot,
// its edges and the weld), dusty below, with fuel run down from the filler and the owner's mark brushed on in cream.
function enamel(seed: number, word: string, number: string) {
  const r = random(seed), WIDE = 2048, HIGH = 1024, half = WIDE / 2
  const px = half / SPAN, py = HIGH / H
  // A place on a face: metres round from its middle and up from the floor.
  const at = (face: number, round: number, y: number): [number, number] => [(face > 0 ? .5 : 1.5) * half + round * px, HIGH - y * py]
  const chips: Chip[] = []
  const knock = (face: number, round: number, y: number, size: number) => chips.push(chip(r, ...at(face, round, y), size))
  for (const face of [1, -1]) {
    for (let i = 0; i < 44; i++) knock(face, (r() - .5) * .34, FOOT + r() ** 2.2 * .028, 1.5 + r() ** 3 * 12)
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) knock(face, side * (W / 2 - .006 + (r() - .5) * .008), .02 + r() * (side > 0 ? .26 : .33), 1.2 + r() ** 3 * 6)
    for (let i = 0; i < 7; i++) knock(face, -.12 + r() * .16, H - .006 - r() * .008, 1.5 + r() ** 2 * 6)
    for (let i = 0; i < 5; i++) knock(face, (r() - .5) * .24, .03 + r() * .28, 1 + r() * 2.5)
  }
  const runs = [[.094, .30, .12], [.104, .29, .065]].map(([x, y, long]) => Array.from({ length: 24 }, (_, k) =>
    [...at(1, x + Math.sin(k * .4 + x * 90) * .0022 + (r() - .5) * .0008, y - long * k / 23), 1 - k / 26] as [number, number, number]))
  const trail = (c: CanvasRenderingContext2D, run: [number, number, number][], wide: number, colour: string) => {
    c.strokeStyle = colour; c.lineCap = 'round'
    for (let k = 1; k < run.length; k++) {
      c.lineWidth = wide * run[k][2]
      c.beginPath(); c.moveTo(run[k - 1][0], run[k - 1][1]); c.lineTo(run[k][0], run[k][1]); c.stroke()
    }
  }
  const map = canvasMap(WIDE, HIGH, c => {
    c.fillStyle = '#8c2016'; c.fillRect(0, 0, WIDE, HIGH)
    for (let i = 0; i < 150; i++) soft(c, r() * WIDE, r() * HIGH, 40 + r() * 170, i % 3 ? '80,10,8' : '184,66,44', .05 + r() * .1)
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(60,8,4,.12)' : 'rgba(230,120,92,.08)'; c.fillRect(r() * WIDE, r() * HIGH, 2, 2) }
    // Sun and rags have chalked it in patches, and the pressed edges are rubbed pale.
    for (const face of [1, -1]) {
      for (let i = 0; i < 14; i++) soft(c, ...at(face, (r() - .5) * .34, .14 + r() * .22), 40 + r() * 110, '196,98,76', .06 + r() * .09)
      for (let y = .025; y < .31; y += .0018) for (let x = -.125; x < .125; x += .0022) {
        const deep = -pressed(x, y)
        if (deep > .0006 && deep < .0016 && r() < .22) { c.fillStyle = 'rgba(222,128,100,.3)'; c.fillRect(...at(face, x, y), 2 + r() * 3, 1 + r() * 2) }
      }
    }
    // Grime lies along the bottoms of the pressings.
    for (const face of [1, -1]) for (let y = .03; y < .3; y += .0022) for (let x = -.125; x < .125; x += .0026) {
      const deep = -pressed(x, y)
      if (deep > .002) soft(c, ...at(face, x + (r() - .5) * .002, y), 9, '36,8,4', deep * 22 * r())
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * WIDE, y = r() * HIGH, lean = (r() - .5) * 1.2, long = 8 + r() * r() * 70
      c.strokeStyle = `rgba(226,170,150,${.1 + r() * .22})`; c.lineWidth = .8 + r()
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(lean) * long, y + Math.sin(lean) * long); c.stroke()
    }
    // The owner's mark, thinned by handling.
    const [mx, my] = at(1, 0, PRESS)
    c.save(); c.translate(mx, my); c.scale(px / py, 1)
    c.fillStyle = 'rgba(232,218,178,.88)'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 92px "KaiTi","Noto Serif CJK TC",serif'; c.fillText(word, 0, -34)
    c.font = '900 58px "KaiTi","Noto Serif CJK TC",serif'; c.fillText(number, 0, 58)
    c.restore()
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(140,32,22,${.4 + r() * .6})`; c.fillRect(mx + (r() - .5) * 260, my + (r() - .5) * 230, 1 + r() * 4, 1 + r() * 3) }
    for (const run of runs) { trail(c, run, 34, 'rgba(58,16,6,.07)'); trail(c, run, 19, 'rgba(58,16,6,.09)'); trail(c, run, 8, 'rgba(50,14,6,.1)') }
    for (const one of chips) {
      fillChip(c, one, 1.45, 'rgba(106,42,22,.55)')
      fillChip(c, one, 1, '#4c2414')
      fillChip(c, one, .5, '#2a1610')
    }
    const dust = c.createLinearGradient(0, HIGH - .06 * py, 0, HIGH)
    dust.addColorStop(0, 'rgba(116,98,72,0)'); dust.addColorStop(1, 'rgba(92,76,54,.6)')
    c.fillStyle = dust; c.fillRect(0, HIGH - .06 * py, WIDE, .06 * py)
    for (let i = 0; i < 1800; i++) { c.fillStyle = i % 3 ? 'rgba(46,32,20,.45)' : 'rgba(172,152,120,.35)'; c.fillRect(r() * WIDE, HIGH - r() ** 3 * .07 * py, 1 + r() * 3, 1 + r() * 3) }
  })
  // Gloss: bright paint, wetter where the fuel ran, dead on rust and dust.
  const rough = canvasMap(WIDE / 2, HIGH / 2, c => {
    c.scale(.5, .5)
    c.fillStyle = '#474747'; c.fillRect(0, 0, WIDE, HIGH)
    for (let i = 0; i < 160; i++) soft(c, r() * WIDE, r() * HIGH, 30 + r() * 130, i % 2 ? '150,150,150' : '40,40,40', .15 + r() * .25)
    for (const run of runs) trail(c, run, 26, '#2a2a2a')
    for (const one of chips) fillChip(c, one, 1.15, '#d8d8d8')
    const dust = c.createLinearGradient(0, HIGH - .055 * py, 0, HIGH)
    dust.addColorStop(0, 'rgba(210,210,210,0)'); dust.addColorStop(1, 'rgba(210,210,210,.95)')
    c.fillStyle = dust; c.fillRect(0, HIGH - .055 * py, WIDE, .055 * py)
  })
  rough.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap: rough, roughness: 1, metalness: .12, bumpMap: rough, bumpScale: -.0003 })
}

// The same enamel on the bars, weld and filler. Along the sheet is along a tube; hands have dulled the middle.
function trimEnamel(seed: number) {
  const r = random(seed)
  return new T.MeshStandardMaterial({ roughness: .3, metalness: .15, map: canvasMap(512, 128, c => {
    c.fillStyle = '#8c2016'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 80; i++) soft(c, r() * 512, r() * 128, 6 + r() * 40, i % 3 ? '70,10,8' : '184,66,44', .08 + r() * .16)
    for (let i = 0; i < 70; i++) soft(c, 190 + r() * 130, r() * 128, 4 + r() * 16, '74,36,26', .1 + r() * .22)
    for (let i = 0; i < 24; i++) fillChip(c, chip(r, r() * 512, r() * 128, .8 + r() ** 3 * 3), 1, '#46200f')
  }) })
}

export function jerryCan({ seed = 518, word = '\u706b\u6c34', number = '27' } = {}) {
  const g = new T.Group()
  const red = enamel(seed, word, 'No. ' + number), trim = trimEnamel(seed + 1)
  const grain = random(seed + 2)
  const metal = canvasMap(256, 128, c => {
    c.fillStyle = '#878478'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 90; i++) {
      soft(c, grain() * 256, grain() * 128, 2 + grain() * 22, i % 3 ? '58,45,32' : '203,196,174', .28)
    }
    for (let i = 0; i < 800; i++) {
      c.fillStyle = i % 2 ? 'rgba(50,35,21,.19)' : 'rgba(220,213,188,.23)'
      c.fillRect(grain() * 256, grain() * 128, 1 + grain() ** 3 * 21, .8)
    }
  })
  const steel = new T.MeshStandardMaterial({ map: metal, roughness: .45, metalness: .8 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  for (const face of [1, -1]) add(pressing(face), red, 0, 0, 0)
  for (const z of [-.043, 0, .043]) {
    const bar = grip()
    // Keep the rubbed strip under the palm, but turn the paint around each bar.
    const uv = bar.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + z * 8)
    add(bar, trim, 0, H, z)
  }

  const neck = closure(trim, steel)
  const [y0, x0] = SHOULDER[2], [y1, x1] = SHOULDER[3]
  neck.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0)
  neck.rotation.z = Math.atan2(y0 - y1, x0 - x1)
  g.add(neck)

  // The keeper hangs from the hinge pin and a loose ring around the near grip.
  const ring = new T.TorusGeometry(.013, .0013, 8, 28).rotateX(Math.PI / 2)
  add(ring, steel, .021, H + .013, .043)
  const pin = new T.Vector3(-.043, .052, .018).applyEuler(neck.rotation).add(neck.position)
  const chain = new T.CatmullRomCurve3([
    pin, new T.Vector3(.074, .398, .024), new T.Vector3(.056, .387, .044),
    new T.Vector3(.046, .386, .044), new T.Vector3(.036, .388, .043),
  ])
  const count = 8 // End with a vertical link through the horizontal ring.
  const link = new T.TorusGeometry(.005, .0008, 8, 16).scale(1.3, 1, 1)
  for (let i = 0; i <= count; i++) {
    const m = add(link, steel, 0, 0, 0)
    m.position.copy(chain.getPointAt(i / count))
    const along = chain.getTangentAt(i / count)
    if (i === 0) along.setZ(0).normalize()
    const normal = new T.Vector3(0, 0, 1).projectOnPlane(along).normalize()
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(along, normal.clone().cross(along), normal))
    if (i % 2) m.rotateX(Math.PI / 2)
  }
  return g
}

// Oil soaked into the floor under a can: a ragged glossy patch with no hard edge.
export function oilPatch(seed = 61, size = .5) {
  const r = random(seed)
  const patch = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshStandardMaterial({ roughness: .1, metalness: .4, transparent: true, depthWrite: false, map: canvasMap(256, 256, c => {
    const blot = (x: number, y: number, radius: number, alpha: number) => {
      const s = c.createRadialGradient(x, y, 0, x, y, radius)
      s.addColorStop(0, `rgba(12,9,6,${alpha})`); s.addColorStop(.75, `rgba(14,10,6,${alpha * .8})`); s.addColorStop(1, 'rgba(14,10,6,0)')
      c.fillStyle = s; c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    blot(128, 128, 76, .6)
    // Shade tightens under the straight bearing edge of the weld.
    c.save()
    c.translate(128, 128)
    c.scale(1, .42)
    for (let x = -52; x <= 52; x += 6) blot(x, 0, 28, .36)
    c.scale(1, .38)
    for (let x = -55; x <= 55; x += 5) blot(x, 0, 17, .62)
    c.restore()
    for (let i = 0; i < 22; i++) { const a = r() * 6.28, d = 40 + r() * 55; blot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 5 + r() * 22, .5) }
  }) }))
  patch.rotation.x = -Math.PI / 2
  return patch
}
