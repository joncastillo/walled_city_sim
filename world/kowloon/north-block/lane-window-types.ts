// The kinds of window seen in the lane photographs: five at head height and the frosted casement above.
import { part, reveal, type Frame } from './lane-window-parts'
import { meshTile, renderSpec, type WindowMaterials } from './lane-window-maps'

export type Kit = Frame & {
  r: () => number
  // A textured plane. turn swings it about its upright axis, roll tilts it in the wall plane.
  pane: (material: keyof WindowMaterials, u: number, y: number, out: number, w: number, h: number, tile?: number, turn?: number, roll?: number) => void
}
export type WindowType = { w: number, h: number, draw: (k: Kit, y: number) => void }

// Dark reveal sides, then rough render with a broken edge laid over their faces.
function set(k: Kit, y: number, name: keyof typeof renderSpec, sill: string) {
  const { w, h, j } = renderSpec[name]
  reveal(k, y, w, h, sill)
  k.pane(name, 0, y, .083, w + j * 2, h + j * 2)
}

// A grid of panes in a frame of the given bar colour; pick chooses each pane's glass.
function glazing(k: Kit, y: number, w: number, h: number, cols: number, rows: number, out: number, color: string, bar: number, pick: () => keyof WindowMaterials) {
  const cw = w / cols, ch = h / rows
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.pane(pick(), -w / 2 + cw * (i + .5), y - h / 2 + ch * (j + .5), out, cw, ch)
  for (let i = 0; i <= cols; i++) part(k, color, -w / 2 + cw * i, y, out + .012, i % cols ? bar : bar * 1.6, h, .022)
  for (let j = 0; j <= rows; j++) part(k, color, 0, y - h / 2 + ch * j, out + .014, w, j % rows ? bar : bar * 1.6, .022)
}

// P13: a narrow, deep, nearly black opening, worn bars leaning every way, rags caught on them and a few glints.
const barred: WindowType = { w: .4, h: 1.06, draw(k, y) {
  set(k, y, 'barred', '#5e533f')
  k.pane('void', 0, y, .006, .4, 1.06)
  part(k, '#3a2a18', -.06, y, .016, .03, 1.06, .014)
  part(k, '#3a2a18', .03, y + .17, .018, .36, .03, .014)
  for (let u = -.15; u < .17; u += .045 + k.r() * .09) {
    const drop = k.r() < .4 ? k.r() * .34 : 0
    k.pane('rust', u, y - drop / 2, .05 + k.r() * .03, .01 + k.r() * .016, 1.06 - drop, undefined, 0, (k.r() - .5) * .14)
  }
  for (const v of [-.34, .06, .4]) k.pane('rust', (k.r() - .5) * .08, y + v + (k.r() - .5) * .1, .082, .34 + k.r() * .1, .018, undefined, 0, (k.r() - .5) * .22)
  for (const [u, v, h] of [[-.11, .4, .26], [-.085, .39, .14], [.12, .07, .19]]) k.pane('rag', u, y + v - h / 2, .09, .045 + k.r() * .045, h, undefined, 0, (k.r() - .5) * .35)
  for (const [u, v, h] of [[-.198, .18, .2], [-.196, -.24, .09], [.197, -.02, .13]]) k.pane('glint', u, y + v, .086, .007, h)
  for (let i = 0; i < 6; i++) k.pane('glint', (k.r() - .5) * .34, y + (k.r() - .3) * .7, .012 + k.r() * .07, .005 + k.r() * .007, .012 + k.r() * .03, undefined, 0, (k.r() - .5) * .5)
} }

// P24: a narrow steel window of mottled grey-green panes in violet light, a stay slanting across it.
const steel: WindowType = { w: .46, h: 1.04, draw(k, y) {
  set(k, y, 'steel', '#55534c')
  glazing(k, y, .46, 1.04, 2, 4, .012, '#2c2a30', .018, () => (['pale', 'paleDim', 'paleLow'] as const)[Math.floor(k.r() * 3)])
  k.pane('rust', 0, y - .2, .06, .57, .024, undefined, 0, -.68)
} }

// P33: a tall narrow screen of dull sagging wire in a thin angle frame, lumpy render, a deep sill and a pipe.
const grille: WindowType = { w: .48, h: 1.08, draw(k, y) {
  set(k, y, 'grille', '#7d776a')
  k.pane('void', 0, y, .006, .48, 1.08)
  k.pane('mesh', 0, y, .064, .48, 1.08, meshTile)
  for (const s of [-1, 1]) { part(k, '#35281e', s * .235, y, .07, .018, 1.08, .012); part(k, '#35281e', 0, y + s * .531, .07, .48, .018, .012) }
  part(k, '#3e2a1e', 0, y + .12, .072, .48, .012, .01)
  part(k, '#6c665a', 0, y - .6, .1, .68, .09, .17)
  part(k, '#55483a', .34, y + .1, .115, .045, 1.5, .045)
  for (const v of [-.3, .45]) part(k, '#2e241c', .34, y + v, .118, .065, .035, .05)
} }

// U14: a thin grid in weathered pinkish paint over dim old glass, between chunky chipped jambs.
const timber: WindowType = { w: .66, h: .96, draw(k, y) {
  set(k, y, 'timber', '#8e827a')
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) k.pane(k.r() < .5 ? 'glass' : 'glassLow', (i - .5) * .33, y + (j - 1.5) * .24, .016, .33, .24)
  for (const u of [-.325, 0, .325]) k.pane('paint', u, y, .044, u ? .024 : .036, .96)
  for (let j = 0; j <= 4; j++) k.pane('paint', 0, y - .48 + j * .24, .046, .66, j % 4 ? .014 : .024)
  for (const s of [-1, 1]) {
    // Each jamb is a stack of short lengths, none quite in line, split and patched over the years.
    for (let v = -.51; v < .5;) {
      const h = Math.min(.51 - v, .12 + k.r() * .24), out = .07 + k.r() * .025
      part(k, ['#b09488', '#c4a89a', '#968072'][Math.floor(k.r() * 3)], s * (.37 + (k.r() - .5) * .014), y + v + h / 2, out, .07 + k.r() * .03, h - .008, .06)
      v += h
    }
    for (let i = 0; i < 4; i++) part(k, '#4a3a30', s * (.34 + k.r() * .06), y + (k.r() - .5) * .9, .128, .006 + k.r() * .008, .03 + k.r() * .1, .004)
  }
} }

// U14 upper wall: a flat dim mesh shutter in rough pale plaster, loose cables crossing it.
const shutter: WindowType = { w: .62, h: .86, draw(k, y) {
  set(k, y, 'shutter', '#8a827c')
  k.pane('flat', 0, y, .012, .62, .86)
  k.pane('mesh', 0, y, .022, .62, .86, meshTile * .6)
  for (const s of [-1, 1]) { part(k, '#221c1e', s * .3, y, .03, .03, .86, .014); part(k, '#221c1e', 0, y + s * .42, .032, .62, .03, .014) }
  for (const [v, roll] of [[-.18, .16], [-.3, -.05], [.34, .09]]) k.pane('cable', 0, y + v, .095 + k.r() * .02, 1.05, .012, undefined, 0, roll)
} }

export const windowTypes = [barred, steel, grille, timber, shutter]

// P13 upper wall: two leaves of rippled glass in rusty steel, hung outward from a fixed frame, a cord across them.
export const frosted: WindowType = { w: .7, h: .9, draw(k, y) {
  set(k, y, 'casement', '#4a453c')
  k.pane('void', 0, y, .006, .7, .9)
  for (const u of [-.35, 0, .35]) k.pane('black', u, y, .09, .04, .94)
  part(k, '#050505', 0, y + .39, .05, .7, .12, .07)
  for (const v of [-.45, .45]) k.pane('black', 0, y + v, .092, .74, .045)
  for (const [s, turn] of [[-1, .25], [1, .6]]) {
    const leaf = .33, u = s * (.35 - Math.cos(turn) * leaf / 2), out = .1 + Math.sin(turn) * leaf / 2, yaw = k.yaw + s * turn
    const [x, z] = k.at(u, out)
    const rows = s > 0 ? 4 : 3, tall = .87 / rows
    for (let j = 0; j < rows; j++) k.pane(k.r() < .3 ? 'frostShade' : 'frost', u, y - .435 + (j + .5) * tall, out, leaf, tall, undefined, s * turn)
    for (let j = 0; j <= rows; j++) k.soup.box('#17100c', x, y - .435 + j * tall, z, leaf, .024, .028, yaw)
    for (const e of [-1, 1]) {
      const [ex, ez] = k.at(u + e * Math.cos(turn) * leaf / 2, out - e * s * Math.sin(turn) * leaf / 2)
      k.soup.box('#17100c', ex, y, ez, .022, .89, .028, yaw)
    }
  }
  k.pane('glint', -.03, y - .05, .34, 1.1, .008, undefined, 0, .85)
} }
