// The five kinds of window seen at head height in the lane photographs.
import { ironBars, part, surround, type Frame } from './lane-window-parts'
import { meshTile, type WindowMaterials } from './lane-window-maps'

export type Kit = Frame & {
  r: () => number, m: WindowMaterials
  pane: (material: keyof WindowMaterials, u: number, y: number, out: number, w: number, h: number, tile?: number) => void
}
export type WindowType = { w: number, h: number, draw: (k: Kit, y: number) => void }

// A grid of panes in a frame of the given bar colour; pick chooses each pane's glass.
function glazing(k: Kit, y: number, w: number, h: number, cols: number, rows: number, out: number, color: string, bar: number, pick: () => keyof WindowMaterials) {
  const cw = w / cols, ch = h / rows
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.pane(pick(), -w / 2 + cw * (i + .5), y - h / 2 + ch * (j + .5), out, cw, ch)
  for (let i = 0; i <= cols; i++) part(k, color, -w / 2 + cw * i, y, out + .012, i % cols ? bar : bar * 1.8, h, .022)
  for (let j = 0; j <= rows; j++) part(k, color, 0, y - h / 2 + ch * j, out + .014, w, j % rows ? bar : bar * 1.8, .022)
}

// P13: narrow and deep set in pale render, a warm timber casement behind worn, uneven bars with rags caught on them.
const barred: WindowType = { w: .44, h: 1.06, draw(k, y) {
  surround(k, y, .44, 1.06, '#b09a74', '#8a7c60', .13)
  glazing(k, y, .44, 1.06, 2, 3, .008, '#8a5c30', .028, () => 'shade')
  if (k.r() < .6) k.pane('red', (k.r() < .5 ? -1 : 1) * .11, y - .02, .034, .19, 1)
  for (let u = -.17; u < .19; u += .07 + k.r() * .06) {
    const drop = k.r() * .16
    part(k, '#6a4526', u, y - drop / 2, .062 + k.r() * .014, .012 + k.r() * .012, 1.06 - drop, .016)
  }
  for (const v of [-.31, .08, .36]) part(k, '#4e341f', (k.r() - .5) * .05, y + v + (k.r() - .5) * .05, .078, .44, .02, .012)
  for (const [u, v, h] of [[-.12, .3, .3], [-.09, .22, .17], [.14, -.2, .22]]) k.pane('dusty', u, y + v - h / 2, .09, .018 + k.r() * .022, h)
} }

// P24: a steel window of small frosted panes, bright from the room, crossed by a slanting stay.
const steel: WindowType = { w: .6, h: 1.04, draw(k, y) {
  surround(k, y, .6, 1.04, '#a3a08f')
  glazing(k, y, .6, 1.04, 2, 4, .012, '#465048', .02, () => k.r() < .1 ? 'dark' : k.r() < .5 ? 'lit' : 'dim')
  part(k, '#5a3a24', .02, y - .13, .06, .66, .026, .014)
  for (const u of [-.1, .14]) part(k, '#4a4032', u, y, .06, .016, 1.04, .016)
} }

// P33: welded wire in an angle iron frame over a dark room, on a heavy sill.
const grille: WindowType = { w: .58, h: .92, draw(k, y) {
  surround(k, y, .58, .92, '#8a8373', '#8d877a')
  k.pane('dark', 0, y, .008, .58, .92)
  for (const u of [-.1, .12]) part(k, '#3a352b', u, y, .02, .02, .92, .012)
  k.pane('mesh', 0, y, .068, .58, .92, meshTile)
  for (const s of [-1, 1]) { part(k, '#4a3a2a', s * .28, y, .074, .03, .92, .016); part(k, '#4a3a2a', 0, y + s * .445, .074, .59, .03, .016) }
  part(k, '#4a3a2a', 0, y + .06, .075, .58, .022, .014)
} }

// U14: eight small lights in pale pinkish paint worn to the wood, dusty glass and a chunky chipped jamb.
const timber: WindowType = { w: .66, h: .96, draw(k, y) {
  const paint = '#d2afa4'
  surround(k, y, .66, .96, '#c9aca2', '#a88e84', .13)
  glazing(k, y, .66, .96, 2, 4, .014, paint, .036, () => k.r() < .25 ? 'shade' : 'dusty')
  part(k, paint, 0, y, .032, .07, .96, .03)
  for (let i = 0; i < 14; i++) {
    const side = k.r() < .5 ? -1 : 1, v = (k.r() - .5) * .9
    if (i % 2) part(k, k.r() < .5 ? '#b0907c' : '#e0c4b8', side * (.34 + k.r() * .11), y + v, .082, .012 + k.r() * .03, .02 + k.r() * .07, .004)
    else part(k, '#a88472', (Math.round(k.r() * 2) - 1) * .33, y + v, .05, .016, .02 + k.r() * .05, .004)
  }
} }

// U14 upper wall: a flat shutter of dark mesh in two halves, set in pale plaster.
const shutter: WindowType = { w: .62, h: .86, draw(k, y) {
  surround(k, y, .62, .86, '#c2b0aa', '#9a8a84', .14)
  k.pane('shade', 0, y, .012, .62, .86)
  k.pane('mesh', 0, y, .022, .62, .86, meshTile)
  for (const u of [-.3, 0, .3]) part(k, '#2c2224', u, y, .03, u ? .03 : .045, .86, .014)
  for (const v of [-.42, .42]) part(k, '#2c2224', 0, y + v, .032, .62, .03, .014)
} }

export const windowTypes = [barred, steel, grille, timber, shutter]
