import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow, wallShade } from '../opening-light'
import { selfLight } from '../self-light'

// A tiled frontage with a wide barred window, its name painted over it, pasted notices below and a narrow
// panelled door (P48, left). It faces +z, stands on y = 0; the whole front is 2 m wide and centred on x = 0.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

// What a neighbourhood association posts under its window. The wording is invented.
const heads = ['\u901a\u544a', '\u516c\u544a', '\u5553\u4e8b', '\u907a\u5931', '\u559c\u8a0a', '\u505c\u6c34\u901a\u77e5', '\u52df\u6350', '\u6703\u8b70']
const words = '\u5404\u4f4f\u6236\u8acb\u6ce8\u610f\u672c\u6703\u8b02\u65bc\u6708\u65e5\u4e0b\u5348\u4e8c\u6642\u8209\u884c\u8857\u574a\u5927\u6703\u656c\u8acb\u51fa\u5e2d\u82e5\u6709\u67e5\u8a62\u53ef\u5230\u8fa6\u4e8b\u8655\u9818\u53d6\u7c73\u7ce7\u9632\u706b\u6e05\u6f54\u8cbb\u7528\u4e09\u5143\u6b64\u4f48'

// One notice: paper tint, a heading across, the text in columns from the right and the association's chop.
function notice(c: CanvasRenderingContext2D, W: number, H: number, q: () => number, i: number) {
  c.fillStyle = ['#e6e0cc', '#ece9de', '#d8a89a', '#dcc98e', '#e4ddcb', '#c9d0c2'][i % 6]; c.fillRect(0, 0, W, H)
  const head = heads[i % heads.length], size = Math.min(W / (head.length + .6), H * .2)
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + size + 'px ' + han
  c.fillStyle = i % 3 ? '#211812' : '#8c2418'
  ;[...head].forEach((t, k) => c.fillText(t, W / 2 + (k - (head.length - 1) / 2) * size, size * .75))
  c.fillRect(W * .08, size * 1.4, W * .84, 1.5)
  const em = Math.max(6, Math.min(11, W / 8))
  c.fillStyle = 'rgba(34,24,18,.86)'; c.font = em + 'px ' + han
  for (let x = W - em; x > em * .6; x -= em * 1.3) {
    const end = H - em * (1 + q() * 3.5)
    for (let y = size * 1.4 + em; y < end; y += em * 1.08) c.fillText(words[Math.floor(q() * words.length)], x, y)
  }
  c.strokeStyle = 'rgba(164,38,26,.75)'; c.lineWidth = 2
  c.strokeRect(W * .1, H - em * 3, em * 2, em * 2)
  // Damp has crept up from the foot, and tape holds the corners.
  const damp = c.createLinearGradient(0, H * .6, 0, H); damp.addColorStop(0, 'rgba(120,92,48,0)'); damp.addColorStop(1, 'rgba(120,92,48,.45)')
  c.fillStyle = damp; c.fillRect(0, H * .6, W, H * .4)
  c.fillStyle = 'rgba(176,150,92,.6)'
  for (const [x, y] of [[0, 0], [W - 14, 0]]) c.fillRect(x, y, 14, 8)
}

export function barredFrontage(o: T.Object3D, { name = '大人街', door = '街坊人士請進', seed = 67, compact = false }: { name?: string, door?: string, seed?: number, compact?: boolean } = {}) {
  // Compact narrows the front to 1.4 m for a short stretch of wall; heights stay.
  const wide = compact ? 1.4 : 2, shift = compact ? -.3 : 0
  const r = random(seed)
  const sheet = (w: number, h: number, paint: (c: CanvasRenderingContext2D, W: number, H: number, q: () => number) => void, s: number) => {
    const map = canvasMap(Math.round(w * 400), Math.round(h * 400), c => {
      const q = random(s)
      paint(c, c.canvas.width, c.canvas.height, q)
      for (let i = 0; i < w * h * 900; i++) { c.fillStyle = q() < .5 ? 'rgba(96,74,48,.16)' : 'rgba(255,250,234,.2)'; c.fillRect(q() * c.canvas.width, q() * c.canvas.height, 1 + q() * 3, 1 + q() * 3) }
    })
    return new T.MeshStandardMaterial({ map, roughness: .7 })
  }
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
  }
  const flat = (color: string) => new T.MeshStandardMaterial({ color, roughness: .7 })
  const tiles = sheet(wide, 2.1, (c, W, H, q) => {
    c.fillStyle = '#ded7c4'; c.fillRect(0, 0, W, H)
    for (let y = 0; y < H; y += 24) for (let x = 0; x < W; x += 24) { c.fillStyle = 'rgba(' + (q() < .5 ? '255,252,238' : '150,136,108') + ',' + q() * .22 + ')'; c.fillRect(x, y, 23, 23) }
    c.strokeStyle = 'rgba(128,116,94,.4)'; c.lineWidth = 1.5
    for (let y = 0; y < H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
    for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke() }
    c.fillStyle = '#3a241c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 118px ' + han
    ;[...name].forEach((t, i) => c.fillText(t, W * (compact ? .2 + i * .3 : .3 + i * .24), H * (compact ? .11 : .075)))
  }, seed)
  slab(0, 1.05, -.06, wide, 2.1, .08, tiles)
  // The window: a dim room with pale shapes behind iron bars.
  const room = sheet(1.4, .9, (c, W, H, q) => {
    // The association's office by one tube: a red banner, framed certificates, a clock, shelves of files, a
    // desk and two round-backed chairs.
    const wall = c.createRadialGradient(W * .35, 0, 20, W * .4, H * .3, W * .8)
    wall.addColorStop(0, '#d2d6b8'); wall.addColorStop(.5, '#868c70'); wall.addColorStop(1, '#2e3024')
    c.fillStyle = wall; c.fillRect(0, 0, W, H)
    c.fillStyle = '#8c2a20'; c.fillRect(W * .06, H * .08, W * .5, H * .14)
    c.fillStyle = '#e0bc5c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + H * .1 + 'px ' + han
    ;[...'\u5b88\u671b\u76f8\u52a9'].forEach((t, i) => c.fillText(t, W * (.13 + i * .12), H * .15))
    for (let i = 0; i < 5; i++) { const x = W * (.06 + i * .11), y = H * (.28 + (i % 2) * .03); c.fillStyle = '#3c2614'; c.fillRect(x, y, W * .09, H * .17); c.fillStyle = '#d8d0b8'; c.fillRect(x + 4, y + 4, W * .09 - 8, H * .17 - 8); c.fillStyle = 'rgba(40,30,20,.6)'; for (let k = 0; k < 4; k++) c.fillRect(x + 10, y + 12 + k * 10, W * .09 - 22 - q() * 8, 3) }
    c.fillStyle = '#2a1c10'; c.beginPath(); c.arc(W * .68, H * .22, H * .1, 0, 7); c.fill(); c.fillStyle = '#e8e2cc'; c.beginPath(); c.arc(W * .68, H * .22, H * .08, 0, 7); c.fill()
    c.strokeStyle = '#141008'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * .68, H * .17); c.lineTo(W * .68, H * .22); c.lineTo(W * .715, H * .24); c.stroke()
    c.fillStyle = '#352414'; c.fillRect(W * .76, H * .08, W * .22, H * .8)
    for (let row = 0; row < 4; row++) for (let x = W * .775; x < W * .96; x += 9 + q() * 9) { c.fillStyle = ['#8a7a52', '#4c6458', '#9a5a40', '#b8ac88', '#3c4860'][Math.floor(q() * 5)]; c.fillRect(x, H * (.11 + row * .19) + q() * 8, 7 + q() * 7, H * .15) }
    c.fillStyle = '#4a2e18'; c.fillRect(W * .12, H * .68, W * .56, H * .05); c.fillRect(W * .15, H * .73, W * .04, H * .27); c.fillRect(W * .61, H * .73, W * .04, H * .27)
    c.fillStyle = '#d4ccb0'; for (let i = 0; i < 6; i++) c.fillRect(W * (.16 + q() * .42), H * (.64 + q() * .02), W * .07, H * .035)
    c.strokeStyle = '#24160c'; c.lineWidth = 9
    for (const x of [.08, .7]) { c.beginPath(); c.arc(W * x, H * .66, W * .055, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(W * x - W * .055, H * .66); c.lineTo(W * x - W * .05, H); c.moveTo(W * x + W * .055, H * .66); c.lineTo(W * x + W * .05, H); c.stroke() }
  }, seed + 1)
  Object.assign(room, { emissive: new T.Color('#ffffff'), emissiveMap: room.map, emissiveIntensity: .16 })
  const left = compact ? -.69 : -.98, right = compact ? .24 : .48, low = compact ? 1.04 : .76, high = compact ? 1.66 : 1.74, x = (left + right) / 2, w = right - left
  slab(x, (low + high) / 2, -.018, w, high - low, .008, room)
  // the room inside, and the shadow of the reveal
  const lit = roomGlow(o, w, high - low, { x, y: (low + high) / 2, z: -.012, seed, tone: [176, 150, 96], lampAt: [.3, .3] })
  ;(lit.material as T.MeshStandardMaterial).transparent = true
  ;(lit.material as T.MeshStandardMaterial).opacity = .18
  wallShade(o, w, high - low, { x, y: (low + high) / 2, z: -.0195, strength: .5 })
  const bars = flat(compact ? '#705a48' : '#8c7a66')
  for (let at = left + .03; at < right; at += compact ? .058 : .066) { rod(o, [at, low, .03], [at + (r() - .5) * .006, high, .03], compact ? .0075 : .0105, '#8c7a66'); (o.children.at(-1) as T.Mesh).material = bars }
  for (const y of compact ? [low + .01, high - .01] : [low + .01, low + .5, high - .01]) slab(x, y, .042, w, compact ? .02 : .028, .016, bars)
  for (const at of compact ? [right] : [left, x, right]) slab(at, (low + high) / 2, .025, .03, high - low, .08, flat('#9a8a76'))
  slab(x, low - .03, .04, w + .06, .045, .1, flat('#b8ae98'))
  slab(x, high + .025, .03, w + .06, .045, .1, flat('#bcb29c'))
  // Notices pasted under the sill.
  const notices: [number, number, number, number][] = [[-.83, .42, .2, .46], [-.6, .46, .22, .38], [-.3, .45, .3, .42], [.02, .5, .2, .3], [.31, .56, .2, .4]]
  notices.forEach(([nx, ny, nw, nh], i) => {
    slab(compact ? nx * .68 - .1 : nx, ny, -.016, nw, nh, .002, sheet(nw, nh, (c, W, H, q) => notice(c, W, H, q, i), seed + 4 + i))
  })
  if (compact) {
    // Printed sheets crowd the tiles under the sill, with a row of red seals by the door.
    for (let i = 0; i < 16; i++) {
      const nw = .07 + r() * .14, nh = .06 + r() * .16
      slab(-.6 + r() * .74, .96 - nh / 2 - r() * r() * .46, -.0145 + i * .0001, nw, nh, .001, sheet(nw, nh, (c, W, H, q) => notice(c, W, H, q, i + 3), seed + 30 + i))
    }
    // A card with four red seals is stuck to the pier between window and door.
    slab(.262, .88, .012, .06, .2, .004, flat('#e8e2d4'))
    for (let k = 0; k < 4; k++) slab(.262, .96 - k * .022, .016, .016, .016, .002, flat('#a0342a'))
    for (let k = 0; k < 5; k++) slab(.262, .86 - k * .02, .016, .035 + r() * .015, .005, .001, flat('#5a4a40'))
    rod(o, [left, low + (high - low) * .52, .056], [right, low + (high - low) * .5, .056], .011, '#8d8a80', 8)
    // Faded paint flakes off the bars.
    for (let k = 0; k < 60; k++) { const bx = left + .03 + Math.floor(r() * 16) * .058, y = low + .02 + r() * (high - low - .1); rod(o, [bx, y, .0392], [bx, y + .01 + r() * .05, .0392], .0022, k % 2 ? '#4a3a30' : '#b8ab98', 4) }
    // A tube lamp and clutter show between the bars.
    for (const [bx, by, bw] of [[-.52, 1.52, .2], [-.04, 1.46, .14]]) slab(bx, by, -.01, bw, .012, .004, new T.MeshBasicMaterial({ color: '#a8a898' }))
  }
  // The door: a grey-green leaf in a painted frame, its name written down it.
  const leaf = sheet(.34, 1.5, (c, W, H, q) => {
    c.fillStyle = compact ? '#8b9180' : '#96998a'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,40,30,.14)'; c.fillRect(q() * W, q() * H, 2 + q() * 9, 20 + q() * 90) }
    c.strokeStyle = 'rgba(36,34,26,.6)'; c.lineWidth = 3; c.strokeRect(12, 16, W - 24, H * .5); c.strokeRect(12, H * .57, W - 24, H * .39)
    // The welcome is brushed on a strip of red paper, faded and torn at the foot.
    const strip = door.length * 46 + 24
    c.fillStyle = '#b4534a'; c.fillRect(W * .24, H * .1 - 34, W * .52, strip)
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(214,190,160,.35)'; c.fillRect(W * .24 + q() * W * .46, H * .1 - 34 + q() * strip, 3 + q() * 12, 2 + q() * 22) }
    c.fillStyle = '#1c120e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 42px ' + han
    ;[...door].forEach((t, i) => c.fillText(t, W / 2, H * .1 + i * 46))
  }, seed + 12)
  // A little of its own light, so the lettering reads in the shaded lane.
  Object.assign(leaf, { emissive: new T.Color('#ffffff'), emissiveMap: leaf.map, emissiveIntensity: .035 })
  const first = o.children.length
  slab(.77 + shift, .75, -.008, .32, 1.5, .02, leaf)
  for (const at of [.59, .95]) slab(at + shift, .78, .01, .045, 1.56, .05, flat('#8a8a76'))
  slab(.77 + shift, 1.56, .01, .41, .05, .05, flat('#8a8a76'))
  // Beading round two panels, three hinges, a knob over its keyplate and a vent above the head.
  const cx = .77 + shift, bead = flat('#5a5f50'), iron = flat('#4a372a'), brass = new T.MeshStandardMaterial({ color: '#b08c48', metalness: .7, roughness: .38 })
  for (const [y0, y1] of [[.08, .6], [.67, 1.44]]) {
    for (const u of [-.13, .13]) slab(cx + u, (y0 + y1) / 2, .006, .014, y1 - y0, .012, bead)
    for (const y of [y0, y1]) slab(cx, y, .006, .274, .014, .012, bead)
  }
  for (const y of [.2, .76, 1.34]) {
    rod(o, [cx - .158, y - .05, .012], [cx - .158, y + .05, .012], .009, '#4a372a', 10); (o.children.at(-1) as T.Mesh).material = iron
  }
  slab(cx + .11, .78, .005, .036, .11, .006, brass)
  rod(o, [cx + .11, .81, .006], [cx + .11, .81, .045], .011, '#b08c48', 12); (o.children.at(-1) as T.Mesh).material = brass
  rod(o, [cx + .11, .81, .04], [cx + .11, .81, .064], .024, '#b08c48', 18); (o.children.at(-1) as T.Mesh).material = brass
  slab(cx + .11, .745, .0085, .006, .018, .002, iron)
  slab(cx, 1.69, -.012, .32, .2, .012, flat('#1d1a15'))
  for (let k = 0; k < 6; k++) slab(cx - .125 + k * .05, 1.69, .004, .012, .2, .012, bead)
  for (const y of [1.595, 1.8]) slab(cx, y, .012, .36, .026, .04, flat('#6e6e5e'))
  for (const part of o.children.slice(first)) part.name = 'door'
  // The compact front stands in deep shade: it carries a little light so it does not read as a hole.
  if (compact) selfLight(o, .045)
}
