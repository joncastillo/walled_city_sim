import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { wallShade } from '../opening-light'
import { selfLight } from '../self-light'
import { frontageDoor } from './door'
import { paintedMember, pasted, tiledWall, type Sheet } from './finish'
import { officeView } from './room'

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
  // The chop: red ink, unevenly taken, with the characters left pale.
  const chop = em * (1.7 + q() * .5), cx = W * (.08 + q() * .1), cy = H - chop - em
  c.fillStyle = 'rgba(160,36,24,.72)'; c.fillRect(cx, cy, chop, chop)
  c.fillStyle = 'rgba(232,214,190,.85)'; c.font = 'bold ' + chop * .42 + 'px ' + han
  ;[...'\u8857\u574a\u4e4b\u5370'].forEach((t, k) => c.fillText(t, cx + chop * (k < 2 ? .72 : .28), cy + chop * (k % 2 ? .72 : .28)))
  for (let k = 0; k < 24; k++) { c.fillStyle = 'rgba(228,218,196,.55)'; c.fillRect(cx + q() * chop, cy + q() * chop, 1 + q() * 2, 1) }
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
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
  }
  const member = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, s: number, grain = false) => {
    const part = paintedMember(w, h, d, color, seed + s, grain)
    part.position.set(x, y, z)
    o.add(part)
  }
  const flat = (color: string) => new T.MeshStandardMaterial({ color, roughness: .7 })
  // The tile bed is thin: a placement fits the whole front into a shallow depth, and a thick slab would use it up.
  o.add(tiledWall(wide, 2.1, -.02, .012, seed, (c, W, H) => {
    c.fillStyle = '#3a241c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + H * .14 + 'px ' + han
    ;[...name].forEach((t, i) => c.fillText(t, W * (compact ? .2 + i * .3 : .3 + i * .24), H * (compact ? .11 : .075)))
  }))
  const left = compact ? -.69 : -.98, right = compact ? .24 : .48, low = compact ? 1.04 : .76, high = compact ? 1.66 : 1.74, x = (left + right) / 2, w = right - left
  wallShade(o, w, high - low, { x, y: (low + high) / 2, z: -.0197, strength: .5 })
  // Old gloss paint on the ironwork, chipped to red lead and scale, rusting hardest at the welded foot.
  const coat = canvasMap(32, 512, c => {
    const q = random(seed + 41)
    c.fillStyle = compact ? '#6c6e62' : '#8c7a66'; c.fillRect(0, 0, 32, 512)
    for (let i = 0; i < 70; i++) {
      const x = q() * 32, y = i % 3 ? q() * 512 : 512 - q() * q() * 110, R = .6 + q() * q() * 5
      for (const [fill, k] of [['#8a4a30', 1.5], [i % 2 ? '#3c2214' : '#62381c', 1]] as const) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, R * k, R * k * (.7 + q()), 0, 0, 7); c.fill() }
    }
    const foot = c.createLinearGradient(0, 420, 0, 512); foot.addColorStop(0, 'rgba(84,42,18,0)'); foot.addColorStop(1, 'rgba(70,34,14,.9)')
    c.fillStyle = foot; c.fillRect(0, 420, 32, 92)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? 'rgba(14,12,8,.4)' : 'rgba(216,212,192,.25)'; c.fillRect(q() * 32, q() * 512, 1.5, 1 + q() * 6) }
  })
  const bars = new T.MeshStandardMaterial({ map: coat, bumpMap: coat, bumpScale: 1.5, roughness: .62, metalness: .25 })
  for (let at = left + .03; at < right; at += compact ? .058 : .066) { rod(o, [at, low, .03], [at + (r() - .5) * .006, high, .03], compact ? .0075 : .0105, '#8c7a66'); (o.children.at(-1) as T.Mesh).material = bars }
  for (const y of compact ? [low + .01, high - .01] : [low + .01, low + .5, high - .01]) slab(x, y, .042, w, compact ? .02 : .028, .016, bars)
  // Sill, head and posts meet: the posts are let a hair into both, so no two faces share a plane.
  const sillTop = low - .0083, headFoot = high + .0033
  for (const [i, at] of (compact ? [left, right] : [left, x, right]).entries()) member(at, (sillTop + headFoot) / 2, .025, .03, headFoot - sillTop, .08, '#8f806a', 50 + i, true)
  // Both are bedded back to the tiles, and stop short of the door's jamb.
  member(x, sillTop - .0225, .0256, w + .05, .045, .0888, '#aea48c', 54)
  member(x, headFoot + .0225, .0256, w + .05, .045, .0888, '#b0a690', 55)
  // A sliding timber sash stands just behind the ironwork, one half pushed over the other.
  for (const y of [low + .022, high - .022]) member(x, y, -.004, w, .026, .014, '#4a3a28', 56)
  for (const [at, z] of [[left + w * .36, -.001], [left + w * .41, -.008], [left + .014, -.004], [right - .014, -.004]]) member(at, (low + high) / 2, z, .022, high - low, .01, '#4a3a28', 57, true)
  // Years of kitchen smoke and dust on the panes, silted along the bottom and in the corners, with old wipe marks.
  const film = canvasMap(512, 256, c => {
    const q = random(seed + 45)
    c.fillStyle = 'rgba(52,46,30,.3)'; c.fillRect(0, 0, 512, 256)
    const silt = c.createLinearGradient(0, 130, 0, 256); silt.addColorStop(0, 'rgba(58,44,24,0)'); silt.addColorStop(1, 'rgba(58,44,24,.7)')
    c.fillStyle = silt; c.fillRect(0, 130, 512, 126)
    for (const [cx, cy] of [[0, 0], [512, 0], [0, 256], [512, 256], [200, 256]]) {
      const g = c.createRadialGradient(cx, cy, 4, cx, cy, 120); g.addColorStop(0, 'rgba(36,28,16,.65)'); g.addColorStop(1, 'rgba(36,28,16,0)')
      c.fillStyle = g; c.fillRect(0, 0, 512, 256)
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? 'rgba(40,32,18,.3)' : 'rgba(206,204,180,.14)'; c.fillRect(q() * 512, q() * 200, 1 + q() * 3, 14 + q() * 80) }
    c.strokeStyle = 'rgba(214,214,196,.12)'; c.lineWidth = 16; c.lineCap = 'round'
    for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(80 + q() * 350, 120 + q() * 80, 26 + q() * 40, 3.4 + q(), 5 + q()); c.stroke() }
    for (let i = 0; i < 2200; i++) { c.fillStyle = 'rgba(30,24,14,' + q() * .6 + ')'; c.fillRect(q() * 512, q() * 256, 1.5, 1.5) }
  })
  const pane = new T.Mesh(new T.PlaneGeometry(w, high - low), new T.MeshStandardMaterial({ map: film, transparent: true, depthWrite: false, roughness: .22 }))
  pane.position.set(x, (low + high) / 2, -.0108); o.add(pane)
  // Where a bar passes the sill its rust has washed over the lip and down the tiles.
  const runs = canvasMap(512, 128, c => {
    const q = random(seed + 43)
    for (let at = .03; at < w; at += compact ? .058 : .066) {
      const px = at / w * 512, long = 20 + q() * q() * 108, f = c.createLinearGradient(0, 0, 0, long)
      f.addColorStop(0, 'rgba(112,56,22,' + (.45 + q() * .4) + ')'); f.addColorStop(1, 'rgba(112,56,22,0)')
      c.fillStyle = f; c.fillRect(px - 2 - q() * 3, 0, 3 + q() * 7, long)
    }
  })
  const stain = new T.MeshStandardMaterial({ map: runs, transparent: true, depthWrite: false, roughness: .85 })
  for (const [y, z, h] of [[low - .03, .0705, .045], [low - .1, -.0193, .095]]) {
    const run = new T.Mesh(new T.PlaneGeometry(w, h), stain)
    run.position.set(x, y, z); o.add(run)
  }
  // Notices pasted under the sill, each later one lying over those before it.
  const notices: [number, number, number, number][] = [[-.83, .42, .2, .46], [-.6, .46, .22, .38], [-.3, .45, .3, .42], [.02, .5, .2, .3], [.31, .56, .2, .4]]
  const sheets: Sheet[] = notices.map(([nx, ny, nw, nh]) => ({ x: compact ? Math.max(nx * .68 - .1, nw / 2 - .68) : nx, y: ny, w: nw, h: nh, turn: (r() - .5) * .05 }))
  if (compact) {
    // Printed sheets crowd the tiles under the sill.
    for (let i = 0; i < 16; i++) {
      const nw = .07 + r() * .14, nh = .06 + r() * .16
      sheets.push({ x: Math.max(-.6 + r() * .74, nw / 2 - .68), y: .96 - nh / 2 - r() * r() * .46, w: nw, h: nh, turn: (r() - .5) * .14 })
    }
  }
  const card: Sheet = { x: .232, y: .88, w: .06, h: .2, turn: .02 }
  sheets.forEach((s, i) => {
    const z = i < 5 ? -.019 + i * .0003 : -.0174 + (i - 5) * .00025
    o.add(pasted(s, z, compact ? [...sheets.slice(i + 1), card] : sheets.slice(i + 1), low - .22, seed + 4 + i, (c, W, H, q) => notice(c, W, H, q, i < 5 ? i : i - 2)))
  })
  if (compact) {
    // A card with four red seals is stuck to the pier between window and door.
    o.add(pasted(card, -.0122, [], 0, seed + 60, (c, W, H, q) => {
      c.fillStyle = '#e4ddc8'; c.fillRect(0, 0, W, H)
      c.textAlign = 'center'; c.textBaseline = 'middle'
      for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(158,44,32,.85)'; c.fillRect(W * .32, H * (.05 + k * .11), W * .36, W * .36) }
      c.fillStyle = '#322820'; c.font = 'bold ' + W * .3 + 'px ' + han
      ;[...'\u8857\u574a\u798f\u5229\u6703'].forEach((t, k) => c.fillText(t, W / 2 + (q() - .5), H * (.54 + k * .095)))
    }))
    const rail = low + (high - low) * .51
    rod(o, [left, rail + (high - low) * .01, .0482], [right, rail - (high - low) * .01, .0482], .011, '#8d8a80', 8); (o.children.at(-1) as T.Mesh).material = bars
    // A weld bead where the rail is tacked to each upright.
    const bead = new T.SphereGeometry(.0085, 8, 6)
    for (let bx = left + .03; bx < right; bx += .058) {
      const weld = new T.Mesh(bead, bars)
      weld.position.set(bx, rail + (r() - .5) * .006, .039); weld.scale.set(1, .85 + r() * .4, .75); o.add(weld)
    }
  }
  const first = o.children.length
  frontageDoor(o, { x: .77 + shift, text: door, seed: seed + 12, paint: compact ? '#8b9180' : '#96998a', iron: bars })
  for (const part of o.children.slice(first)) part.name = 'door'
  // The compact front stands in deep shade: it carries a little light so it does not read as a hole.
  if (compact) selfLight(o, .045)
  // The office behind the glass, added last so it keeps its own tube light.
  const room = officeView(w, high - low, seed + 1)
  room.position.set(x, (low + high) / 2, -.014)
  o.add(room)
}
