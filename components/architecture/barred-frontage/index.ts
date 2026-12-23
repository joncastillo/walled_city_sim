import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow, wallShade } from '../opening-light'
import { selfLight } from '../self-light'

// A tiled frontage with a wide barred window, its name painted over it, pasted notices below and a narrow
// panelled door (P48, left). It faces +z, stands on y = 0; the whole front is 2 m wide and centred on x = 0.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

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
    c.fillStyle = '#35332a'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 34; i++) { c.fillStyle = 'rgba(' + [ '190,178,146', '96,112,96', '14,12,8', '150,96,60' ][i % 4] + ',' + (.25 + q() * .5) + ')'; c.fillRect(q() * W, q() * H, 16 + q() * 80, 12 + q() * 90) }
  }, seed + 1)
  const left = compact ? -.69 : -.98, right = compact ? .24 : .48, low = compact ? 1.04 : .76, high = compact ? 1.66 : 1.74, x = (left + right) / 2, w = right - left
  slab(x, (low + high) / 2, -.018, w, high - low, .008, room)
  // the room inside, and the shadow of the reveal
  const lit = roomGlow(o, w, high - low, { x, y: (low + high) / 2, z: -.012, seed, tone: [176, 150, 96], lampAt: [.3, .3] })
  ;(lit.material as T.MeshStandardMaterial).transparent = true
  ;(lit.material as T.MeshStandardMaterial).opacity = .7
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
    slab(compact ? nx * .68 - .1 : nx, ny, -.016, nw, nh, .002, sheet(nw, nh, (c, W, H, q) => {
      c.fillStyle = i % 2 ? '#e6e1d0' : '#ece8da'; c.fillRect(0, 0, W, H)
      c.fillStyle = 'rgba(60,44,36,.62)'
      for (let y = 14; y < H - 8; y += 8 + q() * 7) for (let u = 7; u < W - 9; u += 5 + q() * 8) if (q() > .42) c.fillRect(u, y + q() * 3, 2 + q() * 6, 1 + q() * 2)
      if (i === 4) { c.fillStyle = '#a02a20'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(14 + k * 17, 12, 6, 0, 7); c.fill() } }
    }, seed + 4 + i))
  })
  if (compact) {
    // Printed sheets crowd the tiles under the sill, with a row of red seals by the door.
    for (let i = 0; i < 16; i++) {
      const nw = .07 + r() * .14, nh = .06 + r() * .16
      slab(-.6 + r() * .74, .96 - nh / 2 - r() * r() * .46, -.0145 + i * .0001, nw, nh, .001, sheet(nw, nh, (c, W, H, q) => {
        c.fillStyle = i % 3 ? '#e4dece' : '#d8d2c2'; c.fillRect(0, 0, W, H)
        c.fillStyle = 'rgba(52,40,34,.75)'
        if (i % 4 === 0) { c.fillRect(W * .15, 4, W * .7, 9); c.fillStyle = 'rgba(150,50,36,.65)'; c.fillRect(W * .1, H - 8, W * .3, 5); c.fillStyle = 'rgba(52,40,34,.75)' }
        for (let y = 7; y < H - 5; y += 6 + q() * 5) for (let u = 4; u < W - 6; u += 4 + q() * 7) if (q() > .45) c.fillRect(u, y + q() * 2, 2 + q() * 6, 1 + q() * 2)
      }, seed + 30 + i))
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
