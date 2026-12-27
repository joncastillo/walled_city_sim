// A window on a flat wall behind a welded guard: pane, painted frame, sill, hood strip, bars and the rust under them.
// Centred on x, standing from y, facing +z from a wall at z = 0.
import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { solid } from '../../household/cloth/print'
import { windowPane } from '../window-pane'

export type BarredWindow = {
  w: number, h: number, seed: number, frame?: string, iron?: string,
  /** How far the guard stands off the wall. Zero leaves the window unguarded. */
  guard?: number,
  /** A leaf swung out to the right. */
  open?: boolean,
}

export function barredWindow({ w, h, seed, frame = '#5a4432', iron = '#3f3a32', guard = .11, open = false }: BarredWindow) {
  const g = new T.Group(), r = random(seed)
  const wood = solid(frame, .7), steel = aged(iron), stone = solid('#8c8272', .95)
  const pane = windowPane(w, h, seed)
  pane.position.set(0, h / 2, .009)
  g.add(pane)
  // Frame: two jambs, head, foot, a mullion and the transom.
  for (const s of [-1, 1]) box(g, [s * (w / 2 + .022), h / 2, .024], [.044, h - .004, .04], wood)
  for (const [y, tall] of [[-.022, .044], [h + .022, .044], [h * .72, .026]]) box(g, [0, y, .026], [w + .092, tall, .044], wood)
  box(g, [0, h * .36, .022], [.028, h * .72 - .03, .032], wood)
  box(g, [0, -.072, .055], [w + .18, .052, .11], stone)
  box(g, [0, h + .085, .065], [w + .2, .03, .13], aged('#6a665a')).rotation.x = .2
  if (guard > 0) {
    const bars = Math.max(3, Math.round(w / .1))
    for (let i = 0; i <= bars; i++) {
      const x = -w / 2 - .03 + i * (w + .06) / bars
      rod(g, [x, -.035, guard], [x, h * .94, guard], .0075, steel, 6)
    }
    for (const y of [-.02, h * .32, h * .64, h * .93]) {
      box(g, [0, y, guard + .011], [w + .08, .022, .007], steel)
      for (const s of [-1, 1]) {
        rod(g, [s * (w / 2 + .034), y, .004], [s * (w / 2 + .034), y, guard + .008], .008, steel, 5)
        box(g, [s * (w / 2 + .034), y, .006], [.03, .05, .006], steel)
      }
    }
  }
  if (open) {
    const leaf = new T.Group(), white = solid('#cfcabb', .6), lw = w / 2
    leaf.position.set(w / 2 + .02, 0, .05)
    leaf.rotation.y = -.75
    for (const x of [.012, lw]) box(leaf, [x, h * .36, 0], [.026, h * .72, .022], white)
    for (const y of [.012, h * .24, h * .48, h * .72]) box(leaf, [lw / 2 + .006, y, .001], [lw, .022, .016], white)
    const glass = new T.Mesh(new T.PlaneGeometry(lw - .03, h * .68), new T.MeshStandardMaterial({ color: '#5d7076', roughness: .15, metalness: .3, side: T.DoubleSide }))
    glass.position.set(lw / 2 + .006, h * .36, -.012)
    leaf.add(glass)
    g.add(leaf)
  }
  // Rust and damp run down from the sill, each in its own strip so none lies on another.
  const strip = (w + .1) / 6
  for (let i = 0; i < 6; i++) {
    const long = .08 + r() * r() * .4
    box(g, [-(w + .1) / 2 + (i + .5) * strip, -.1 - long / 2, .0075], [Math.min(strip - .004, .012 + r() * .026), long, .001], solid(i % 2 ? '#5e4a36' : '#665c4c', 1))
  }
  return g
}

// The small red and white slatted rack bolted out from the wall, its floor at y = 0.
export function slatRack(w = .62, deep = .26) {
  const g = new T.Group(), red = aged('#8c3a2c'), white = solid('#c9c2b0', .7)
  for (let i = 0; i <= 4; i++) box(g, [0, 0, .04 + i * (deep - .05) / 4], [w, .012, .028], i % 2 ? white : red)
  for (let i = 0; i <= 9; i++) rod(g, [-w / 2 + .012 + i * (w - .024) / 9, .006, deep], [-w / 2 + .012 + i * (w - .024) / 9, .3, deep], .008, i % 2 ? white : red, 6)
  for (const y of [.14, .3]) box(g, [0, y, deep + .012], [w + .02, .026, .01], red)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + .008)
    for (const y of [.02, .3]) box(g, [x, y, deep / 2 + .006], [.014, .022, deep], red)
    rod(g, [x, -.22, .012], [x, -.006, deep - .03], .01, red, 6)
    box(g, [x, -.1, .008], [.035, .28, .012], red)
  }
  return g
}
