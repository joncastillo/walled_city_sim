import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { scan } from '../../../../materials/scans'
import { pastedPaper } from '../../../../components/signs/pasted-paper'

// The plate door with three flat bars, chalk tally, torn paper and worn step (P25). It faces +z with its back on
// a wall, hinged on its left. Positions are inferred; the chalk number is copied from the photo's door as a plain tally.

// The leaf's own layout in metres: the clear width between the side angles, the bars, and the plate seen between them.
const CLEAR = .855, BARS = [.08, .77, 1.22, 1.7, 2.28], BAR = .048
const PANELS = BARS.slice(1).map((top, i) => [BARS[i] + BAR / 2, top - BAR / 2])
const FOOT = PANELS[0][0], HEAD = PANELS[PANELS.length - 1][1], SKIN = .0255

// Thin plate buckles between its welds: a few shallow hollows and swells, dying away at every edge.
function dent(x: number, y: number) {
  const panel = PANELS.find(([low, high]) => y >= low && y <= high)
  if (!panel) return 0
  const edge = Math.min(1, (CLEAR / 2 - Math.abs(x)) / .08, (y - panel[0]) / .08, (panel[1] - y) / .08)
  const swell = .5 + .27 * Math.sin(x * 11 + y * 4.3) + .23 * Math.sin(y * 13.7 - x * 5.1 + 1.9)
  return Math.max(0, edge) * swell * .0036
}

// A sheet that follows the buckled plate, `lift` in front of it.
function onPlate(x: number, y: number, w: number, h: number, lift: number, material: T.Material) {
  const g = new T.PlaneGeometry(w, h, Math.ceil(w / .025), Math.ceil(h / .025)), at = g.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, dent(at.getX(i) + x, at.getY(i) + y) + lift)
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(x, y, SKIN)
  return m
}

function decal(o: T.Object3D, x: number, y: number, w: number, h: number, px: number, py: number, lift: number, draw: (c: CanvasRenderingContext2D) => void) {
  const material = new T.MeshStandardMaterial({ map: canvasMap(px, py, draw), transparent: true, alphaTest: .04, depthWrite: false, roughness: .95 })
  o.add(onPlate(x, y, w, h, lift, material))
}

// A chalk line through [x, y, ...]: grains scattered across its width, heavier at the sides, skipping on rust.
function chalk(c: CanvasRenderingContext2D, r: () => number, p: number[], wide: number) {
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], len = Math.hypot(dx, dy) || 1
    for (let n = 0; n < wide * len * .5; n++) {
      const t = r(), side = r() < .6 ? (r() < .5 ? -1 : 1) * (.2 + r() * .3) : (r() - .5) * .7
      c.fillStyle = 'rgba(218,218,206,' + (.25 + r() * .65) + ')'
      c.fillRect(p[i] + dx * t - dy / len * side * wide, p[i + 1] + dy * t + dx / len * side * wide, 1 + r() * 2, 1 + r() * 2)
    }
  }
}

// One ragged patch of fine flakes, in canvas pixels.
function crust(c: CanvasRenderingContext2D, q: () => number, x: number, y: number, R: number, tones: string[], n = R * 14) {
  for (let k = 0; k < n; k++) {
    const a = q() * 6.3, d = Math.sqrt(q()) * R * (1 + .6 * Math.sin(a * 3 + x) + .3 * Math.sin(a * 7 + y))
    c.fillStyle = tones[k % tones.length]
    c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * .75, 1 + q() * 2.4, 1 + q() * 2.8)
  }
}

const RUST = ['rgba(132,68,32,.7)', 'rgba(82,44,26,.75)', 'rgba(164,98,48,.45)', 'rgba(48,28,20,.6)']

// The whole plate's paint as one sheet: chalked old paint, chips to primer and rust, runs below every weld,
// street splash at the foot and bare steel where hands go round the lock. The second map holds its roughness.
function plateFinish() {
  const W = 512, H = 1288, sx = W / CLEAR, sy = H / (HEAD - FOOT)
  const px = (x: number) => (x + CLEAR / 2) * sx, py = (y: number) => (HEAD - y) * sy
  const rough: [number, number, number, number][] = []   // x, y, radius, grey: dark is smooth
  const map = canvasMap(W, H, c => {
    const q = random(4111)
    c.fillStyle = '#665e54'; c.fillRect(0, 0, W, H)
    // Broad fading: the old coat chalks pale in some places and holds its dark green-brown in others.
    for (let i = 0; i < 150; i++) {
      const x = q() * W, y = q() * H, R = 30 + q() * q() * 130, tone = ['132,124,108', '52,54,44', '104,82,64', '40,34,30'][i % 4]
      const g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(' + tone + ',' + (.12 + q() * .22) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = q() < .5 ? 'rgba(20,16,12,' + q() * .28 + ')' : 'rgba(176,166,146,' + q() * .16 + ')'
      c.fillRect(q() * W, q() * H, 1 + q() * 2, 1 + q() * 3)
    }
    // Rain tracks down the paint.
    for (let i = 0; i < 90; i++) {
      const x = q() * W, y = q() * H, long = 50 + q() * 260, g = c.createLinearGradient(0, y, 0, y + long)
      const tone = q() < .65 ? '24,18,14' : '150,140,120'
      g.addColorStop(0, 'rgba(' + tone + ',' + (.12 + q() * .22) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + q() * q() * 7, long)
    }
    // Chips: primer round the lip, rust inside, most of them low down.
    for (let i = 0; i < 90; i++) {
      const x = q() * W, y = i < 55 ? H - q() * q() * H * .45 : q() * H, R = 2 + q() * q() * q() * 24
      crust(c, q, x, y, R * 1.35, ['rgba(150,128,106,.8)', 'rgba(116,70,50,.7)'], R * 9)
      crust(c, q, x, y, R, RUST)
      rough.push([x, y, R, 250])
    }
    // Rust creeps out from every weld line and bleeds down from it.
    for (const [low, high] of PANELS) for (let i = 0; i < 60; i++) {
      const under = i < 34, x = q() * W, y = under ? py(high) + q() * q() * 20 : py(low) - q() * q() * 26, R = 1.5 + q() * q() * 9
      crust(c, q, x, y, R, RUST)
      rough.push([x, y, R, 250])
      if (under && q() < .45) {
        const long = 24 + q() * q() * 190, g = c.createLinearGradient(0, y, 0, y + long)
        g.addColorStop(0, 'rgba(126,66,30,.55)'); g.addColorStop(1, 'rgba(126,66,30,0)')
        c.fillStyle = g; c.fillRect(x, y, 1 + q() * 3.5, long)
      }
    }
    // Splash and silt off the lane, thickest at the foot with a tide line above it.
    for (let i = 0; i < 2400; i++) {
      const up = q() * q() * .38
      c.fillStyle = 'rgba(' + (i % 3 ? '112,96,72' : '44,34,24') + ',' + (.14 + q() * .4) * (1 - up) + ')'
      c.beginPath(); c.arc(q() * W, py(FOOT + up), .6 + q() * q() * 7 * (1 - up * 2), 0, 7); c.fill()
    }
    // Hands: a dark greasy cloud round the lock, steel rubbed bright beside it and key scratches.
    const hx = px(.34), hy = py(1.08)
    const greasy = c.createRadialGradient(hx, hy, 8, hx, hy, 120)
    greasy.addColorStop(0, 'rgba(26,18,12,.7)'); greasy.addColorStop(1, 'rgba(26,18,12,0)')
    c.fillStyle = greasy; c.fillRect(hx - 120, hy - 120, 240, 240)
    crust(c, q, hx - 18, hy + 38, 30, ['rgba(150,142,128,.35)', 'rgba(118,106,92,.3)'], 500)
    rough.push([hx - 18, hy + 38, 36, 90])
    c.lineWidth = 1
    for (let i = 0; i < 70; i++) {
      const near = i < 40, x = near ? hx + (q() - .5) * 90 : q() * W, y = near ? hy + q() * 90 : q() * H, a = q() * 6.3, long = 5 + q() * q() * 50
      c.strokeStyle = 'rgba(188,176,156,' + (.15 + q() * .4) + ')'
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * long * .5, y + Math.sin(a) * long * .5 + 3, x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
  })
  const gloss = canvasMap(W / 2, H / 2, c => {
    const q = random(4112)
    c.fillStyle = 'rgb(160,160,160)'; c.fillRect(0, 0, W / 2, H / 2)
    for (let i = 0; i < 2000; i++) { const v = 120 + q() * 100 | 0; c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.5)'; c.fillRect(q() * W / 2, q() * H / 2, 2 + q() * 8, 2 + q() * 14) }
    for (const [x, y, R, v] of rough) { c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.beginPath(); c.arc(x / 2, y / 2, R / 2, 0, 7); c.fill() }
  })
  gloss.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap: gloss, roughness: 1, bumpMap: map, bumpScale: .6, metalness: .2, envMapIntensity: .35 })
}

// Flat bar stock: rust-brown paint, the top arris rubbed through in broken stretches, scale along the lower one.
function barFinish() {
  const map = canvasMap(1024, 64, c => {
    const q = random(4113)
    c.fillStyle = '#655a50'; c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 5000; i++) { c.fillStyle = q() < .55 ? 'rgba(22,16,12,' + q() * .4 + ')' : 'rgba(156,138,116,' + q() * .25 + ')'; c.fillRect(q() * 1024, q() * 64, 1 + q() * 7, 1 + q() * 3) }
    for (let i = 0; i < 70; i++) crust(c, q, q() * 1024, i % 3 ? 52 + q() * 12 : q() * 64, 2 + q() * q() * 16, RUST)
    for (let i = 0; i < 46; i++) {
      const x = q() * 1024, long = 6 + q() * q() * 70
      for (let k = 0; k < long; k += 2) { c.fillStyle = 'rgba(160,146,126,' + (.2 + q() * .45) + ')'; c.fillRect(x + k, q() * q() * 9, 2 + q() * 2, 1 + q() * 3) }
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .66, bumpMap: map, bumpScale: .5, metalness: .25, envMapIntensity: .35 })
}

// A length of bar from z to z + deep, its arrises eased and its edges a little out of true.
function strip(o: T.Object3D, at: XYZ, long: number, wide: number, deep: number, upright: boolean, seed: number, material: T.Material) {
  const q = random(seed), b = .0018, n = Math.max(2, Math.round(long / .07))
  const side = (sign: number) => Array.from({ length: n + 1 }, (_, i) =>
    new T.Vector2(sign * ((long - b * 2) * (i / n - .5)), sign * (wide / 2 - b - (i && i < n ? q() * .0018 : 0))))
  const g = new T.ExtrudeGeometry(new T.Shape([...side(-1), ...side(1)]),
    { depth: deep - b * 2, bevelThickness: b, bevelSize: b, bevelSegments: 2 })
  const p = g.attributes.position, uv = g.attributes.uv, from = q()
  for (let i = 0; i < p.count; i++) uv.setXY(i, from + p.getX(i) / .9, (p.getY(i) + p.getZ(i)) / wide + .5)
  const m = new T.Mesh(g, material)
  m.position.set(at[0], at[1], at[2] + b)
  if (upright) m.rotation.z = Math.PI / 2
  o.add(m)
}

// A domed rivet head standing on a face at z.
function rivet(o: T.Object3D, x: number, y: number, z: number, material: T.Material) {
  const m = new T.Mesh(new T.SphereGeometry(.0085, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), material)
  m.rotation.x = Math.PI / 2
  m.scale.y = .7
  m.position.set(x, y, z)
  o.add(m)
}

// The poured step: its arrises worn round and knocked about, standing just in front of the frame.
function sill(o: T.Object3D, material: T.MeshStandardMaterial) {
  const w = 1.075, h = .09, d = .089, q = random(4114)
  const g = new T.BoxGeometry(w, h, d, 40, 5, 5), p = g.attributes.position, uv = g.attributes.uv
  const chips = Array.from({ length: 9 }, () => [(q() - .5) * w, .02 + q() * .045, .008 + q() * .016])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (y > h / 2 - .001 && z > d / 2 - .001) {
      let bite = .007 + .003 * Math.sin(x * 61) * Math.sin(x * 23 + 1)
      const inboard = Math.min(1, (w / 2 - Math.abs(x)) / .06)   // the two ends stay whole
      for (const [at, wide, deep] of chips) bite += deep * inboard * Math.max(0, 1 - Math.abs(x - at) / wide)
      p.setXYZ(i, x, y - bite, z - bite * .8)
    }
    uv.setXY(i, uv.getX(i) * w / .8, uv.getY(i) * h / .8)
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(.047, h / 2, .066 + d / 2)
  o.add(m)
}

export function plateDoor() {
  const o = new T.Group()
  const plate = plateFinish(), bar = barFinish()
  const angle = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#6a5e54', roughness: 1, envMapIntensity: .35 })
  angle.userData.grain = .6
  const jamb = painted('barecement', '#5c574d', .9)
  box(o, [0, 1.16, .012], [.94, 2.28, .024], angle)
  for (const [low, high] of PANELS) {
    const sheet = onPlate(0, (low + high) / 2, CLEAR, high - low, 0, plate), uv = sheet.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, (low + uv.getY(i) * (high - low) - FOOT) / (HEAD - FOOT))
    o.add(sheet)
  }
  for (const [i, x] of [-.45, .45].entries()) strip(o, [x, 1.16, .024], 2.28, .045, .021, true, 4120 + i, bar)
  for (const [i, y] of BARS.entries()) {
    strip(o, [0, y, .024], CLEAR, BAR, .02, false, 4130 + i, bar)
    for (let x = -.38; x < .4; x += .19) rivet(o, x, y - .002, .044, angle)
  }
  // The frame: two posts and the head between them, none sharing a face.
  for (const [x, w] of [[-.56, .16], [.53, .1]]) box(o, [x, 1.2, .032], [w, 2.4, .064], jamb)
  box(o, [0, 2.37, .032], [.96, .12, .064], jamb)
  // A round conduit and a thin cable run down the near post, clear of the step.
  rod(o, [-.56, .02, .09], [-.56, 2.56, .09], .024, angle)
  wire(o, Array.from({ length: 9 }, (_, i): XYZ => [-.505 + [0, .006, -.004, .002, -.007, .004, .007, -.003, 0][i], .02 + i * .2975, .0715]), .006, '#38332c')
  for (const y of [.62, 1.21, 1.8]) box(o, [-.505, y, .0725], [.026, .012, .016], angle)
  for (const y of [.45, 1.35, 2.1]) box(o, [-.56, y, .09], [.075, .03, .062], angle)
  // Three butt hinges: a strap on the leaf and a knuckle in three turns.
  for (const y of [.35, 1.45, 2]) {
    box(o, [-.444, y, .0468], [.024, .11, .003], angle)
    for (const k of [-1, 0, 1]) rod(o, [-.4645, y + k * .04 - .018, .0575], [-.4645, y + k * .04 + .018, .0575], .0115, angle, 12)
  }
  // Latch and hasp on the side away from the hinges, with a brass padlock through the staple.
  const steel = new T.MeshStandardMaterial({ color: '#7d776a', roughness: .5, metalness: .6 })
  box(o, [.34, 1.08, .0348], [.14, .05, .011], angle)
  for (const x of [.31, .37]) rod(o, [x, 1.08, .0403], [x, 1.08, .066], .007, steel)
  rod(o, [.31, 1.08, .066], [.37, 1.08, .066], .007, steel)
  for (const x of [.28, .4]) rivet(o, x, 1.08, .0403, angle)
  const brass = new T.MeshStandardMaterial({ color: '#8d7038', roughness: .48, metalness: .8 })
  const shackle = new T.Mesh(new T.TorusGeometry(.022, .006, 8, 18), brass)
  shackle.position.set(.34, 1.047, .068)
  const lock = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([
    new T.Vector2(-.026, .026), new T.Vector2(.026, .026), new T.Vector2(.029, -.012), new T.Vector2(.016, -.028),
    new T.Vector2(-.016, -.028), new T.Vector2(-.029, -.012)]), { depth: .02, bevelThickness: .004, bevelSize: .003, bevelSegments: 2 }), brass)
  lock.position.set(.34, .998, .06)
  o.add(shackle, lock)
  box(o, [.34, .987, .0848], [.005, .017, .0016], '#15110c')
  // A welded gusset stiffens each corner of the leaf.
  for (const [x, y, turn] of [[-.42, .11, 0], [.42, .11, 1], [.42, 2.25, 2], [-.42, 2.25, 3]]) {
    const gusset = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(.13, 0), new T.Vector2(0, .13)]), { depth: .005, bevelEnabled: false }), angle)
    gusset.position.set(x, y, .0452)
    gusset.rotation.z = turn * Math.PI / 2
    o.add(gusset)
    rivet(o, x + [1, -1, -1, 1][turn] * .032, y + [1, 1, -1, -1][turn] * .032, .0502, angle)
  }
  // A New Year wish on red paper across the head of the frame.
  const wish = pastedPaper(.5, .1, 4107, '#a8342a', c => {
    c.fillStyle = '#e8c56a'; c.font = 'bold 74px KaiTi,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'\u5b89\u5e73\u5165\u51fa'].forEach((ch, i) => c.fillText(ch, 74 + i * 122, 54))
  })
  wish.position.set(-.02, 2.37, .066)
  o.add(wish)
  // The collector's chalk: a flat number over two more, then months counted off in five-stroke characters.
  decal(o, -.27, 1.95, .26, .44, 520, 880, .0012, c => {
    const r = random(4101)
    const glyph: Record<string, number[][]> = {
      '0': [[30, 4, 8, 22, 4, 62, 16, 94, 40, 96, 52, 66, 52, 26, 30, 4]], '1': [[12, 22, 34, 4, 30, 96]], '2': [[8, 22, 26, 4, 48, 14, 46, 38, 6, 94, 54, 90]],
      '4': [[40, 4, 4, 66, 58, 62], [42, 34, 38, 98]], '6': [[42, 4, 14, 36, 6, 76, 24, 96, 48, 84, 44, 58, 24, 52, 10, 66]],
    }
    const write = (text: string, x: number, y: number, k: number) => [...text].forEach((ch, i) => { for (const line of glyph[ch]) chalk(c, r, line.map((v, n) => n % 2 ? y + v * k : x + (i * 68 + v) * k), 11) })
    write('2', 206, 40, 1.45)
    chalk(c, r, [110, 224, 250, 214, 400, 202], 10)
    write('46', 168, 262, 1.45)
    chalk(c, r, [106, 454, 260, 440, 410, 434], 10)
    write('104', 112, 490, 1.45)
  })
  decal(o, .05, 1.5, .42, .15, 840, 300, .0012, c => {
    const r = random(4102)
    // \u6b63 is one stroke a month: two filled and the third begun.
    const strokes = [[10, 22, 190, 12], [100, 20, 96, 250], [102, 130, 178, 124], [42, 140, 40, 250], [4, 258, 200, 244]]
    for (const [i, count] of [5, 5, 3].entries()) for (const [x0, y0, x1, y1] of strokes.slice(0, count))
      chalk(c, r, [40 + i * 270 + x0, 16 + y0, 40 + i * 270 + (x0 + x1) / 2 + (r() - .5) * 12, 16 + (y0 + y1) / 2 + (r() - .5) * 12, 40 + i * 270 + x1, 16 + y1], 9)
  })
  // What is left of a pasted notice: paste stains, a ragged fibrous remnant and two corners still stuck.
  decal(o, .24, 1.93, .24, .34, 480, 680, .0018, c => {
    const r = random(4103)
    const scrap = (pts: number[][], tone: string) => {
      const edge: number[][] = []
      pts.forEach(([x, y], i) => {
        const [nx, ny] = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(nx - x, ny - y) / 9)
        for (let k = 0; k < n; k++) edge.push([x + (nx - x) * k / n + (r() - .5) * 13, y + (ny - y) * k / n + (r() - .5) * 13])
      })
      const trace = (dx: number, dy: number) => { c.beginPath(); for (const [x, y] of edge) c.lineTo(x + dx, y + dy); c.closePath() }
      c.fillStyle = 'rgba(14,10,8,.5)'; trace(4, 6); c.fill()
      c.fillStyle = '#d2cab2'; trace(0, 0); c.fill()
      c.fillStyle = tone; trace(2, 3); c.fill()
      c.save(); trace(0, 0); c.clip()
      c.fillStyle = 'rgba(44,32,24,.6)'
      for (let y = 64; y < 620; y += 34) for (let x = 60; x < 420; x += 28) if (r() < .75) for (let k = 0; k < 4; k++) c.fillRect(x + r() * 14, y + r() * 16, 3 + r() * 12, 2 + r() * 3)
      for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(96,66,34,' + r() * .3 + ')'; c.fillRect(r() * 480, r() * 680, 2 + r() * 20, 2 + r() * 9) }
      c.restore()
    }
    for (let i = 0; i < 34; i++) { c.fillStyle = 'rgba(176,156,116,' + (.08 + r() * .2) + ')'; c.beginPath(); c.ellipse(60 + r() * 360, 60 + r() * 520, 8 + r() * 46, 6 + r() * 34, r() * 3, 0, 7); c.fill() }
    scrap([[60, 40], [390, 52], [352, 170], [420, 250], [300, 300], [318, 470], [210, 380], [150, 420], [132, 262], [48, 210]], '#b3ab93')
    scrap([[70, 560], [160, 600], [120, 640], [58, 636]], '#a8a08a')
    scrap([[350, 590], [420, 566], [428, 646], [372, 640]], '#aaa28c')
  })
  // No tube of its own: the barber's, next door, lights this step.
  const step = painted('barecement', '#827c70', .8)
  sill(o, step)
  // Its shadow line under the leaf, and the grit that gathers against the frame.
  const shade = new T.Mesh(new T.PlaneGeometry(.95, .05), new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1,
    map: canvasMap(256, 32, c => {
      const f = c.createLinearGradient(0, 0, 0, 32); f.addColorStop(0, 'rgba(8,6,4,.85)'); f.addColorStop(1, 'rgba(8,6,4,0)')
      c.fillStyle = f; c.fillRect(0, 0, 256, 32)
    }) }))
  shade.rotation.x = -Math.PI / 2
  shade.position.set(.01, .0905, .092)
  o.add(shade)
  const r = random(4106), grit = new T.DodecahedronGeometry(1), gravel = new T.MeshStandardMaterial({ color: '#4c463a', roughness: 1 })
  for (let i = 0; i < 90; i++) {
    const size = .002 + r() ** 3 * .007, crumb = new T.Mesh(grit, gravel)
    crumb.scale.set(size, size * .55, size * (.7 + r() * .5))
    crumb.position.set(-.47 + r() * .94, .0908 + size * .6, .077 + r() * r() * .04)
    crumb.rotation.y = r() * 6.3
    o.add(crumb)
  }
  return o
}
