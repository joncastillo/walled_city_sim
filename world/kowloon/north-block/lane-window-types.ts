// The five kinds of window seen at head height in the lane photographs.
import { ironBars, part, surround, type Frame } from './lane-window-parts'
import { meshTile, type WindowMaterials } from './lane-window-maps'

export type Kit = Frame & {
  r: () => number, m: WindowMaterials
  pane: (material: keyof WindowMaterials, u: number, y: number, out: number, w: number, h: number, tile?: number) => void
}
export type WindowType = { w: number, h: number, draw: (k: Kit, y: number) => void }

// A grid of panes in a frame of the given bar colour; pick chooses each pane's glass.
function glazing(k: Kit, y: number, w: number, h: number, cols: number, rows: number, out: number, color: string, bar: number, pick: () => 'lit' | 'dim' | 'dark') {
  const cw = w / cols, ch = h / rows
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.pane(pick(), -w / 2 + cw * (i + .5), y - h / 2 + ch * (j + .5), out, cw, ch)
  for (let i = 0; i <= cols; i++) part(k, color, -w / 2 + cw * i, y, out + .012, i % cols ? bar : bar * 1.8, h, .022)
  for (let j = 0; j <= rows; j++) part(k, color, 0, y - h / 2 + ch * j, out + .014, w, j % rows ? bar : bar * 1.8, .022)
}

// P13: tall and deep set, a timber casement half in shadow behind close iron bars, a curtain in some.
const barred: WindowType = { w: .54, h: .98, draw(k, y) {
  surround(k, y, .54, .98, '#9a917c')
  const cloth = k.r()
  glazing(k, y, .54, .98, 2, 2, .008, '#86694a', .03, () => 'dark')
  if (cloth < .6) k.pane(cloth < .3 ? 'red' : 'green', (k.r() < .5 ? -1 : 1) * .13, y - .02, .034, .24, .92)
  ironBars(k, y, .54, .98, .062, .1)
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

// U14: a painted timber casement of eight small lights, paint worn and a paper pasted inside one.
const timber: WindowType = { w: .66, h: .96, draw(k, y) {
  const paint = k.r() < .5 ? '#d8cfb0' : '#8fb09c'
  surround(k, y, .66, .96, paint)
  glazing(k, y, .66, .96, 2, 4, .014, paint, .032, () => k.r() < .15 ? 'dim' : 'dark')
  part(k, paint, 0, y, .032, .07, .96, .03)
  part(k, '#c7b98f', k.r() < .5 ? -.16 : .17, y + .12, .03, .13, .17, .004)
  part(k, '#8a4a2a', .03, y - .05, .052, .018, .08, .016)
} }

// U14 upper wall: a pair of louvred shutters, one slat or two dropped.
const louvre: WindowType = { w: .62, h: .86, draw(k, y) {
  const paint = k.r() < .5 ? '#9cc7b0' : '#c09a72'
  surround(k, y, .62, .86, '#99907a')
  part(k, '#090a09', 0, y, .006, .62, .86, .012)
  for (const s of [-1, 1]) {
    for (const e of [-.135, .135]) part(k, paint, s * .155 + e, y, .035, .035, .86, .045)
    for (const v of [-.41, 0, .41]) part(k, paint, s * .155, y + v, .035, .3, .045, .045)
    for (let v = -.36; v < .38; v += .055) if (Math.abs(v) > .025 && k.r() > .04) {
      part(k, paint, s * .155, y + v, .04, .24, .022, .026)
      part(k, '#e0d8bc', s * .155, y + v + .012, .052, .24, .007, .012)
    }
  }
} }

export const windowTypes = [barred, steel, grille, timber, louvre]
