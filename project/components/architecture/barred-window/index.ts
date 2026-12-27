import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { windowPane } from '../window-pane'

// A tenement window seen from the street: a timber or steel frame standing out of the render round a painted pane,
// a concrete sill, a lintel, iron bars or a grille, and sometimes one leaf swung open.
// Origin: middle of the opening on the wall face; it faces +z. Metres.
export type BarredWindow = {
  width: number, height: number, seed: number,
  frame?: string,
  // Upright bars this far apart; 0 leaves the window unbarred.
  bars?: number,
  // Cross rails of the guard, and whether it is a diagonal grille instead.
  rails?: number, lattice?: boolean,
  // A six-pane casement leaf swung out on the left side.
  open?: boolean,
  proud?: number,
}

export function barredWindow({ width, height, seed, frame = '#6d6a58', bars = .085, rails = 2, lattice, open, proud = .07 }: BarredWindow) {
  const g = new T.Group(), r = random(seed * 13 + 5)
  const paintwork = aged(frame), iron = aged(r() < .5 ? '#3c3b34' : '#4a3a2e'), stone = aged('#8d877a')
  const w = width / 2, h = height / 2
  const pane = windowPane(width, height, seed)
  pane.position.z = .012
  g.add(pane)
  // Frame: four members and a mullion, each stopping short of the next so no two faces share a plane.
  for (const s of [-1, 1]) {
    box(g, [s * (w + .018), 0, proud / 2], [.036, height + .002, proud], paintwork)
    box(g, [0, s * (h + .019), proud / 2 + .002], [width + .076, .036, proud + .004], paintwork)
  }
  box(g, [0, 0, .024], [.024, height - .004, .02], paintwork)
  if (height > .5) box(g, [0, h * .42, .0275], [width - .004, .022, .018], paintwork)
  box(g, [0, -h - .066, proud / 2 + .03], [width + .14, .055, proud + .06], stone)
  box(g, [0, h + .062, proud / 2 + .012], [width + .12, .045, proud + .02], stone)
  const front = proud + .028
  if (lattice) {
    // Flats crossed both ways, clipped to the opening.
    const step = .105
    for (const lean of [-1, 1]) for (let c = -w - h + step / 2; c < w + h; c += step) {
      const from = Math.max(-h, -w - c), to = Math.min(h, w - c)
      if (to - from > .03) rod(g, [lean * (c + from), from, front + (lean > 0 ? .006 : 0)], [lean * (c + to), to, front + (lean > 0 ? .006 : 0)], .0045, iron, 5)
    }
    for (const s of [-1, 1]) {
      rod(g, [-w, s * h, front], [w, s * h, front], .008, iron, 6)
      rod(g, [s * w, -h, front], [s * w, h, front], .008, iron, 6)
    }
  } else if (bars) {
    for (let x = -w + bars / 2; x < w; x += bars) rod(g, [x, -h - .012, front + (r() - .5) * .004], [x + (r() - .5) * .012, h + .012, front], .0065, iron, 8)
    for (let k = 0; k <= rails; k++) {
      const y = -h + .025 + k * (height - .05) / rails
      box(g, [0, y, front + .009], [width + .05, .018, .006], iron)
    }
    // Staples into the frame hold the guard off it.
    for (const s of [-1, 1]) for (const t of [-1, 1]) rod(g, [s * (w + .02), t * (h - .025), proud - .004], [s * (w + .02), t * (h - .025), front + .012], .007, iron, 6)
  }
  if (open) {
    const leaf = new T.Group(), lw = w - .01, wood = aged('#3a2e26')
    for (const x of [0, lw]) box(leaf, [x, 0, 0], [.032, height - .01, .028], wood)
    for (const y of [-h + .02, -h / 3, h / 3, h - .02]) box(leaf, [lw / 2, y, .001], [lw - .033, .028, .022], wood)
    box(leaf, [lw / 2, 0, -.002], [.018, height - .08, .016], wood)
    for (const x of [lw * .25, lw * .75]) for (const y of [-h * .66, 0, h * .66]) {
      const glass = windowPane(lw / 2 - .05, height / 3 - .05, seed + 3)
      glass.position.set(x, y, .004)
      leaf.add(glass)
    }
    // Hung on the left jamb, clear of the guard, and swung out toward the street.
    leaf.position.set(-w - .02, 0, front + .035)
    leaf.rotation.y = -2.2
    g.add(leaf)
  }
  return g
}
