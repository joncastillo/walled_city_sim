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

// P13: a narrow, deep, nearly black opening with worn bars that are no longer straight or evenly spaced.
const barred: WindowType = { w: .4, h: 1.06, draw(k, y) {
  set(k, y, 'barred', '#5e533f')
  k.pane('void', 0, y, .006, .4, 1.06)
  part(k, '#3a2a18', -.06, y, .016, .03, 1.06, .014)
  part(k, '#3a2a18', .03, y + .17, .018, .36, .03, .014)
  for (let u = -.15; u < .17; u += .06 + k.r() * .07) {
    const drop = k.r() < .3 ? k.r() * .3 : 0
    k.pane('rust', u, y - drop / 2, .06 + k.r() * .014, .012 + k.r() * .012, 1.06 - drop, undefined, 0, (k.r() - .5) * .07)
  }
  for (const v of [-.3, .12, .38]) k.pane('rust', (k.r() - .5) * .04, y + v, .078, .42, .016, undefined, 0, (k.r() - .5) * .1)
} }

// P24: a steel window of small frosted panes in a dim violet light, heavy with grime, a stay slanting across it.
const steel: WindowType = { w: .6, h: 1.04, draw(k, y) {
  set(k, y, 'steel', '#55534c')
  glazing(k, y, .6, 1.04, 2, 4, .012, '#242326', .02, () => k.r() < .4 ? 'violetDim' : 'violet')
  k.pane('rust', 0, y - .2, .06, .72, .024, undefined, 0, -.62)
} }

// P33: a tall narrow screen of rusted wire in a thin angle frame, set in broken render beside a pipe.
const grille: WindowType = { w: .48, h: 1.08, draw(k, y) {
  set(k, y, 'grille', '#7d776a')
  k.pane('void', 0, y, .006, .48, 1.08)
  k.pane('mesh', 0, y, .064, .48, 1.08, meshTile)
  for (const s of [-1, 1]) { part(k, '#4a3122', s * .235, y, .07, .018, 1.08, .012); part(k, '#4a3122', 0, y + s * .531, .07, .48, .018, .012) }
  part(k, '#3e2a1e', 0, y + .12, .072, .48, .012, .01)
  part(k, '#55483a', .34, y + .1, .115, .045, 1.5, .045)
  for (const v of [-.3, .45]) part(k, '#2e241c', .34, y + v, .118, .065, .035, .05)
} }

// U14: thin pale weathered glazing bars over dark glass, between chunky worn jambs.
const timber: WindowType = { w: .66, h: .96, draw(k, y) {
  set(k, y, 'timber', '#8e827a')
  glazing(k, y, .66, .96, 2, 4, .02, '#b9aa9c', .018, () => 'void')
  for (const s of [-1, 1]) {
    part(k, '#a89788', s * .365, y, .075, .07, 1.02, .05)
    for (let i = 0; i < 6; i++) part(k, '#5e4c40', s * (.34 + k.r() * .045), y + (k.r() - .5) * .9, .102, .008 + k.r() * .016, .02 + k.r() * .09, .004)
  }
  for (let i = 0; i < 18; i++) part(k, '#665448', (Math.round(k.r() * 2) - 1) * .33, y + (k.r() - .5) * .9, .046, .012, .015 + k.r() * .04, .004)
} }

// U14 upper wall: a flat dim shutter in two halves in rough pale plaster, loose cables crossing it.
const shutter: WindowType = { w: .62, h: .86, draw(k, y) {
  set(k, y, 'shutter', '#8a827c')
  k.pane('flat', 0, y, .012, .62, .86)
  for (const u of [-.3, 0, .3]) part(k, '#221c1e', u, y, .03, u ? .03 : .045, .86, .014)
  for (const v of [-.42, .42]) part(k, '#221c1e', 0, y + v, .032, .62, .03, .014)
  for (const [v, roll] of [[-.18, .16], [-.3, -.05], [.34, .09]]) k.pane('cable', 0, y + v, .095 + k.r() * .02, 1.05, .012, undefined, 0, roll)
} }

export const windowTypes = [barred, steel, grille, timber, shutter]

// P13 upper wall: two leaves of rough frosted glass in black iron, hung outward, one further than the other.
export const frosted: WindowType = { w: .7, h: .9, draw(k, y) {
  part(k, '#0c0d0e', 0, y, .006, .7, .9, .012)
  for (const [s, turn] of [[-1, .25], [1, .6]]) {
    const leaf = .34, u = s * (.35 - Math.cos(turn) * leaf / 2), out = .06 + Math.sin(turn) * leaf / 2, yaw = k.yaw + s * turn
    const [x, z] = k.at(u, out)
    for (let j = 0; j < 3; j++) k.pane('frost', u, y - .3 + j * .3, out, leaf, .3, undefined, s * turn)
    for (let j = 0; j < 4; j++) k.soup.box('#141516', x, y - .45 + j * .3, z, leaf, .024, .028, yaw)
    for (const e of [-1, 1]) {
      const [ex, ez] = k.at(u + e * Math.cos(turn) * leaf / 2, out - e * s * Math.sin(turn) * leaf / 2)
      k.soup.box('#141516', ex, y, ez, .022, .92, .028, yaw)
    }
  }
  part(k, '#34302a', 0, y + .49, .05, .8, .07, .1)
  part(k, '#4a453c', 0, y - .49, .06, .84, .06, .12)
} }
