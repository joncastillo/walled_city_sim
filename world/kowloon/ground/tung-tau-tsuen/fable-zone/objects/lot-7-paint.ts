import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// The painted surfaces every tenement front here shares. Each is drawn pale so a tint on the part gives its colour.
type Ctx = CanvasRenderingContext2D
export const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
const made = new Map<string, T.Material>()
const once = <M extends T.Material>(key: string, make: () => M) => (made.get(key) ?? made.set(key, make()).get(key)) as M

// A lettered picture is painted again once the brush face has arrived, so no board keeps a stand-in face.
let brush: Promise<unknown> | undefined
export function lettered(w: number, h: number, draw: (c: Ctx) => void) {
  const map = canvasMap(w, h, draw)
  const ready = [...document.fonts].some(f => f.family.replace(/"/g, '') === 'SignBrushEstate' && f.status === 'loaded')
  if (!ready) {
    brush ??= new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load().then(face => document.fonts.add(face))
    brush.then(() => {
      const image = map.image as HTMLCanvasElement
      if (!image.width) return
      const c = image.getContext('2d')!
      c.save(); c.scale(image.width / w, image.height / h); draw(c); c.restore()
      map.needsUpdate = true
    }, () => { /* the device's own kai or serif face stays */ })
  }
  return map
}

// Fine dirt and scratches over anything.
export function speckle(c: Ctx, w: number, h: number, seed: number, count: number, dark = .1, light = .06) {
  const r = random(seed)
  for (let i = 0; i < count; i++) {
    c.fillStyle = r() < .6 ? 'rgba(38,32,24,' + r() * dark + ')' : 'rgba(255,250,238,' + r() * light + ')'
    c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3)
  }
}

// Runs of dirty water, rust or lime down a surface from a line at y. Each is drawn three times so the picture
// repeats sideways without a seam.
export function streaks(c: Ctx, w: number, h: number, seed: number, count: number, color: string, y0: number, spread: number, long: number, strength = .3) {
  const r = random(seed)
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = y0 + r() * spread, len = long * (.2 + r() * .8), wide = 1.5 + r() * r() * 16, a = strength * (.3 + r() * .7)
    const run = c.createLinearGradient(0, y, 0, y + len)
    run.addColorStop(0, 'rgba(' + color + ',' + a + ')'); run.addColorStop(.5, 'rgba(' + color + ',' + a * .45 + ')'); run.addColorStop(1, 'rgba(' + color + ',0)')
    c.fillStyle = run
    for (const dx of [-w, 0, w]) c.fillRect(x + dx, y, wide, len)
  }
}

// Soft blotches: damp, patched render, old paint showing through.
export function blotch(c: Ctx, w: number, h: number, seed: number, count: number, size: number, alpha = .06) {
  const r = random(seed)
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, rad = size * (.3 + r()), dark = r() < .55
    for (const dx of [-w, 0, w]) {
      const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, rad)
      g.addColorStop(0, (dark ? 'rgba(52,46,36,' : 'rgba(255,252,240,') + alpha * (.5 + r()) + ')'); g.addColorStop(1, 'rgba(120,110,100,0)')
      c.fillStyle = g; c.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2)
    }
  }
}

// Weathered cement render: one storey of a 3.1 m front (3.1 m by 2.72 m). The top edge sits under the slab above,
// where the rain runs start; the foot holds splash dirt above the slab below.
export function render(seed = 1) {
  return once('render' + seed, () => {
    const S = 1024, r = random(seed * 977)
    const map = canvasMap(S, S, c => {
      c.fillStyle = '#d6d1c4'; c.fillRect(0, 0, S, S)
      blotch(c, S, S, seed + 1, 150, 190, .07)
      // Patches of newer render and old paint coats that did not reach the corners.
      for (let i = 0; i < 6; i++) {
        const x = r() * S, y = r() * S, w = 90 + r() * 320, h = 60 + r() * 260
        c.fillStyle = ['rgba(120,112,98,.2)', 'rgba(236,230,214,.2)', 'rgba(150,160,150,.14)'][i % 3]
        for (const dx of [-S, 0, S]) { c.fillRect(x + dx, y, w, h); c.fillRect(x + dx + 6, y + 5, w - 16, h - 9) }
      }
      speckle(c, S, S, seed + 2, 16000, .16, .1)
      streaks(c, S, S, seed + 3, 90, '34,36,30', 0, 30, 760, .34)
      streaks(c, S, S, seed + 4, 26, '232,228,214', 10, 500, 420, .3)
      streaks(c, S, S, seed + 5, 12, '128,66,28', 60, 700, 300, .42)
      // Dirty water off the window sill, 0.92 m above the floor, and a damp band under it.
      c.save(); c.beginPath(); c.rect(150, 670, 724, 354); c.clip()
      streaks(c, S, S, seed + 6, 46, '36,36,30', 676, 10, 330, .4)
      c.restore()
      // Hairline cracks.
      c.strokeStyle = 'rgba(40,36,30,.55)'; c.lineWidth = 1.2
      for (let i = 0; i < 7; i++) {
        let x = r() * S, y = r() * S
        c.beginPath(); c.moveTo(x, y)
        for (let j = 0; j < 14; j++) { x += (r() - .5) * 46; y += 14 + r() * 34; c.lineTo(x, y) }
        c.stroke()
      }
      // Soot and mould held under the slab above, splash dirt at the foot.
      const top = c.createLinearGradient(0, 0, 0, 150); top.addColorStop(0, 'rgba(30,32,26,.62)'); top.addColorStop(1, 'rgba(30,32,26,0)')
      c.fillStyle = top; c.fillRect(0, 0, S, 150)
      const foot = c.createLinearGradient(0, S - 120, 0, S); foot.addColorStop(0, 'rgba(44,38,28,0)'); foot.addColorStop(1, 'rgba(44,38,28,.5)')
      c.fillStyle = foot; c.fillRect(0, S - 120, S, 120)
    })
    const bump = canvasMap(256, 256, c => {
      c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256)
      const q = random(seed + 9)
      for (let i = 0; i < 5200; i++) { const v = Math.floor(q() * 255); c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.5)'; c.fillRect(q() * 256, q() * 256, 1 + q() * 2.5, 1 + q() * 2.5) }
    })
    bump.repeat.set(5, 4.4)
    return new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.1, roughness: .94, vertexColors: true })
  })
}

// A plain matt coat for wood, concrete, plastic and paper: pale grain to tint.
function grainMap(seed: number, rust: boolean, lines = 90) {
  return canvasMap(256, 256, c => {
    c.fillStyle = '#e4e1da'; c.fillRect(0, 0, 256, 256)
    blotch(c, 256, 256, seed, 40, 60, .09)
    speckle(c, 256, 256, seed + 1, 2600, .22, .12)
    const r = random(seed + 2)
    for (let i = 0; i < lines; i++) { c.fillStyle = 'rgba(40,34,26,' + (.03 + r() * .09) + ')'; c.fillRect(r() * 256, r() * 256, 20 + r() * 120, 1 + r() * 2) }
    if (!rust) return
    // Paint chipped to rust: clusters of small pits that have bled downward, never round spots.
    for (let i = 0; i < 16; i++) {
      const cx = r() * 256, cy = r() * 256, spread = 6 + r() * 30
      for (let j = 0; j < 40; j++) {
        const x = cx + (r() - .5) * spread * 2.4, y = cy + (r() - .5) * spread, s = .6 + r() * r() * 4
        c.fillStyle = 'rgba(' + (96 + r() * 50) + ',' + (46 + r() * 26) + ',22,' + (.35 + r() * .5) + ')'
        c.fillRect(x, y, s * 1.6, s)
        if (r() < .3) { c.fillStyle = 'rgba(126,64,26,.16)'; c.fillRect(x, y, s, 6 + r() * 26) }
      }
    }
    for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(112,54,24,' + (.12 + r() * .25) + ')'; c.fillRect(r() * 256, r() * 256, 30 + r() * 120, 1 + r() * 2) }
  })
}
export const matte = () => once('matte', () => new T.MeshStandardMaterial({ map: grainMap(31, false), roughness: .88, vertexColors: true }))
// Cloth and leaves are seen from both sides.
export const cloth = () => once('cloth', () => new T.MeshStandardMaterial({ map: grainMap(47, false, 0), roughness: .96, vertexColors: true, side: T.DoubleSide }))
// Painted iron gone to rust at the chips: cages, brackets, pipes, frames.
export const iron = () => once('iron', () => new T.MeshStandardMaterial({ map: grainMap(63, true), roughness: .62, metalness: .35, vertexColors: true }))
// Clear shop glass: a faint green film that takes the light.
// Its picture carries the sky caught across it and the dirt left in the corners by the cleaning cloth.
export const clearGlass = () => once('clear', () => new T.MeshStandardMaterial({ transparent: true, roughness: .06, metalness: .1, depthWrite: false, map: canvasMap(256, 256, c => {
  c.clearRect(0, 0, 256, 256)
  c.fillStyle = 'rgba(150,176,170,.16)'; c.fillRect(0, 0, 256, 256)
  const sky = c.createLinearGradient(0, 0, 256, 256)
  for (const [t, a] of [[0, .05], [.22, .34], [.3, .08], [.52, .05], [.6, .26], [.68, .04], [1, .12]]) sky.addColorStop(t, 'rgba(214,228,232,' + a + ')')
  c.fillStyle = sky; c.fillRect(0, 0, 256, 256)
  const dirt = c.createRadialGradient(128, 128, 90, 128, 128, 185); dirt.addColorStop(0, 'rgba(120,112,92,0)'); dirt.addColorStop(1, 'rgba(120,112,92,.5)')
  c.fillStyle = dirt; c.fillRect(0, 0, 256, 256)
  streaks(c, 256, 256, 41, 22, '200,196,176', 0, 60, 220, .2)
  speckle(c, 256, 256, 42, 500, .25, .3)
}) }))

// Small mosaic tile for shop piers and risers: 16 tiles to a 0.32 m repeat.
export const mosaic = () => once('mosaic', () => new T.MeshStandardMaterial({ roughness: .38, vertexColors: true, map: (() => {
  const map = canvasMap(256, 256, c => {
    const r = random(88)
    c.fillStyle = '#8f8b80'; c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const v = 214 + Math.floor(r() * 34), lost = r() < .012
      c.fillStyle = lost ? '#7c776b' : 'rgb(' + v + ',' + v + ',' + (v - 6) + ')'
      c.fillRect(x * 16 + 1.5, y * 16 + 1.5, 13, 13)
      if (!lost) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x * 16 + 2.5, y * 16 + 2.5, 11, 2) }
    }
    speckle(c, 256, 256, 89, 900, .2, .05)
  })
  return map
})() }))

// Window glass seen from the street, eight kinds in a 4 by 2 sheet: sky on dark rooms, curtains, paper, a lit room.
export const glazing = () => once('glazing', () => new T.MeshStandardMaterial({ roughness: .16, metalness: .25, map: canvasMap(1024, 512, c => {
  const r = random(505)
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 256
    c.save(); c.beginPath(); c.rect(x, y, 256, 256); c.clip(); c.translate(x, y)
    const sky = c.createLinearGradient(0, 0, 0, 256)
    sky.addColorStop(0, i === 5 ? '#a48a52' : '#5d6c72'); sky.addColorStop(.45, i === 5 ? '#7c6238' : '#2c3438'); sky.addColorStop(1, '#14181a')
    c.fillStyle = sky; c.fillRect(0, 0, 256, 256)
    if (i === 1 || i === 6) {
      // A drawn curtain in folds.
      const tone = i === 1 ? [176, 166, 138] : [132, 146, 156]
      for (let fx = 0; fx < 256; fx += 12) {
        const v = .62 + .38 * Math.sin(fx * .37 + i)
        c.fillStyle = 'rgba(' + tone.map(t => Math.floor(t * v)).join(',') + ',.82)'; c.fillRect(fx, 0, 12, 256)
      }
    }
    if (i === 2) { c.fillStyle = 'rgba(204,196,170,.8)'; c.fillRect(0, 0, 256, 150); c.fillStyle = 'rgba(60,60,58,.3)'; for (let l = 8; l < 150; l += 7) c.fillRect(8 + (l * 13) % 30, l, 200, 2) }
    if (i === 3) { c.fillStyle = 'rgba(132,84,76,.6)'; c.fillRect(0, 30, 256, 226); c.fillStyle = 'rgba(236,220,190,.5)'; for (let d = 0; d < 40; d++) c.fillRect(r() * 256, 30 + r() * 226, 7, 7) }
    if (i === 4) { c.fillStyle = 'rgba(214,214,204,.5)'; c.fillRect(0, 96, 256, 160) }
    if (i === 5) { c.fillStyle = 'rgba(255,236,170,.5)'; c.fillRect(30, 20, 196, 10); c.fillStyle = 'rgba(40,30,20,.6)'; c.fillRect(120, 110, 90, 146); c.fillRect(20, 170, 70, 86) }
    if (i === 7) { c.fillStyle = 'rgba(96,108,92,.55)'; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(30,40,30,.35)'; for (let l = 0; l < 256; l += 9) c.fillRect(0, l, 256, 2) }
    // A band of reflected sky and dirt gathered in the corners.
    const shine = c.createLinearGradient(0, 0, 256, 200); shine.addColorStop(0, 'rgba(196,214,222,.32)'); shine.addColorStop(.4, 'rgba(196,214,222,.05)'); shine.addColorStop(1, 'rgba(196,214,222,.16)')
    c.fillStyle = shine; c.fillRect(0, 0, 256, 256)
    const dirt = c.createRadialGradient(128, 110, 70, 128, 128, 190); dirt.addColorStop(0, 'rgba(70,62,48,0)'); dirt.addColorStop(1, 'rgba(70,62,48,.6)')
    c.fillStyle = dirt; c.fillRect(0, 0, 256, 256)
    streaks(c, 256, 256, 600 + i, 14, '186,180,160', 0, 40, 200, .25)
    c.restore()
  }
}) }))
// One of the eight kinds of glass.
export const pane = (i: number): [number, number, number, number] => {
  const x = (i % 4) / 4, y = Math.floor(i % 8 / 4) / 2
  return [x + .004, y + .008, x + .246, y + .492]
}

// Black or red brush characters across a board. Horizontal boards of the time read right to left.
export function brushLine(c: Ctx, text: string, x: number, y: number, w: number, size: number, ink: string, down = false) {
  const signs = [...text]
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + size + 'px ' + FONT
  signs.forEach((s, i) => {
    const t = (i + .5) / signs.length
    if (down) c.fillText(s, x, y + w * t)
    else c.fillText(s, x + w * (1 - t), y)
  })
}

// A painted board that has hung in the weather: off-white ground, rust from its fixings, rain dirt from the top.
export function boardGround(c: Ctx, x: number, y: number, w: number, h: number, seed: number, ground = '#e6e0d0') {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y)
  c.fillStyle = ground; c.fillRect(0, 0, w, h)
  blotch(c, w, h, seed, 30, 90, .07)
  speckle(c, w, h, seed + 1, w * h / 90, .16, .1)
  streaks(c, w, h, seed + 2, w / 14, '52,48,38', 0, 8, h * .9, .3)
  streaks(c, w, h, seed + 3, w / 60, '132,66,26', 0, 14, h * .8, .5)
  c.strokeStyle = 'rgba(50,44,34,.5)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3)
  c.restore()
}

// Shade that the front throws on itself, since the lot has no cast shadows of its own: a dark film laid a few
// millimetres off the wall. Three kinds on one sheet: a deep fall (dark along the top edge, fading downward), a
// light fall, and a pool (dark in the middle, fading to every side).
export const SHADE: Record<'fall' | 'soft' | 'pool', [number, number, number, number]> = { fall: [.004, 0, .329, 1], soft: [.337, 0, .663, 1], pool: [.671, 0, .996, 1] }
export const shadeFilm = () => once('shade', () => {
  const map = canvasMap(384, 128, c => {
    c.clearRect(0, 0, 384, 128)
    for (const [x, strength] of [[0, .74], [128, .4]]) {
      const g = c.createLinearGradient(0, 0, 0, 128)
      g.addColorStop(0, 'rgba(18,16,12,' + strength + ')'); g.addColorStop(.3, 'rgba(18,16,12,' + strength * .5 + ')'); g.addColorStop(1, 'rgba(18,16,12,0)')
      c.fillStyle = g; c.fillRect(x, 0, 128, 128)
      // The ends fade too, so a film never stops at a hard edge.
      c.globalCompositeOperation = 'destination-out'
      for (const [a, b] of [[x, x + 14], [x + 128, x + 114]]) { const e = c.createLinearGradient(a, 0, b, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = e; c.fillRect(Math.min(a, b), 0, 14, 128) }
      c.globalCompositeOperation = 'source-over'
    }
    const pool = c.createRadialGradient(320, 64, 6, 320, 64, 63)
    pool.addColorStop(0, 'rgba(18,16,12,.5)'); pool.addColorStop(.55, 'rgba(18,16,12,.3)'); pool.addColorStop(1, 'rgba(18,16,12,0)')
    c.fillStyle = pool; c.fillRect(256, 0, 128, 128)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
})
