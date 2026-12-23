import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { stoneFinish, wornSill } from '../../props/worn-stone'

// A louvred iron door with a chalk-numbered middle panel, and the barred fixed screen beside it (P23).
// It faces +z, stands on y = 0; the door is centred on x = 0 and the screen lies to its left.
export type LouvreDoor = { height?: number, door?: number, screen?: number, seed?: number }

// Blue-green paint over iron, rust bleeding through in streaks.
function iron(seed: number, base: string, rust = 1, w = 256, h = 512, mark?: (c: CanvasRenderingContext2D) => void) {
  const map = canvasMap(w, h, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
      const x = r() * w, y = r() * h, R = 5 + r() * r() * w * .3, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(8,10,14,.45)', 'rgba(150,190,205,.2)', 'rgba(126,58,26,' + .45 * rust + ')'][i % 3]); g.addColorStop(1, 'rgba(40,40,40,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = i % 3 ? 'rgba(8,8,10,.3)' : 'rgba(140,66,28,' + r() * .5 * rust + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 4, 10 + r() * r() * h * .3) }
    for (let i = 0; i < w * h / 160; i++) { c.fillStyle = i % 2 ? 'rgba(6,6,8,.45)' : 'rgba(180,205,215,.2)'; c.fillRect(r() * w, r() * h, 1.5, 1.5) }
    // Rust islands with hard, ragged edges, cut from layered value noise, and paler paint lifting round them.
    const grid = Array.from({ length: 41 * 41 }, () => r())
    const noise = (x: number, y: number) => { const xi = Math.floor(x) % 40, yi = Math.floor(y) % 40, fx = x % 1, fy = y % 1, a = grid[yi * 41 + xi], b = grid[yi * 41 + xi + 1], d = grid[(yi + 1) * 41 + xi], e = grid[(yi + 1) * 41 + xi + 1]; return (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy }
    const px = c.getImageData(0, 0, w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = noise(x / 34, y / 58) * .62 + noise(x / 9, y / 13) * .26 + noise(x / 3, y / 3) * .12, i = (y * w + x) * 4
      const cut = .66 - .1 * rust * (y / h)
      if (n > cut) { const deep = Math.min(1, (n - cut) * 9); px.data[i] = 112 - deep * 52; px.data[i + 1] = 54 - deep * 28; px.data[i + 2] = 30 - deep * 14 }
      else if (n > cut - .025) { px.data[i] += 38; px.data[i + 1] += 46; px.data[i + 2] += 46 }
    }
    c.putImageData(px, 0, 0)
    mark?.(c)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .55, metalness: .35 })
}

// Chalk written fast on the paint, tilted a little.
function chalk(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, turn: number) {
  c.save(); c.translate(x, y); c.rotate(turn)
  c.font = size + 'px "Segoe Print", "Comic Sans MS", cursive'; c.textAlign = 'center'; c.fillStyle = 'rgba(226,230,224,.88)'
  c.fillText(text, 0, 0)
  c.restore()
}

export function louvreDoor(o: T.Object3D, { height = 2.45, door = .62, screen = .8, seed = 31 }: LouvreDoor = {}) {
  const r = random(seed)
  const slab = (at: [number, number, number], size: [number, number, number], finish: T.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(...size), finish)
    m.position.set(...at)
    o.add(m)
    return m
  }
  const frame = iron(seed, '#44667a', .6), slat = iron(seed + 1, '#5c8694', .15, 256, 64), dark = new T.MeshStandardMaterial({ color: '#07090b', roughness: 1 })
  // Door: stiles, rails, two banks of blades over a black backing and the chalked panel between them.
  slab([0, height / 2, -.05], [door, height, .02], dark)
  for (const s of [-1, 1]) slab([s * (door / 2 - .035), height / 2, 0], [.07, height, .07], frame)
  for (const y of [.05, .82, 1.6, height - .04]) slab([0, y, 0], [door, .09, .072], frame)
  for (const [from, to] of [[.11, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) {
      const blade = slab([(r() - .5) * .006, from + (i + .5) * (to - from) / n, .002], [door - .12, .088, .016], slat)
      blade.position.z = .024
      blade.rotation.set(-.62 + (r() - .5) * .14, 0, (r() - .5) * .02)
    }
  }
  slab([0, 1.21, -.008], [door - .12, .7, .03], iron(seed + 2, '#3a5868', .5, 256, 384, c => {
    chalk(c, 'B1/6A', 120, 90, 54, -.16); chalk(c, 'W5+68', 128, 270, 62, -1.35)
  }))
  box(o, [-door / 2 + .1, 1.28, .05], [.05, .12, .04], '#14161a')
  rod(o, [-door / 2 + .1, 1.24, .08], [-door / 2 + .19, 1.24, .08], .011, '#8a8f92')
  // The concrete post the door shuts against, and the screen beside it.
  const stone = stoneFinish('#8d8779', .85)
  slab([door / 2 + .13, height / 2 + .2, .02], [.19, height + .4, .16], stone)
  const left = -door / 2 - screen - .06, right = -door / 2 - .06
  slab([(left + right) / 2, height / 2, -.09], [screen, height, .02], dark)
  for (const x of [left, right]) slab([x, height / 2 + .12, .03], [.07, height + .24, .07], frame)
  for (let x = left + .09, i = 0; x < right - .05; x += .085, i++) rod(o, [x, .7, .005], [x + (r() - .5) * .012, height + .1, .005], i % 4 ? .012 : .022, i % 3 ? '#66757a' : '#8a5238')
  for (const y of [.72, 1.75, height + .05]) slab([(left + right) / 2, y, .03], [screen, .045, .03], frame)
  // A small shutter grid behind the bars, and the chalked plate under them.
  for (let y = 1.3; y < 2.1; y += .06) slab([right - .26, y, -.05], [.34, .022, .02], slat)
  slab([(left + right) / 2, .34, .02], [screen - .05, .68, .04], iron(seed + 4, '#3c5c70', .4, 320, 256, c => chalk(c, 'W6/17', 228, 92, 58, -.35)))
  rod(o, [left, .72, .08], [right, .93, .08], .02, '#1a2228')
  // An orange bloom runs down the jamb past the upper louvres.
  const bloom = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8, map: canvasMap(64, 512, c => {
    const q = random(seed + 61)
    for (let i = 0; i < 70; i++) { const x = 32 + (q() - .5) * 34, y = q() * q() * 470, R = 4 + q() * 20, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(140,66,32,.5)' : 'rgba(176,112,66,.35)'); g.addColorStop(1, 'rgba(120,50,20,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
  }) })
  const jamb = new T.Mesh(new T.PlaneGeometry(.1, 1.2), bloom); jamb.position.set(door / 2 - .02, height - .68, .042); o.add(jamb)
  // Rust blooms down the middle of the screen, and dirt and scraps gather at the threshold.
  rod(o, [left + .28, .76, .04], [left + .28, 1.45, .04], .026, '#4a2014')
  for (let i = 0; i < 90; i++) {
    const x = left + r() * (door / 2 + .2 - left), pale = i % 11 === 0
    const bit = box(o, [x, .012 + r() * .02, .07 + r() * r() * .05], [.012 + r() * .05, .006 + r() * .025, .012 + r() * .03], pale ? '#a9a690' : ['#1c1814', '#2e261e', '#453a2c'][i % 3])
    bit.rotation.set(r() * .5, r() * 3, r() * .5)
  }
  // Paint has rubbed to bright steel on the arrises and the lip of each blade, so the iron reads in the dim lane.
  const rubbed = new T.MeshStandardMaterial({ color: '#a9bab8', roughness: .32, metalness: .65 })
  const edge = (x: number, y: number, z: number, w: number, h: number) => slab([x, y, z], [w, h, .004], rubbed)
  for (const x of [-door / 2 + .004, -door / 2 + .066, door / 2 - .066, door / 2 - .004, left + .032, right + .032]) {
    for (let y = .1 + r() * .2; y < height - .2; y += .2 + r() * .45) edge(x, y, x < -door / 2 ? .068 : .037, .006, .05 + r() * .22)
  }
  for (const y of [.093, .863, 1.643]) for (let x = -door / 2 + .08; x < door / 2 - .1; x += .12 + r() * .1) edge(x + .04, y, .037, .03 + r() * .07, .006)
  for (const [from, to] of [[.11, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) {
      const y = from + (i + .5) * (to - from) / n, long = (door - .14) * (.35 + r() * .65)
      edge((r() - .5) * (door - .14 - long), y - .035, .05, long, .006)
    }
  }
  // Rivet heads at the joints, two butt hinges on the post side, and a hasp with its padlock.
  for (const y of [.05, .82, 1.6, height - .04]) for (const x of [-door / 2 + .035, -.09, .09, door / 2 - .035]) rod(o, [x, y, .034], [x, y, .046], .011, rubbed, 8)
  for (const y of [.42, height - .4]) {
    for (const k of [-1, 0, 1]) rod(o, [door / 2 + .004, y + k * .045 - .02, .045], [door / 2 + .004, y + k * .045 + .02, .045], .016, k ? '#6a7478' : '#8a5a40', 10)
    edge(door / 2 - .04, y, .039, .07, .09)
  }
  slab([-door / 2 + .02, 1.02, .042], [.14, .034, .008], rubbed)
  const shackle = new T.Mesh(new T.TorusGeometry(.022, .006, 8, 14, Math.PI), rubbed)
  shackle.position.set(-door / 2 + .065, 1.0, .055)
  o.add(shackle)
  slab([-door / 2 + .065, .965, .055], [.06, .07, .028], new T.MeshStandardMaterial({ color: '#b08a48', roughness: .38, metalness: .7 }))
  // A cast lintel over both leaves, and a granite sill worn hollow in the doorway.
  const span = door / 2 + .22 - (left - .035), mid = (door / 2 + .22 + left - .035) / 2
  const lintel = wornSill(span, .13, .15, seed + 5, stoneFinish('#948d7e', .85))
  lintel.position.set(mid, height + .1, .02)
  o.add(lintel)
  const sill = wornSill(door + .1, .07, .15, seed + 7, stoneFinish('#86817a', .6))
  sill.rotation.y = Math.PI
  sill.position.set(0, 0, .045)
  o.add(sill)
}
