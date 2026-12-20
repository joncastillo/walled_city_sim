import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow, wallShade } from '../opening-light'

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
    c.fillStyle = '#6a2a20'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 118px ' + han
    ;[...name].forEach((t, i) => c.fillText(t, W * (compact ? .22 + i * .28 : .3 + i * .24), H * .075))
  }, seed)
  slab(0, 1.05, -.06, wide, 2.1, .08, tiles)
  // The window: a dim room with pale shapes behind iron bars.
  const room = sheet(1.4, .9, (c, W, H, q) => {
    c.fillStyle = '#35332a'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 34; i++) { c.fillStyle = 'rgba(' + [ '190,178,146', '96,112,96', '14,12,8', '150,96,60' ][i % 4] + ',' + (.25 + q() * .5) + ')'; c.fillRect(q() * W, q() * H, 16 + q() * 80, 12 + q() * 90) }
  }, seed + 1)
  const left = compact ? -.66 : -.98, right = compact ? .2 : .48, low = .76, high = 1.74, x = (left + right) / 2, w = right - left
  slab(x, (low + high) / 2, -.018, w, high - low, .008, room)
  // the room inside, and the shadow of the reveal
  const lit = roomGlow(o, w, high - low, { x, y: (low + high) / 2, z: -.012, seed, tone: [176, 150, 96], lampAt: [.3, .3] })
  ;(lit.material as T.MeshStandardMaterial).transparent = true
  ;(lit.material as T.MeshStandardMaterial).opacity = .7
  wallShade(o, w, high - low, { x, y: (low + high) / 2, z: -.0195, strength: .5 })
  const bars = flat('#8c7a66')
  for (let at = left + .03; at < right; at += .066) { rod(o, [at, low, .03], [at + (r() - .5) * .006, high, .03], .0105, '#8c7a66'); (o.children.at(-1) as T.Mesh).material = bars }
  for (const y of [low + .01, low + .5, high - .01]) slab(x, y, .042, w, .028, .016, bars)
  for (const at of [left, x, right]) slab(at, (low + high) / 2, .025, .03, high - low, .08, flat('#9a8a76'))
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
  // The door: a grey-green leaf in a painted frame, its name written down it.
  const leaf = sheet(.34, 1.5, (c, W, H, q) => {
    c.fillStyle = '#76796a'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,40,30,.14)'; c.fillRect(q() * W, q() * H, 2 + q() * 9, 20 + q() * 90) }
    c.strokeStyle = 'rgba(36,34,26,.6)'; c.lineWidth = 3; c.strokeRect(12, 16, W - 24, H * .5); c.strokeRect(12, H * .57, W - 24, H * .39)
    c.fillStyle = '#35241c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 40px ' + han
    ;[...door].forEach((t, i) => c.fillText(t, W / 2, H * .1 + i * 46))
  }, seed + 12)
  const first = o.children.length
  slab(.77 + shift, .75, -.008, .32, 1.5, .02, leaf)
  for (const at of [.59, .95]) slab(at + shift, .78, .01, .045, 1.56, .05, flat('#8a8a76'))
  slab(.77 + shift, 1.56, .01, .41, .05, .05, flat('#8a8a76'))
  for (const part of o.children.slice(first)) part.name = 'door'
}
