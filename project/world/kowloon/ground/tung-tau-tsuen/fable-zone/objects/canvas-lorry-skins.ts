import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded } from './canvas-lorry-kit'

// Painted pictures for the canvas lorry. Every one is drawn in code. Colours are chosen, not copied: the lorry in
// the junction photograph is small and its paint cannot be read beyond a dark tilt over a light cab.
type Ctx = CanvasRenderingContext2D
export const BRUSH = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'

// The preview page does not load the sign font. Paint at once, and paint again if the font arrives later.
// One load is shared by every picture that asks.
let brush: Promise<unknown> | null = null
export function withBrush(map: T.Texture, redraw: () => void) {
  if (typeof document === 'undefined') return
  // fonts.check() says yes to a family it has never heard of, so look for the face itself.
  const has = () => [...document.fonts].some(face => face.family.replace(/"/g, '') === 'SignBrushEstate' && face.status === 'loaded')
  if (!brush && has()) return
  brush ??= new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load().then(face => document.fonts.add(face))
  brush.then(() => { redraw(); map.needsUpdate = true }).catch(() => { /* the device's own kai or serif face stands in */ })
}

// Speckle, chips and soft blotches over a flat colour.
function wear(c: Ctx, w: number, h: number, seed: number, dark: string, light: string, amount = 1) {
  const r = seeded(seed)
  for (let i = 0; i < 2600 * amount; i++) { c.fillStyle = r() < .6 ? dark : light; c.globalAlpha = .03 + r() * .09; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3) }
  for (let i = 0; i < 26 * amount; i++) {
    const x = r() * w, y = r() * h, rad = 14 + r() * 70, g = c.createRadialGradient(x, y, 1, x, y, rad)
    g.addColorStop(0, dark); g.addColorStop(1, 'rgba(0,0,0,0)')
    c.globalAlpha = .05 + r() * .1; c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  c.globalAlpha = 1
}

// A rust chip with a run of stain below it.
function rustChip(c: Ctx, x: number, y: number, size: number, run: number, r: () => number) {
  const g = c.createLinearGradient(0, y, 0, y + run)
  g.addColorStop(0, 'rgba(104,62,34,.4)'); g.addColorStop(1, 'rgba(104,62,34,0)')
  c.fillStyle = g; c.fillRect(x - size * .5, y, size, run)
  c.fillStyle = '#4e2c18'
  c.beginPath()
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, d = size * (.5 + r() * .6); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7) }
  c.fill()
  c.fillStyle = 'rgba(140,84,46,.7)'; c.fillRect(x - size * .3, y - size * .2, size * .5, size * .3)
}

function std(name: string, map: T.Texture, roughness: number, metalness = 0, more: T.MeshStandardMaterialParameters = {}) {
  return new T.MeshStandardMaterial({ name, map, roughness, metalness, ...more })
}
function relief(w: number, h: number, draw: (c: Ctx) => void) {
  const map = canvasMap(w, h, draw)
  map.colorSpace = T.NoColorSpace
  return map
}

// Cab paint, 1024 square. Top half: the two cab sides (left: the +z side; right: the -z side, laid mirrored so its
// lettering reads). Bottom half: the strip over the front, roof and back, its length along the picture.
// side(x, y) gives the pixel of a cab point so door lines and lettering sit where the geometry is.
export const cabBox = { x0: -2.92, x1: -1.22, y0: .5, y1: 2.2, strip: 4.6 }
function cabPaint() {
  const blue = '#86a9bd'
  const draw = (c: Ctx) => {
    const r = seeded(11)
    c.fillStyle = blue; c.fillRect(0, 0, 1024, 1024)
    // Sun-faded toward the top of each side and chalky on the roof.
    for (const x0 of [0, 512]) {
      const fade = c.createLinearGradient(0, 0, 0, 512)
      fade.addColorStop(0, 'rgba(226,236,238,.32)'); fade.addColorStop(.5, 'rgba(226,236,238,.06)'); fade.addColorStop(1, 'rgba(60,50,40,.0)')
      c.fillStyle = fade; c.fillRect(x0, 0, 512, 512)
    }
    wear(c, 1024, 1024, 12, 'rgba(40,52,60,1)', 'rgba(236,244,246,1)')
    for (let n = 0; n < 2; n++) {
      c.save()
      // Side n: pixel of the cab point (x, y).
      if (n) { c.translate(1024, 0); c.scale(-1, 1) }
      const px = (x: number) => (x - cabBox.x0) / (cabBox.x1 - cabBox.x0) * 512, py = (y: number) => 512 - (y - cabBox.y0) / (cabBox.y1 - cabBox.y0) * 512
      // The door: grime along its shut line, with a lighter lip where paint has worn on the edge.
      // The gap itself is cut in the geometry (canvas-lorry-cab.ts, DOOR): here only the dirt that gathers along it.
      const door: [number, number][] = [[-1.5, .5], [-1.5, 1.995], [-2.362, 1.995], [-2.7, 1.3], [-2.7, .5]]
      for (const [color, wide, off] of [['rgba(18,24,28,.28)', 6, 0], ['rgba(230,240,244,.3)', 1.4, 3]] as const) {
        c.strokeStyle = color; c.lineWidth = wide; c.lineJoin = 'round'
        c.beginPath(); door.forEach(([x, y], i) => i ? c.lineTo(px(x) + off, py(y) + off) : c.moveTo(px(x) + off, py(y) + off)); c.stroke()
      }
      // A pressed swage line along the waist.
      c.fillStyle = 'rgba(20,30,36,.35)'; c.fillRect(px(-2.74), py(1.12), px(-1.36) - px(-2.74), 2)
      c.fillStyle = 'rgba(240,248,250,.3)'; c.fillRect(px(-2.74), py(1.12) + 2, px(-1.36) - px(-2.74), 1.5)
      // Lettering reads the right way on both sides, so undo the mirror about the door's middle.
      const mid = px(-2.13)
      c.save()
      if (n) { c.translate(mid, 0); c.scale(-1, 1); c.translate(-mid, 0) }
      // Owner's name in white brush characters. Lorries of the time were lettered from the nose back, so the
      // name runs left to right on the kerb side and right to left on the off side. The name is invented.
      c.fillStyle = 'rgba(244,242,232,.94)'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '700 40px ' + BRUSH
      const name = '\u{69ae}\u{767c}\u{904b}\u{8f38}\u{516c}\u{53f8}'
      ;[...name].forEach((ch, i) => c.fillText(ch, mid + (n ? 2.5 - i : i - 2.5) * 41, py(1.26)))
      c.font = '700 19px sans-serif'
      c.fillText('WING FAT TRANSPORT CO.', mid, py(1.26) + 31)
      c.fillText('TEL: 3-826415', mid, py(1.26) + 50)
      // Stencilled weights, as the law asked of goods vehicles. The figures are invented.
      c.font = '700 11px sans-serif'; c.fillStyle = 'rgba(244,242,232,.85)'
      c.fillText('\u{8a31}\u{53ef}\u{7e3d}\u{91cd} GROSS 5.50 TONNES', mid, py(1.26) + 70)
      c.fillText('\u{8eca}\u{8f1b}\u{6de8}\u{91cd} TARE 2.35 TONNES', mid, py(1.26) + 83)
      c.restore()
      // Scuffs where boots and hands go, chips along the door bottom and arch, road dirt thrown up low down.
      for (let i = 0; i < 46; i++) { c.strokeStyle = 'rgba(30,36,40,' + (.08 + r() * .2) + ')'; c.lineWidth = .8 + r(); const x = px(-2.7 + r() * 1.2), y = py(.7 + r() * .5); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 30, y + (r() - .5) * 8); c.stroke() }
      // Rust starts where water sits: along the sill, round the arch lip and under the gutter.
      for (let i = 0; i < 16; i++) rustChip(c, px(-2.74 + r() * 1.36), py(.64 + r() * r() * .16), 1 + r() * 2.5, 4 + r() * 14, r)
      for (let i = 0; i < 12; i++) { const a = .5 + r() * 2.14; rustChip(c, px(-1.9 + Math.cos(a) * .53), py(.4 + Math.sin(a) * .53), 1 + r() * 2.2, 3 + r() * 8, r) }
      for (let i = 0; i < 4; i++) rustChip(c, px(-2.3 + r() * .8), py(2.0 + r() * .03), 1 + r() * 1.4, 14 + r() * 40, r)
      const mud = c.createLinearGradient(0, py(1.0), 0, py(.6))
      mud.addColorStop(0, 'rgba(92,78,58,0)'); mud.addColorStop(1, 'rgba(92,78,58,.7)')
      c.fillStyle = mud; c.fillRect(0, py(1.0), 512, py(.5) - py(1.0))
      c.restore()
    }
    // The strip: rain streaks from the roof down the front and back, dust on the roof, flies and dirt on the nose.
    for (let i = 0; i < 120; i++) {
      const y = 512 + r() * 512, x = r() * 1024, long = 30 + r() * 120
      const g = c.createLinearGradient(x, 0, x + long, 0)
      g.addColorStop(0, 'rgba(50,56,56,' + (.05 + r() * .16) + ')'); g.addColorStop(1, 'rgba(50,56,56,0)')
      c.fillStyle = g; c.fillRect(x, y, long, 1 + r() * 2.5)
    }
    for (let i = 0; i < 9; i++) rustChip(c, r() * 1024, 520 + r() * 500, 1 + r() * 2, 2, r)
  }
  const map = canvasMap(1024, 1024, draw, true)
  withBrush(map, () => draw((map.image as HTMLCanvasElement).getContext('2d')!))
  return std('lorry-cab', map, .5, .12, { side: T.DoubleSide })
}

// Body paint for the drop sides: a dark blue enamel, chipped to red oxide and rust, one repeat a metre.
function bodyPaint() {
  return std('lorry-body', canvasMap(512, 512, c => {
    const r = seeded(21)
    c.fillStyle = '#2d4a63'; c.fillRect(0, 0, 512, 512)
    wear(c, 512, 512, 22, 'rgba(14,22,30,1)', 'rgba(150,176,196,1)', 1.4)
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = r() * 512
      c.fillStyle = r() < .5 ? 'rgba(122,52,34,.8)' : 'rgba(86,96,102,.7)'
      c.fillRect(x, y, 2 + r() * 9, 1 + r() * 3)
    }
    for (let i = 0; i < 26; i++) rustChip(c, r() * 512, r() * 512, 2 + r() * 5, 20 + r() * 70, r)
    for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(190,200,206,' + (.1 + r() * .2) + ')'; c.lineWidth = .7; const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + r() * 60, y + (r() - .5) * 8); c.stroke() }
  }), .62, .15)
}

// The tilt, 1024 square: u along the lorry, v round the hoops from one skirt over the top to the other.
// Proofed cotton duck faded and streaked by rain, sewn in widths, with patches and a hem of eyelets. Folds are
// painted as light beside shade, since the cloth has no relief of its own beyond its weave.
// hoops and rails are where the frame rubs it from below, as shares of u and v.
function canvasCloth(hoops: number[], rails: number[]) {
  const draw = (c: Ctx) => {
    const r = seeded(31), W = 1024
    c.fillStyle = '#35462f'; c.fillRect(0, 0, W, W)
    // Bleached and dusty over the top (the middle of v), darker and greener in the skirts.
    const fade = c.createLinearGradient(0, 0, 0, W)
    for (const [at, a] of [[0, 0], [.2, .03], [.36, .3], [.5, .4], [.64, .3], [.8, .03], [1, 0]]) fade.addColorStop(at, 'rgba(172,172,138,' + a + ')')
    c.fillStyle = fade; c.fillRect(0, 0, W, W)
    wear(c, W, W, 32, 'rgba(14,22,12,1)', 'rgba(160,166,124,1)', 3)
    // A fold: a soft dark line with a lit edge beside it.
    const fold = (x0: number, y0: number, x1: number, y1: number, bend: number, wide: number, strength: number) => {
      // Three passes, widest and faintest first, give each line a soft edge.
      for (const [tone, off, a] of [['12,18,10', 0, .13], ['178,184,146', wide * 1.6, .07]] as const) for (const pass of [3.2, 2, 1]) {
        c.strokeStyle = 'rgba(' + tone + ',' + a * strength + ')'; c.lineWidth = wide * pass; c.lineCap = 'round'
        c.beginPath(); c.moveTo(x0 + off, y0); c.quadraticCurveTo((x0 + x1) / 2 + bend + off, (y0 + y1) / 2, x1 + off, y1); c.stroke()
      }
    }
    // Broad rain runs down both skirts from the shoulders, pale where proofing has washed out, dark where dirt ran.
    for (let i = 0; i < 150; i++) {
      const x = r() * W, low = r() < .5, y = low ? W * (.3 - r() * .14) : W * (.7 + r() * .14), long = 80 + r() * 240, wide = 3 + r() * 16
      const g = c.createLinearGradient(0, y, 0, y + (low ? -long : long)), tone = r() < .55 ? '16,24,14' : '170,172,140'
      g.addColorStop(0, 'rgba(' + tone + ',0)'); g.addColorStop(.25, 'rgba(' + tone + ',' + (.05 + r() * .1) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x, low ? y - long : y, wide, long)
    }
    // Tide marks where water pooled in the sags between the hoops.
    for (let i = 0; i < 18; i++) {
      c.strokeStyle = 'rgba(196,194,160,' + (.1 + r() * .16) + ')'; c.lineWidth = 1 + r() * 2
      c.beginPath(); c.ellipse(r() * W, W * (.38 + r() * .24), 24 + r() * 70, 10 + r() * 26, r() * .4, 0, 6.3); c.stroke()
    }
    // Worn pale along every hoop and rail, with dirt lodged beside the ridge.
    for (const u of hoops) { c.fillStyle = 'rgba(184,186,150,.26)'; c.fillRect(u * W - 4, W * .1, 8, W * .8); c.fillStyle = 'rgba(14,20,12,.24)'; c.fillRect(u * W + 5, W * .1, 5, W * .8); c.fillRect(u * W - 9, W * .1, 4, W * .8) }
    for (const v of rails) { c.fillStyle = 'rgba(184,186,150,.2)'; c.fillRect(0, v * W - 3, W, 6); c.fillStyle = 'rgba(14,20,12,.16)'; c.fillRect(0, v * W + 4, W, 4) }
    // Slack folds hanging in the skirts, and creases drawn up from every eyelet by the lacing.
    for (let i = 0; i < 30; i++) {
      const x = r() * W, low = r() < .5, y = low ? 30 + r() * 90 : W - 30 - r() * 90, long = 120 + r() * 220
      fold(x, y, x + (r() - .5) * 50, low ? y + long : y - long, (r() - .5) * 40, 3 + r() * 5, .6 + r() * .4)
    }
    for (let i = 0; i < 14; i++) for (const low of [true, false]) for (let n = 0; n < 2; n++) {
      const x = (i + .5) / 14 * W, y = low ? 14 : W - 14, long = 40 + r() * 80, lean = (n - .5) * (26 + r() * 30)
      fold(x, y, x + lean, low ? y + long : y - long, lean * .3, 2 + r() * 2, .8)
    }
    // Road dirt thrown up at the hems.
    for (const [y0, y1] of [[0, 150], [W, W - 150]]) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(98,86,62,.42)'); g.addColorStop(1, 'rgba(98,86,62,0)'); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, 150) }
    // Sewn seams between the widths of cloth: a lapped edge with two rows of stitches.
    for (let k = 1; k < 5; k++) {
      const x = k * W / 5 + (k % 2 ? 36 : -30)
      c.fillStyle = 'rgba(16,24,14,.36)'; c.fillRect(x - 5, 0, 10, W)
      c.fillStyle = 'rgba(190,196,160,.24)'; c.fillRect(x + 5, 0, 1.5, W)
      c.fillStyle = 'rgba(196,190,150,.5)'
      for (let y = 0; y < W; y += 5) { c.fillRect(x - 3.5, y, 1, 3); c.fillRect(x + 2.5, y, 1, 3) }
    }
    // Patches sewn over old tears, in newer and older cloth.
    for (const [x, y, w, h, tone] of [[330, 660, 66, 48, '#42573a'], [720, 250, 52, 70, '#283826'], [150, 800, 44, 36, '#4b5b3e'], [560, 420, 60, 40, '#5a6247']] as const) {
      c.fillStyle = 'rgba(10,14,8,.4)'; c.fillRect(x + 2, y + 2, w, h)
      c.fillStyle = tone; c.fillRect(x, y, w, h)
      c.strokeStyle = 'rgba(206,200,160,.6)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.strokeRect(x + 3, y + 3, w - 6, h - 6); c.setLineDash([])
    }
    // Hems along both skirts, with brass eyelets (14 along the tilt) weeping a little verdigris and rust.
    for (const y of [0, W - 22]) {
      c.fillStyle = 'rgba(18,26,16,.46)'; c.fillRect(0, y, W, 22)
      c.fillStyle = 'rgba(196,190,150,.45)'
      for (let x = 0; x < W; x += 5) c.fillRect(x, y ? y + 2 : 19, 3, 1)
      for (let i = 0; i < 14; i++) {
        const x = (i + .5) / 14 * W, cy = y + 11
        c.fillStyle = 'rgba(96,60,26,.3)'; c.fillRect(x - 2.5, y ? cy - 30 : cy, 5, 30)
        c.fillStyle = '#8f7a3c'; c.beginPath(); c.arc(x, cy, 5.5, 0, 6.3); c.fill()
        c.fillStyle = '#c9b468'; c.beginPath(); c.arc(x - 1, cy - 1, 3.6, 0, 6.3); c.fill()
        c.fillStyle = '#12140f'; c.beginPath(); c.arc(x, cy, 2.6, 0, 6.3); c.fill()
      }
    }
  }
  // The weave is a second, finer picture that repeats: about 1.2 mm a thread at this repeat.
  const weave = relief(256, 256, c => {
    const r = seeded(33)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) {
      const over = (x + y) / 4 % 2 < 1, v = Math.round(118 + r() * 20 + (over ? 34 : -30))
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
      c.fillRect(x, y, over ? 4 : 2, over ? 2 : 4)
    }
  })
  weave.repeat.set(26, 40)
  return std('lorry-canvas', canvasMap(1024, 1024, draw), .93, 0, { side: T.DoubleSide, bumpMap: weave, bumpScale: .35 })
}

// Tyre: 512 x 128, u round the wheel, v across from one bead over the tread to the other.
function tyre() {
  const draw = (c: Ctx, bump: boolean) => {
    const r = seeded(41)
    c.fillStyle = bump ? '#909090' : '#232323'; c.fillRect(0, 0, 512, 128)
    // The tread: a zigzag rib pattern between v .34 and .66.
    c.fillStyle = bump ? '#303030' : '#0e0e0e'
    for (let x = 0; x < 512; x += 16) for (const [y, lean] of [[46, 5], [58, -5], [70, 5], [82, -5]]) { c.save(); c.translate(x + 8, y); c.rotate(lean * .09); c.fillRect(-7, -1.5, 14, 3.4); c.restore() }
    for (const y of [52, 64, 76]) c.fillRect(0, y - 1.2, 512, 2.4)
    for (let x = 0; x < 512; x += 8) { c.fillRect(x, 36, 2.4, 7); c.fillRect(x + 4, 85, 2.4, 7) }
    // Side walls: rings and raised lettering blocks.
    for (const y of [10, 27, 101, 118]) { c.fillStyle = bump ? '#b8b8b8' : 'rgba(70,70,70,.5)'; c.fillRect(0, y, 512, 1.6) }
    c.fillStyle = bump ? '#c8c8c8' : 'rgba(64,64,64,.7)'; c.font = '700 11px sans-serif'; c.textBaseline = 'middle'
    for (const x of [30, 286]) { c.fillText('7.00-16  10 P.R.  NYLON', x, 19); c.save(); c.translate(x + 150, 110); c.scale(-1, -1); c.fillText('7.00-16  10 P.R.  NYLON', 0, 0); c.restore() }
    if (bump) return
    // Road dust in the tread and brown film on the walls.
    for (let i = 0; i < 1800; i++) { c.fillStyle = 'rgba(120,104,82,' + (.05 + r() * .13) + ')'; c.fillRect(r() * 512, r() * 128, 1 + r() * 4, 1 + r() * 2) }
    const dust = c.createLinearGradient(0, 0, 0, 128)
    for (const [at, a] of [[0, .1], [.3, .3], [.5, .12], [.7, .3], [1, .1]]) dust.addColorStop(at, 'rgba(112,98,78,' + a + ')')
    c.fillStyle = dust; c.fillRect(0, 0, 512, 128)
  }
  return std('lorry-tyre', canvasMap(512, 128, c => draw(c, false)), .92, 0, { bumpMap: relief(512, 128, c => draw(c, true)), bumpScale: 2.2 })
}

// Black chassis paint gone brown with road film and surface rust. One repeat is half a metre.
function chassis() {
  return std('lorry-chassis', canvasMap(256, 256, c => {
    const r = seeded(51)
    c.fillStyle = '#272523'; c.fillRect(0, 0, 256, 256)
    wear(c, 256, 256, 52, 'rgba(8,8,8,1)', 'rgba(130,110,84,1)', .8)
    // Rust as a thin brown bloom in wide soft patches with a few small scabs, under a grey film of road dust.
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = r() * 256, size = 14 + r() * 34, g = c.createRadialGradient(x, y, 1, x, y, size)
      g.addColorStop(0, 'rgba(96,58,34,' + (.1 + r() * .16) + ')'); g.addColorStop(1, 'rgba(96,58,34,0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(104,58,30,' + (.12 + r() * .2) + ')'; c.beginPath(); c.ellipse(r() * 256, r() * 256, .6 + r() * 2.4, .5 + r() * 1.6, r() * 3, 0, 6.3); c.fill() }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(128,120,104,' + (.03 + r() * .07) + ')'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2) }
  }), .85, .1, { side: T.DoubleSide })
}

// Bare and galvanised steel for hoops, mirror arms and fittings: grey, spangled, rust at the scratches.
function galv() {
  return std('lorry-steel', canvasMap(256, 256, c => {
    const r = seeded(61)
    c.fillStyle = '#878a86'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(200,204,200,.16)' : 'rgba(60,64,62,.16)'; c.beginPath(); c.ellipse(r() * 256, r() * 256, 2 + r() * 8, 1 + r() * 4, r() * 3, 0, 6.3); c.fill() }
    for (let i = 0; i < 50; i++) { c.fillStyle = 'rgba(122,64,30,' + (.15 + r() * .35) + ')'; c.fillRect(r() * 256, r() * 256, 1 + r() * 10, 1 + r() * 3) }
  }), .5, .55)
}

// Window glass, 512 square with see-through alpha. Left half: the windscreen, dusty outside the two wiper sweeps.
// Right half: a door window with a film of dust and finger marks.
function glass() {
  const map = canvasMap(512, 512, c => {
    const r = seeded(71)
    c.clearRect(0, 0, 512, 512)
    c.fillStyle = 'rgba(28,40,42,.34)'; c.fillRect(0, 0, 512, 512)
    c.fillStyle = 'rgba(150,140,116,.36)'; c.fillRect(0, 0, 256, 512)
    // Wiped arcs: clear the dust where the blades sweep. The screen is drawn lying on its side: u up, v across.
    c.globalCompositeOperation = 'destination-out'
    for (const cy of [150, 390]) { c.beginPath(); c.moveTo(12, cy); c.arc(12, cy, 205, -1.2, 1.2); c.closePath(); c.fillStyle = 'rgba(0,0,0,.62)'; c.fill() }
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = 'rgba(28,40,42,.3)'; c.fillRect(0, 0, 256, 512)
    for (const cy of [150, 390]) { c.strokeStyle = 'rgba(160,150,124,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(12, cy, 205, -1.2, 1.2); c.stroke() }
    for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(170,160,136,' + (.05 + r() * .12) + ')'; c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3) }
    const film = c.createLinearGradient(0, 0, 0, 512)
    film.addColorStop(0, 'rgba(150,140,116,.05)'); film.addColorStop(1, 'rgba(150,140,116,.3)')
    c.fillStyle = film; c.fillRect(256, 0, 256, 512)
    // A sky glint so the panes read as glass.
    const sky = c.createLinearGradient(0, 0, 512, 512)
    sky.addColorStop(.2, 'rgba(210,226,236,0)'); sky.addColorStop(.45, 'rgba(210,226,236,.16)'); sky.addColorStop(.55, 'rgba(210,226,236,0)')
    c.fillStyle = sky; c.fillRect(0, 0, 512, 512)
  })
  return std('lorry-glass', map, .12, .1, { transparent: true, depthWrite: false, side: T.DoubleSide })
}

// Small fittings share one 512 picture. Cells are [x, y, w, h] in pixels; cell() gives them as texture coordinates.
export const cells = {
  headlamp: [0, 0, 128, 128], amber: [128, 0, 64, 64], red: [192, 0, 64, 64], white: [128, 64, 64, 64], reflector: [192, 64, 64, 64],
  frontPlate: [256, 0, 256, 64], rearPlate: [256, 64, 256, 64], rim: [0, 128, 128, 128], vinyl: [128, 128, 128, 128], rope: [256, 128, 128, 64],
  mirror: [256, 192, 64, 64], chrome: [320, 192, 64, 64], dash: [384, 128, 128, 128], badge: [0, 256, 256, 64], grille: [0, 320, 256, 96], bumper: [256, 256, 256, 128],
  wood: [0, 416, 256, 96], sticker: [256, 384, 128, 128]
} satisfies Record<string, number[]>
export const cell = (name: keyof typeof cells, inset = 1.5) => {
  const [x, y, w, h] = cells[name]
  return [(x + inset) / 512, 1 - (y + h - inset) / 512, (x + w - inset) / 512, 1 - (y + inset) / 512]
}
function fittings() {
  return std('lorry-fittings', canvasMap(512, 512, c => {
    const r = seeded(81)
    const at = (name: keyof typeof cells, draw: (w: number, h: number) => void) => { const [x, y, w, h] = cells[name]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(w, h); c.restore() }
    at('headlamp', (w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2)
      g.addColorStop(0, '#f1f0e4'); g.addColorStop(.25, '#c9cdc6'); g.addColorStop(.8, '#9ea49f'); g.addColorStop(1, '#6f7472')
      c.fillStyle = g; c.fillRect(0, 0, w, h)
      // Fluted lens.
      for (let x = 4; x < w; x += 9) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(40,50,54,.2)'; c.fillRect(x + 4, 0, 2, h) }
      c.fillStyle = 'rgba(40,50,54,.18)'; c.fillRect(0, h * .52, w, 2)
      c.fillStyle = 'rgba(110,98,76,.2)'; c.fillRect(0, h * .6, w, h * .4)
    })
    const lens = (name: 'amber' | 'red' | 'white' | 'reflector', color: string) => at(name, (w, h) => {
      c.fillStyle = color; c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 5) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, y, 2, 2); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + 3, y + 3, 2, 2) }
      c.fillStyle = 'rgba(90,80,62,.22)'; c.fillRect(0, h * .55, w, h * .45)
    })
    lens('amber', '#c9781c'); lens('red', '#941f18'); lens('white', '#d6d6ca'); lens('reflector', '#b0251c')
    // Hong Kong plates: black on white at the front, black on yellow at the back. The number is invented.
    for (const [name, ground] of [['frontPlate', '#e9e7dc'], ['rearPlate', '#d9b62c']] as const) at(name, (w, h) => {
      c.fillStyle = ground; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#161616'; c.lineWidth = 3; c.strokeRect(3, 3, w - 6, h - 6)
      c.fillStyle = '#141414'; c.font = '700 50px "Arial Narrow", "DejaVu Sans Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText('DG 4827', w / 2, h / 2 + 3)
      for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(84,70,50,' + (.06 + r() * .16) + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3) }
      c.fillStyle = 'rgba(84,70,50,.22)'; c.fillRect(0, h * .7, w, h * .3)
    })
    at('rim', (w, h) => {
      c.fillStyle = '#b9b6a6'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? 'rgba(98,60,34,' + (.1 + r() * .3) + ')' : 'rgba(40,40,38,' + (.08 + r() * .2) + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 6, 1 + r() * 3) }
      c.fillStyle = 'rgba(70,58,44,.28)'; c.fillRect(0, 0, w, h)
    })
    at('vinyl', (w, h) => {
      c.fillStyle = '#5a4332'; c.fillRect(0, 0, w, h)
      for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(20,12,8,.5)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(190,150,110,.14)'; c.fillRect(x + 3, 0, 5, h) }
      for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(210,190,150,.35)'; c.lineWidth = 1; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 22, y + (r() - .5) * 22); c.stroke() }
    })
    at('rope', (w, h) => {
      c.fillStyle = '#a8946a'; c.fillRect(0, 0, w, h)
      for (let x = -h; x < w; x += 7) { c.strokeStyle = 'rgba(60,44,22,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * .6, 0); c.stroke(); c.strokeStyle = 'rgba(232,214,170,.4)'; c.beginPath(); c.moveTo(x + 3, h); c.lineTo(x + 3 + h * .6, 0); c.stroke() }
      c.fillStyle = 'rgba(60,48,30,.25)'; c.fillRect(0, 0, w, h)
    })
    at('mirror', (w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c4d2da'); g.addColorStop(.55, '#9aa6a6'); g.addColorStop(.6, '#5f605a'); g.addColorStop(1, '#3d3d39'); c.fillStyle = g; c.fillRect(0, 0, w, h) })
    at('chrome', (w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dfe3e2'); g.addColorStop(.5, '#8f9594'); g.addColorStop(.55, '#55595a'); g.addColorStop(1, '#a9adaa'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(110,70,40,.3)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2) } })
    at('dash', (w, h) => {
      c.fillStyle = '#1f1e1d'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(150,140,120,' + (.04 + r() * .08) + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1) }
    })
    at('badge', (w, h) => {
      c.fillStyle = '#15171a'; c.fillRect(0, 0, w, h)
      // The maker's name as cast letters on the grille bar. The make is a guess: the commonest light lorry of the time.
      c.fillStyle = '#cfd3d2'; c.font = '700 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('I S U Z U', w / 2, h / 2 + 2)
      for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(90,80,62,.25)'; c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2) }
    })
    at('grille', (w, h) => {
      c.fillStyle = '#17181a'; c.fillRect(0, 0, w, h)
      for (let y = 6; y < h; y += 12) { c.fillStyle = '#050505'; c.fillRect(6, y, w - 12, 6); c.fillStyle = 'rgba(160,166,168,.25)'; c.fillRect(6, y - 2, w - 12, 1.5) }
      for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(110,98,76,.22)'; c.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 2) }
    })
    at('bumper', (w, h) => {
      c.fillStyle = '#c9c8bd'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 300; i++) { c.fillStyle = r() < .4 ? 'rgba(104,56,28,' + (.12 + r() * .4) + ')' : 'rgba(40,40,38,' + (.06 + r() * .16) + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 9, 1 + r() * 3) }
      for (let i = 0; i < 9; i++) rustChip(c, r() * w, r() * h * .6, 2 + r() * 4, 10 + r() * 30, r)
      c.fillStyle = 'rgba(84,70,50,.3)'; c.fillRect(0, h * .65, w, h * .35)
    })
    at('wood', (w, h) => {
      c.fillStyle = '#75603f'; c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 2) { c.fillStyle = 'rgba(40,28,14,' + (.06 + r() * .2) + ')'; c.fillRect(0, y, w, 1) }
      for (let k = 1; k < 4; k++) { c.fillStyle = 'rgba(16,10,6,.85)'; c.fillRect(0, k * h / 4 - 1, w, 2.4) }
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(24,18,12,' + (.1 + r() * .25) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * 16, 2 + r() * 5, 0, 0, 6.3); c.fill() }
      for (let i = 0; i < 50; i++) { c.fillStyle = 'rgba(206,188,150,.25)'; c.fillRect(r() * w, r() * h, 3 + r() * 20, 1) }
    })
    at('sticker', (w, h) => {
      // The round licence disc and a square paper label inside the windscreen.
      c.fillStyle = '#1f1e1d'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#d9d4bf'; c.beginPath(); c.arc(40, 44, 34, 0, 6.3); c.fill()
      c.fillStyle = '#356a4a'; c.beginPath(); c.arc(40, 44, 27, 0, 6.3); c.fill()
      c.fillStyle = '#e8e4d2'; c.font = '700 20px sans-serif'; c.textAlign = 'center'; c.fillText('1989', 40, 50)
      c.fillStyle = '#d8d2bc'; c.fillRect(82, 12, 42, 60); c.fillStyle = '#7a2a22'; c.fillRect(86, 16, 34, 10)
    })
  }), .5, .1)
}

// A jute rice sack, 512 x 256: one face in each half. Its coarse weave is a small repeating relief.
// The mark and the miller's name are invented.
function sackCloth() {
  const draw = (c: Ctx) => {
    const r = seeded(91)
    c.fillStyle = '#b0986a'; c.fillRect(0, 0, 512, 256)
    for (let y = 0; y < 256; y += 2) for (let x = 0; x < 512; x += 2) {
      const over = (x + y) / 2 % 2 < 1, v = r()
      c.fillStyle = over ? 'rgba(236,214,160,' + (.06 + v * .16) + ')' : 'rgba(70,50,24,' + (.06 + v * .2) + ')'
      c.fillRect(x, y, 2, 2)
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(70,52,28,' + (.05 + r() * .1) + ')'; c.beginPath(); c.ellipse(r() * 512, r() * 256, 10 + r() * 40, 6 + r() * 20, r(), 0, 6.3); c.fill() }
    // Two blue stripes along the cloth and a red stencilled mark, the same on both faces.
    for (const x0 of [0, 256]) {
      c.fillStyle = 'rgba(40,62,110,.55)'; c.fillRect(x0, 104, 256, 6); c.fillRect(x0, 146, 256, 6)
      c.fillStyle = 'rgba(150,34,26,.78)'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.save(); c.translate(x0 + 128, 128); c.rotate(-Math.PI / 2)
      c.font = '700 54px ' + BRUSH; c.fillText('\u{9999}\u{7c73}', 0, -50)
      c.font = '700 26px ' + BRUSH; c.fillText('\u{6cf0}\u{8a18}\u{7c73}\u{884c}', 0, 52)
      c.font = '700 17px sans-serif'; c.fillText('50 KG NET', 0, 82)
      c.strokeStyle = 'rgba(150,34,26,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -50, 62, 0, 6.3); c.stroke()
      c.restore()
    }
    // Dirt rubbed into the ends and the belly from handling.
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(60,46,28,' + (.04 + r() * .08) + ')'; c.fillRect(r() * 512, r() * 256, 6 + r() * 30, 2 + r() * 5) }
  }
  const weave = relief(64, 64, c => {
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { const over = (x + y) / 8 % 2 < 1; c.fillStyle = over ? '#b4b4b4' : '#606060'; c.fillRect(x, y, 8, 8); c.fillStyle = over ? '#909090' : '#484848'; c.fillRect(over ? x : x + 6, over ? y + 6 : y, over ? 8 : 2, over ? 2 : 8) }
  })
  weave.repeat.set(40, 26)
  const map = canvasMap(512, 256, draw, true)
  withBrush(map, () => draw((map.image as HTMLCanvasElement).getContext('2d')!))
  return std('lorry-sack', map, .96, 0, { bumpMap: weave, bumpScale: .7 })
}

// Built once and shared by every lorry.
let made: ReturnType<typeof make> | null = null
function make() {
  return { cab: cabPaint(), body: bodyPaint(), canvas: canvasCloth([.0075, .2538, .5, .7462, .9925], [.335, .5, .665]), tyre: tyre(), chassis: chassis(), steel: galv(), glass: glass(), fittings: fittings(), sack: sackCloth() }
}
export const skins = () => made ??= make()

// A soft dark patch for the ground under a vehicle: see-through at its edge.
let shade: T.MeshBasicMaterial | null = null
export function groundShade() {
  return shade ??= new T.MeshBasicMaterial({ name: 'lorry-shade', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvasMap(128, 64, c => {
    c.clearRect(0, 0, 128, 64)
    c.save(); c.scale(2, 1)
    const g = c.createRadialGradient(32, 32, 6, 32, 32, 32)
    g.addColorStop(0, 'rgba(12,11,10,.72)'); g.addColorStop(.6, 'rgba(12,11,10,.5)'); g.addColorStop(1, 'rgba(12,11,10,0)')
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); c.restore()
  }) })
}
