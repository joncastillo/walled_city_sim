import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'

// An old timber or steel casement on a wall: frame, muntins, dim glass and a concrete sill. One leaf may stand
// open, and loose sticks or laths may cross it. Origin at the middle of the opening on the wall face; faces +z.
export type FramedWindow = {
  width: number, height: number, cols?: number, rows?: number, paint?: string, seed?: number
  /** The leaf (counted from the left, two columns wide or one if cols is odd) that stands open on its hinge. */
  open?: number
  sticks?: number
  bars?: number
  /** How far the sill and head run past the opening at each side. */
  lip?: number
}

const finishes = new Map<string, T.MeshStandardMaterial>()
function finish(color: string, roughness: number, metalness = .05) {
  const key = color + roughness + metalness
  let made = finishes.get(key)
  if (!made) finishes.set(key, made = new T.MeshStandardMaterial({ color, roughness, metalness }))
  return made
}

export function framedWindow({ width: w, height: h, cols = 2, rows = 3, paint = '#cfc8b4', seed = 1, open, sticks = 0, bars = 0, lip = .09 }: FramedWindow) {
  const o = new T.Group(), r = random(seed)
  const wood = finish(paint, .72), worn = finish('#8b806c', .9), sill = finish('#8d877a', .95)
  const glass = [finish('#1b2326', .14, .35), finish('#2b383b', .2, .3), finish('#3b4546', .32, .2), finish('#171a19', .5)]
  const t = .045
  // Dark of the room behind the panes.
  box(o, [0, 0, .006], [w, h, .008], finish('#111413', .95))
  for (const s of [-1, 1]) {
    box(o, [s * (w / 2 + t / 2), 0, .035], [t, h + t * 2, .07], wood)
    box(o, [0, s * (h / 2 + t / 2), .035], [w, t, .07], wood)
  }
  box(o, [0, -h / 2 - t - .028, .062], [w + lip * 2, .054, .12], sill)
  box(o, [0, h / 2 + t + .032, .045], [w + lip * 2 - .02, .06, .09], sill)
  const pw = w / cols, ph = h / rows
  const leaf = cols % 2 ? 1 : 2
  for (let col = 0; col < cols; col++) {
    if (open !== undefined && Math.floor(col / leaf) === open) continue
    for (let row = 0; row < rows; row++) {
      const x = -w / 2 + (col + .5) * pw, y = -h / 2 + (row + .5) * ph
      const pick = r()
      box(o, [x, y, .016], [pw - .014, ph - .014, .006], pick < .07 ? finish('#c9c1a8', .9) : glass[Math.floor(r() * 4)])
    }
  }
  for (let col = 1; col < cols; col++) box(o, [-w / 2 + col * pw, 0, .03], [col % leaf ? .018 : .036, h, .026], wood)
  for (let row = 1; row < rows; row++) box(o, [0, -h / 2 + row * ph, .028], [w, .018, .016], wood)
  if (open !== undefined) {
    // The open leaf swings out on the hinge at its outer side.
    const lw = leaf * pw, left = -w / 2 + open * lw
    const hingeLeft = open === 0
    const swing = new T.Group()
    swing.position.set(hingeLeft ? left : left + lw, 0, .075)
    swing.rotation.y = (hingeLeft ? -1 : 1) * .85
    const at = hingeLeft ? lw / 2 : -lw / 2
    for (const s of [-1, 1]) {
      box(swing, [at + s * (lw / 2 - .018), 0, 0], [.036, h - .02, .032], wood)
      box(swing, [at, s * (h / 2 - .028), 0], [lw - .072, .036, .032], wood)
    }
    for (let row = 1; row < rows; row++) box(swing, [at, -h / 2 + row * ph, 0], [lw - .072, .016, .024], wood)
    for (let col = 1; col < leaf; col++) box(swing, [at - lw / 2 + col * pw, 0, .002], [.016, h - .09, .022], worn)
    const pane = box(swing, [at, 0, -.004], [lw - .08, h - .09, .004], new T.MeshStandardMaterial({ color: '#5f7577', roughness: .12, metalness: .4, transparent: true, opacity: .42 }))
    pane.userData.live = true
    o.add(swing)
    rod(o, [swing.position.x, -h / 2 + .02, .07], [swing.position.x + (hingeLeft ? 1 : -1) * Math.cos(.85) * lw * .7, -h / 2 + .02, .075 + Math.sin(.85) * lw * .7], .004, finish('#3c332a', .7, .5), 5)
  }
  for (let i = 0; i < sticks; i++) {
    const y = -h / 2 + h * (.18 + r() * .7), tilt = (r() - .5) * h * .45
    rod(o, [-w / 2 - .09, y - tilt / 2, .095 + i * .016], [w / 2 + .11, y + tilt / 2, .095 + i * .016], .012, finish(r() < .5 ? '#8c6f46' : '#a89870', .85), 6)
  }
  if (bars) {
    const iron = finish('#4a443a', .6, .6)
    for (let i = 0; i <= bars; i++) {
      const x = -w / 2 + i * w / bars
      rod(o, [x, -h / 2 - .02, .1], [x, h / 2 + .02, .1], .007, iron, 6)
    }
    for (const y of [-h / 2 + .06, 0, h / 2 - .06]) box(o, [0, y, .091], [w + .06, .018, .008], iron)
    for (const s of [-1, 1]) for (const y of [-h / 2 + .06, h / 2 - .06]) rod(o, [s * (w / 2 + .022), y, .07], [s * (w / 2 + .022), y, .092], .006, iron, 5)
  }
  return o
}
