// What stands and hangs round the walls: the folding screen, pedestal and bracket basins, the wired-glass windows
// with their half curtains, and the framed papers. Each has its back on z 0 (the screen is centred on it).
import * as T from 'three'
import { age, cloth, flat, material, Parts, texture, write, type XYZ } from '../../props/parts'
import { dull, enamel, glass, label, porcelain, rubber, rust, steel } from './finishes'
import { bottle, gauze } from './instruments'

// Unbleached cotton, limp and water stained, gathered on a rod at head and foot.
const cotton = (colour: string) => material('or-cotton' + colour, () => new T.MeshStandardMaterial({ color: colour, roughness: .96, side: T.DoubleSide, map: texture(512, 512, 83, (c, r, w, h) => {
  c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 3) { c.fillStyle = `rgba(70,60,40,${r() * .12})`; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) }
  const foot = c.createLinearGradient(0, h * .7, 0, h)
  foot.addColorStop(0, 'rgba(110,84,44,0)'); foot.addColorStop(1, 'rgba(110,84,44,.42)')
  c.fillStyle = foot; c.fillRect(0, h * .7, w, h * .3)
  for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(130,96,50,.28)'; c.lineWidth = 2; c.beginPath(); c.ellipse(r() * w, h * (.4 + r() * .6), 8 + r() * 30, 6 + r() * 18, r(), 0, 7); c.stroke() }
  age(c, r, w, h, .45)
}) }))

export function screen() {
  const p = new Parts()
  // Three leaves folded up like a concertina, as it is put away between patients.
  const hinges: [number, number][] = [[-.3, -.2], [-.1, .2], [.1, -.2], [.3, .2]]
  for (let i = 0; i < 3; i++) {
    const [x0, z0] = hinges[i], [x1, z1] = hinges[i + 1], wide = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0)
    const mid = (x0 + x1) / 2, deep = (z0 + z1) / 2
    for (const [x, z] of [[x0, z0], [x1, z1]]) {
      p.bar(enamel(), [x, .06, z], [x, 1.72, z], .013)
      p.ball(steel(), [.032, .032, .032], [x, 1.73, z], 10)
      p.add(rubber(), new T.TorusGeometry(.022, .01, 8, 16).rotateY(turn), [x, .032, z])
    }
    for (const y of [.28, 1.67]) p.bar(enamel(), [x0, y, z0], [x1, y, z1], .008)
    const sheet = cloth(wide - .045, 1.38, 5, .012)
    // Drawn in at both rods, full between them.
    const at = sheet.attributes.position
    for (let k = 0; k < at.count; k++) {
      const v = -at.getY(k) / 1.38
      at.setZ(k, at.getZ(k) * (.45 + .55 * Math.sin(Math.max(0, Math.min(1, v)) * Math.PI)))
    }
    sheet.computeVertexNormals()
    p.add(cotton(i === 1 ? '#d6d6c6' : '#cbcfc0'), sheet.rotateY(turn), [mid, 1.665, deep])
  }
  // A towel thrown over the end leaf.
  const [[ax, az], [bx, bz]] = hinges.slice(2), lean = -Math.atan2(bz - az, bx - ax)
  for (const [side, long, fold] of [[1, .42, .012], [-1, .2, .008]]) p.add(cotton('#b9a58c'), cloth(.2, long, 2, fold).rotateY(lean),
    [(ax + bx) / 2 + side * Math.sin(lean) * .022, 1.71, (az + bz) / 2 + side * Math.cos(lean) * .022])
  return p.group()
}

// A white porcelain bowl: rounded rectangle outside, hollow within, rim rolled.
function bowl(p: Parts, [x, y, z]: XYZ, w: number, d: number, deep: number) {
  const ring = (sx: number, sz: number, h: number) => Array.from({ length: 48 }, (_, i) => {
    const a = i / 48 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    // A superellipse: flat sides with round corners.
    return [x + Math.sign(c) * Math.abs(c) ** .5 * w / 2 * sx, y + h, z + Math.sign(s) * Math.abs(s) ** .5 * d / 2 * sz]
  })
  const rings = [ring(.05, .05, -deep - .045), ring(.55, .55, -deep - .04), ring(.93, .93, -deep * .35), ring(1, 1, 0), ring(.96, .95, .014), ring(.86, .82, .012), ring(.8, .74, -deep * .35), ring(.62, .55, -deep), ring(.08, .08, -deep - .008)]
  const points: number[] = [], uv: number[] = [], index: number[] = []
  for (const [k, row] of rings.entries()) for (let i = 0; i <= 48; i++) { points.push(...row[i % 48]); uv.push(i / 48 * 2, k / rings.length) }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < 48; i++) {
    const a = k * 49 + i, b = a + 1, c = a + 49, e = c + 1
    index.push(a, c, b, b, c, e)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  p.add(porcelain(), shape)
}
function tap(p: Parts, [x, y, z]: XYZ) {
  const brass = flat('#9a8350', .32, .8)
  p.add(brass, new T.CylinderGeometry(.022, .024, .012, 16).rotateX(Math.PI / 2), [x, y, z + .006])
  p.cord(brass, [[x, y, z], [x, y, z + .045], [x, y - .006, z + .075], [x, y - .035, z + .085]], .011)
  p.bar(brass, [x, y, z + .04], [x, y + .04, z + .04], .008)
  for (const a of [0, Math.PI / 2]) p.bar(brass, [x - Math.cos(a) * .028, y + .042, z + .04 - Math.sin(a) * .028], [x + Math.cos(a) * .028, y + .042, z + .04 + Math.sin(a) * .028], .0045)
  p.ball(porcelain(), [.016, .009, .016], [x, y + .048, z + .04], 8)
}

export function pedestalSink() {
  const p = new Parts(), rim = .82
  bowl(p, [0, rim, .235], .56, .42, .13)
  // Shelf behind the bowl, and the splashback.
  p.box(porcelain(), [.56, .03, .07], [0, rim, .03], .012)
  p.box(porcelain(), [.56, .17, .022], [0, rim + .09, .012], .01)
  for (const x of [-.15, .15]) tap(p, [x, rim + .08, .022])
  // Pedestal, waisted, with a moulded foot.
  p.turned(porcelain(), [[0, 0], [.125, 0], [.122, .035], [.085, .07], [.062, .2], [.058, .45], [.072, .6], [.1, .66], [0, .66]], [0, 0, .2], 28)
  // Drain, plug on its chain, soap, and the lead trap behind the pedestal.
  p.add(dull(), new T.CircleGeometry(.028, 20).rotateX(-Math.PI / 2), [0, rim - .132, .235])
  p.add(rubber(), new T.CircleGeometry(.014, 16).rotateX(-Math.PI / 2), [0, rim - .1305, .235])
  p.turned(rubber(), [[0, 0], [.022, 0], [.018, .012], [0, .012]], [.21, rim + .016, .05])
  for (let i = 0; i < 14; i++) p.ball(steel(), [.006, .006, .006], [.03 + i * .013, rim + .02 + Math.sin(i / 13 * Math.PI) * -.012 + (i > 9 ? 0 : -.004), .045 + Math.sin(i * .3) * .006], 6)
  p.box(flat('#b08a2c', .35), [.075, .026, .048], [-.215, rim + .029, .04], .012)
  p.cord(flat('#73766e', .55, .6), [[0, rim - .17, .23], [0, .45, .2], [0, .36, .1], [.02, .42, .06], [0, .5, .02], [0, .5, 0]], .022)
  // Where the taps have dripped for years.
  for (const x of [-.15, .15]) p.add(rust(), new T.PlaneGeometry(.008, .07), [x, rim + .045, .0238])
  return p.group()
}

// A small round basin on an iron bracket, its towel on a rail beside it.
export function bracketBasin() {
  const p = new Parts(), y = .93
  p.turned(enamel(), [[0, 0], [.09, .008], [.17, .07], [.195, .1], [.205, .102], [.19, .094], [.165, .078], [.085, .022], [0, .018]], [0, y - .1, .21], 36)
  p.add(flat('#25406a', .25), new T.TorusGeometry(.205, .005, 8, 48).rotateX(Math.PI / 2), [0, y + .002, .21])
  p.add(glass('#9db8ad', .5), new T.CircleGeometry(.155, 36).rotateX(-Math.PI / 2), [0, y - .035, .21])
  p.add(dull(), new T.TorusGeometry(.14, .009, 8, 32).rotateX(Math.PI / 2), [0, y - .05, .21])
  for (const x of [-.1, .1]) {
    p.cord(dull(), [[x, y - .05, .12], [x, y - .06, .02], [x, y - .2, .012]], .008)
    p.bar(dull(), [x, y - .19, .012], [x, y - .058, .1], .006)
    p.box(dull(), [.03, .06, .006], [x, y - .2, .004])
  }
  p.box(porcelain(), [.34, .22, .012], [0, y + .17, .006], .004)
  tap(p, [0, y + .16, .012])
  p.cord(flat('#73766e', .55, .6), [[0, y - .1, .21], [0, y - .22, .2], [0, y - .3, .08], [0, y - .3, 0]], .016)
  p.bar(steel(), [.28, y + .2, .06], [.46, y + .2, .06], .008)
  for (const x of [.28, .46]) p.bar(steel(), [x, y + .2, 0], [x, y + .2, .06], .006)
  p.add(cotton('#7f9cb0'), cloth(.13, .36, 2, .01), [.37, y + .205, .074])
  p.add(cotton('#7f9cb0'), cloth(.13, .18, 2, .008), [.37, y + .205, .046])
  return p.group()
}

// Reeded glass with its square wire mesh, lit dimly from the stair side.
const wired = () => material('or-wired', () => new T.MeshStandardMaterial({ roughness: .22, metalness: .1, emissive: '#26302c', map: texture(256, 320, 89, (c, r, w, h) => {
  c.fillStyle = '#7d928c'; c.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 9) { c.fillStyle = 'rgba(230,240,230,.2)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(20,34,30,.18)'; c.fillRect(x + 5, 0, 3, h) }
  c.strokeStyle = 'rgba(32,38,34,.5)'; c.lineWidth = 1.5
  for (let k = -h; k < w + h; k += 26) {
    c.beginPath(); c.moveTo(k, 0); c.lineTo(k + h, h); c.stroke()
    c.beginPath(); c.moveTo(k, 0); c.lineTo(k - h, h); c.stroke()
  }
  age(c, r, w, h, 1.2)
}) }))

// A casement high on the wall with a half curtain on a wire, and above it the shelf of stored dressings.
export function window(shelf: boolean) {
  const p = new Parts(), low = 1.2, high = 1.88, half = .42
  const wood = flat('#4d5f52', .5)
  p.add(wired(), new T.PlaneGeometry(half * 2 - .06, high - low - .06), [0, (low + high) / 2, .008])
  for (const x of [-half, 0, half]) p.box(wood, [x ? .05 : .045, high - low, .045], [x, (low + high) / 2, .024])
  for (const y of [low, high]) p.box(wood, [half * 2 + .05, .05, .045], [0, y, .024])
  p.box(wood, [half * 2 + .12, .03, .08], [0, low - .035, .04], .008)
  for (const x of [-.07, .07]) {
    p.box(flat('#8d7538', .4, .75), [.014, .07, .008], [x, 1.52, .05])
    p.add(flat('#8d7538', .4, .75), new T.TorusGeometry(.016, .004, 6, 16), [x, 1.5, .058])
  }
  p.bar(steel(), [-half - .03, 1.91, .07], [half + .03, 1.91, .07], .0035)
  p.add(cotton('#7e9a8c'), cloth(.46, .56, 6, .018), [-.2, 1.9, .075])
  for (let i = 0; i < 7; i++) p.add(steel(), new T.TorusGeometry(.011, .0022, 5, 14).rotateY(Math.PI / 2), [-.42 + i * .073, 1.906, .072])
  if (shelf) {
    p.box(flat('#6e4a30', .6), [.98, .025, .22], [0, 2.02, .11])
    for (const x of [-.4, .4]) { p.box(dull(), [.018, .14, .006], [x, 1.945, .004]); p.bar(dull(), [x, 1.89, .006], [x, 2.008, .18], .006) }
    const stack: [number, number, number, number, string][] = [[-.34, .2, .13, .15, '紗布'], [-.12, .18, .17, .14, '脫脂棉'], [-.33, .17, .09, .13, '針筒'], [.14, .26, .09, .18, '繃帶'], [.13, .24, .07, .17, '手套']]
    let under: Record<number, number> = {}
    for (const [x, w, h, d, words] of stack) {
      const column = Math.round(x * 3), y = under[column] ?? 2.0325
      under[column] = y + h
      p.box(flat(words.length > 2 ? '#c9c2a8' : '#b89a6a', .9), [w, h, d], [x, y + h / 2, .11], .006)
      p.add(label(words, '#8e2a20'), new T.PlaneGeometry(w * .7, h * .62), [x, y + h / 2, .11 + d / 2 + .001])
    }
    gauze(p, [.38, 2.033, .11], 8, .15)
    under = {}
  }
  return p.group()
}

// Framed papers as a practitioner without a licence hangs to look like one with: a certificate, the two boards of
// thanks from patients, and a small glazed cupboard of phials. The words are invented.
export function frames() {
  const p = new Parts()
  const board = (words: string) => material('or-thanks' + words, () => new T.MeshStandardMaterial({ roughness: .3, map: texture(100, 420, words.charCodeAt(0), (c, r, w, h) => {
    c.fillStyle = '#7c1a12'; c.fillRect(0, 0, w, h)
    write(c, words, 56, 60, 56, 82)
    c.font = '14px "Noto Serif CJK TC", serif'; c.fillStyle = '#e9c25e'; c.textAlign = 'center'
    ;[...'病人陳氏敬贈'].forEach((ch, i) => c.fillText(ch, 15, 250 + i * 24))
    age(c, r, w, h)
  }) }))
  for (const [x, words] of [[-.09, '妙手回春'], [.09, '仁心仁術']] as const) {
    p.box(flat('#b08d42', .4, .6), [.12, .46, .022], [x, 1.53, .012])
    p.add(board(words), new T.PlaneGeometry(.095, .435), [x, 1.53, .0245])
    p.cord(flat('#2a2620'), [[x - .045, 1.76, .02], [x, 1.82, .012], [x + .045, 1.76, .02]], .0018)
    p.ball(rust(), [.014, .014, .02], [x, 1.822, .012], 8)
  }
  const paper = material('or-certificate', () => new T.MeshStandardMaterial({ roughness: .5, map: texture(360, 270, 97, (c, r, w, h) => {
    c.fillStyle = '#e4dabb'; c.fillRect(0, 0, w, h)
    c.strokeStyle = '#8a6a30'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 2; c.strokeRect(22, 22, w - 44, h - 44)
    write(c, '畢業證書', w / 2 - 87, 56, 40, 58, false, '#2a1c12')
    c.fillStyle = 'rgba(40,28,16,.75)'
    for (let x = w - 70; x > 70; x -= 24) for (let y = 96; y < 210; y += 13) if (r() < .85) c.fillRect(x, y, 9, 8)
    c.strokeStyle = 'rgba(170,30,20,.8)'; c.lineWidth = 5; c.strokeRect(48, 180, 48, 48)
    write(c, '醫', 72, 204, 32, 0, true, '#a5241a')
    age(c, r, w, h, .7)
  }) }))
  p.box(flat('#3e2114', .4), [.32, .25, .022], [.4, 1.9, .012])
  p.add(paper, new T.PlaneGeometry(.285, .215), [.4, 1.9, .0245])
  p.add(glass('#dfe8e4', .12), new T.PlaneGeometry(.285, .215), [.4, 1.9, .027])

  const wood = flat('#d5d2c2', .45)
  p.box(wood, [.44, .34, .012], [-.48, 1.92, .006])
  for (const x of [-.7, -.26]) p.box(wood, [.022, .34, .14], [x, 1.92, .07])
  for (const y of [1.75, 1.905, 2.09]) p.box(wood, [.462, .018, .15], [-.48, y, .075])
  for (const [y, first] of [[1.759, 0], [1.914, 3]] as const) for (let i = 0; i < 6; i++) {
    const x = -.66 + i * .072
    if ((i + first) % 5 === 4) p.box(flat('#b89a6a', .9), [.05, .075, .08], [x, y + .038, .075])
    else bottle(p, [x, y, .075], ['藥水', '針劑', '藥丸'][(i + first) % 3], .022 + (i % 3) * .004, .09 + ((i * 7 + first) % 4) * .012, ['#5a2e0c', '#a9c4b8', '#38562e'][(i + first) % 3])
  }
  for (const x of [-.59, -.37]) {
    p.add(glass('#dfe8e4', .14), new T.PlaneGeometry(.205, .32), [x, 1.92, .148])
    for (const dx of [-.103, .103]) p.box(wood, [.016, .34, .012], [x + dx, 1.92, .15])
    for (const y of [1.757, 2.083]) p.box(wood, [.22, .016, .012], [x, y, .15])
    p.ball(dull(), [.016, .016, .016], [x + (x < -.48 ? .08 : -.08), 1.92, .162], 8)
  }
  return p.group()
}
