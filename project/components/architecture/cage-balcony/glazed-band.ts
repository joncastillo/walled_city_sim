import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { goodsShapes, type GoodsKind } from './band-goods'
import { foldedTowel } from './band-towel'
import { concreteShape, roomLining, sheetPaint, timberPaint } from './band-surfaces'

// The glazed window band over a painted sheet-metal parapet (P44). It is a shallow box built out from the wall:
// a room lining at the back, household things behind window bars, then old glass in timber casements, so an open
// or missing light shows real depth. All distances `out` are measured from the wall face toward the street.
export type BandKind = GoodsKind | 'pane' | 'glass' | 'glass2' | 'room' | 'room2' | 'curtain' | 'stone' | 'timber'
  | 'tube' | 'hung' | 'rod' | 'sheet' | 'sheet2' | 'rust' | 'run' | 'seep' | 'tin' | 'front' | 'cloth' | 'towel'

export type BandPut = (kind: BandKind, color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx?: number, ry?: number, rz?: number) => void

// The strip at the left of the bay that the soil stack and its branches climb (see `pipes`), and the margin at the right.
const pipeStrip = .5, rightGap = .03

const cloths = ['#dedbc8', '#e8e4da', '#c9372c', '#2f4a78', '#33465a', '#e2b33a', '#c98a86', '#6f8a80', '#8a8478']

export function glazedBand(put: BandPut, { x, y, wall, width }: { x: number, y: number, wall: number, width: number }, r: () => number, low: boolean) {
  const pick = <V>(list: readonly V[]) => list[Math.floor(r() * list.length)]
  const left = -width / 2 + pipeStrip, right = width / 2 - rightGap
  const w = right - left - .12, bx = x + (left + right) / 2
  const sill = .98 + r() * .1, h = 1.14 + r() * .26, foot = y + sill, head = foot + h
  const at = (kind: BandKind, c: string, dx: number, py: number, out: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0) =>
    put(kind, c, bx + dx, py, wall - out, sx, sy, sz, rx, ry, rz)
  // A flat sheet or decal turned to face the street.
  const flat = (kind: BandKind, c: string, dx: number, py: number, out: number, sx: number, sy: number, sz = 1, rz = 0) => at(kind, c, dx, py, out, sx, sy, sz, 0, Math.PI, rz)
  // Things indoors get no sun, so their colours are held down.
  const dim = (c: string, by = .9) => '#' + new T.Color(c).multiplyScalar(by).getHexString()

  const frame = pick(['#6f9088', '#54718a', '#8c5a3c', '#c6bfae', '#77786a'])
  const tint = pick(['#8fa0ac', '#98a6a4', '#a2aaae'])
  const paint = pick(['#93bdae', '#93bdae', '#93bdae', '#93bdae', '#a8603c', '#c2b7a0', '#8f9a92', '#b6a06a'])
  const columns = Math.max(4, 2 * Math.round(w / .58)), cw = w / columns
  const rows = [0, .37, .74, 1].map(k => foot + k * h)
  // One light of the two lower rows stands open.
  const open = low ? -1 : 1 + Math.floor(r() * (columns - 2))
  const cx = (i: number) => -w / 2 + (i + .5) * cw

  // Some households have the tube on, even by day: little sky reaches in.
  const lit = !low && r() < .45
  flat(lit ? 'room2' : 'room', pick(['#ffffff', '#dfe8e0', '#f2e2cc']), 0, foot + h / 2, .006, w, h)
  // Concrete jambs, head and a drip sill; their faces and ends are all stepped so none lie together.
  for (const s of [-1, 1]) at('stone', '#8d877a', s * (w / 2 + .03), foot + h / 2, .116, h, .06, .228, 0, 0, s * Math.PI / 2)
  at('stone', '#a29c8e', 0, head + .03, .119, w + .13, .06, .234)
  at('stone', '#a29c8e', 0, foot - .03, .136, w + .14, .06, .268)

  // Glass, or what has replaced it. Old panes never sit quite true, so each catches the sky differently.
  for (let i = 0; i < columns; i++) for (let k = 0; k < 3; k++) {
    const fill = r(), py = (rows[k] + rows[k + 1]) / 2, ph = rows[k + 1] - rows[k] - .02
    const tiltX = (r() - .5) * .024, tiltY = (r() - .5) * .024, flip = r() < .5 ? Math.PI : 0
    if (i === open && k < 2) continue
    if (fill < .1) at('pane', pick(['#d9d6c8', '#c9c2ae', '#bdb6a0', '#8a6c48']), cx(i), py, .18, cw - .02, ph, .004, 0, 0, (r() - .5) * .012)
    else if (fill > .135 || low) at(low ? 'pane' : r() < .5 ? 'glass' : 'glass2', low ? '#647078' : tint, cx(i), py, .18, cw - .02, ph, .004, tiltX, tiltY, flip)
    // A pane gone: two shards are left in the corner of the rebate.
    else for (const s of [-1, 1]) at('glass', tint, cx(i) + s * (cw / 2 - .045), py - ph / 2 + .035, .18, .06, .05, .003, 0, 0, s * .5)
  }

  // Posts between the casements, rails across them, and each sash's own stiles.
  for (let i = 0; i <= columns; i += 2) at('timber', frame, -w / 2 + i * cw, foot + h / 2, .192, .042, h, .03)
  for (const [k, py] of rows.entries()) {
    const spans = k === 1 && !low ? [[-w / 2, -w / 2 + open * cw], [-w / 2 + (open + 1) * cw, w / 2]] : [[-w / 2, w / 2]]
    for (const [a, b] of spans) at('timber', frame, (a + b) / 2, k === 0 ? py + .019 : k === 3 ? py - .019 : py, .193, b - a, k === 2 ? .044 : .038, .031)
  }
  for (let i = 0; i < columns; i++) {
    if (low) { if (i % 2) at('timber', frame, -w / 2 + i * cw, foot + h / 2, .19, .024, h, .016); continue }
    for (let k = 0; k < 3; k++) {
      if (i === open && k < 2) continue
      const py = (rows[k] + rows[k + 1]) / 2, ph = rows[k + 1] - rows[k]
      for (const s of [-1, 1]) at('timber', frame, cx(i) + s * (cw / 2 - .02), py, .19, .022, ph - .03, .016)
      for (const s of [-1, 1]) at('timber', frame, cx(i), py + s * (ph / 2 - .028), .1895, cw - .05, .022, .015)
      // A glazing bar across the two tall rows.
      if (k < 2) at('timber', frame, cx(i), py + (r() - .5) * .008, .185, cw - .05, .012, .006)
    }
    if (i !== open && i % 2 === 0) at('front', '#3c332a', cx(i) + cw / 2 - .02, foot + h * .34, .206, .014, .07, .014, 0, 0, r() < .3 ? .9 : 0)
  }

  if (!low) {
    // The open sash: hung on the left, pushed out on its stay, with its own glass, bar, hinges and catch.
    const turn = .75 + r() * .55, leaf = cw - .03, tall = rows[2] - rows[0] - .07, mid = rows[0] + .042 + tall / 2
    const hx = -w / 2 + open * cw + .022, hz = .225
    const on = (kind: BandKind, c: string, along: number, py: number, off: number, sx: number, sy: number, sz: number) =>
      at(kind, c, hx + Math.cos(turn) * along - Math.sin(turn) * off, py, hz + Math.sin(turn) * along + Math.cos(turn) * off, sx, sy, sz, 0, turn)
    for (const along of [.014, leaf - .014]) on('timber', frame, along, mid, 0, .028, tall, .026)
    for (const [py, high] of [[mid - tall / 2 + .018, .036], [mid, .014], [mid + tall / 2 - .016, .032]]) on('timber', frame, leaf / 2, py, 0, leaf - .056, high, .022)
    for (const s of [-1, 1]) on('glass', tint, leaf / 2, mid + s * tall / 4, 0, leaf - .052, tall / 2 - .04, .004)
    for (const s of [-1, 1]) on('front', '#3c2e24', .002, mid + s * tall * .38, .018, .022, .06, .012)
    on('front', '#3c332a', leaf - .014, mid, .022, .016, .07, .016)
    // The stay runs from the sill out to the foot of the sash.
    const endX = hx + Math.cos(turn) * leaf * .7, endOut = hz + Math.sin(turn) * leaf * .7
    const fromX = hx + leaf * .9, long = Math.hypot(endX - fromX, endOut - .235)
    at('front', '#4a3a2c', (endX + fromX) / 2, foot + .034, (endOut + .235) / 2, .01, .01, long, 0, Math.atan2(endX - fromX, .235 - endOut))

    // Inside: a shelf of jars, clothes on hangers, curtains drawn part across and things stood along the sill.
    // Jars, tins, bowls and flasks stood side by side, no two the same size.
    const goods = (from: number, to: number, base: number, inOpening: boolean) => {
      for (let px = from + .02; ;) {
        const kind = pick(['crock', 'crock', 'canister', 'bowls', 'flask'] as const)
        const wide = kind === 'flask' ? .085 : kind === 'bowls' ? .09 + r() * .02 : .055 + r() * .045
        const high = kind === 'flask' ? .18 + r() * .04 : kind === 'bowls' ? .075 : kind === 'canister' ? .08 + r() * .07 : .07 + r() * .09
        if (px + wide > to - .02) break
        const tone = kind === 'bowls' ? '#cfd2cc' : kind === 'flask' ? pick(['#b5332a', '#3f7a66', '#3d6ea0', '#c98a86']) : pick(['#b9b4a2', '#8c5a40', '#4a6a52', '#46688c', '#9a3a2e', '#8a7a52'])
        // Leave clearance for the retaining strip or the curtain folds behind closed panes.
        const turn = kind === 'canister' ? Math.PI + (r() - .5) * .35 : kind === 'flask' ? (r() - .5) * 1.2 : r() * 6.3
        const size = Math.min(wide, inOpening ? .091 : .081)
        const depth = kind === 'canister' ? size * .8 : size
        at(kind, dim(tone, .8), px + wide / 2, base + high / 2, .062, size, high, depth, 0, turn)
        px += wide + .012 + r() * r() * .09
      }
    }
    const shelf = (mid: number, wide: number, py: number, inOpening = false) => {
      // Stop the board just short of the plaster. The open shelf has a retaining strip and steel angles.
      at('timber', dim('#8a6c48'), mid, py, .058, wide, .022, inOpening ? .1 : .084)
      if (inOpening) {
        at('timber', '#69452b', mid, py + .004, .115, wide, .026, .012)
        for (const side of [-1, 1]) {
          const x = mid + side * wide * .39
          at('front', '#514736', x, py - .051, .011, .018, .076, .006)
          at('front', '#726652', x, py - .015, .059, .018, .005, .088)
          for (const dy of [-.03, -.077]) at('rod', '#302b22', x, py + dy, .016, .007, .003, .007, Math.PI / 2)
          at('rod', '#b49969', x, py, .123, .005, .003, .005, Math.PI / 2)
        }
      } else {
        for (const s of [-1, 1]) at('front', dim('#5a4630'), mid + s * wide * .4, py - .04, .04, .018, .056, .05)
      }
      goods(mid - wide / 2, mid + wide / 2, py + .012, inOpening)
    }
    const garment = (mid: number, top: number, high: number) => {
      at('rod', dim('#a89466'), mid, top + .012, .09, .006, .25, .006, 0, 0, Math.PI / 2)
      at('rod', dim('#77766a'), mid, top + .045, .09, .004, .065, .004)
      flat('hung', dim(pick(cloths), .7), mid, top - high / 2, .09, .25, high, .7)
    }
    // Keep the basin behind the flask and below both shelf brackets.
    const ox = cx(open)
    shelf(ox, cw * .92, foot + h * .3, true)
    const enamel = pick(['#e4e2d8', '#c8d8cc', '#d8b8b0'])
    const basin = Math.min(.24, cw * .76, h * .3 - .09)
    at('basin', dim(enamel), ox - cw * .09, foot + .002 + basin / 2, .038, basin, .055, basin, -Math.PI / 2)
    const flask = pick(['#b5332a', '#3f7a66', '#3d6ea0'])
    at('flask', dim(flask), ox + cw * .27, foot + .119, .109, .09, .235, .09, 0, .15)

    // A folded hand towel on a rail above the tallest possible flask.
    const span = Math.min(.29, cw * .84), rail = foot + h * .81
    const cloth = pick(['#d8d2c0', '#c98a86', '#7f9aa8', '#c4cab4'])
    const metal = dim(pick(['#928771', '#77766a', '#866649']))
    at('rod', metal, ox, rail, .082, .012, span, .012, 0, 0, Math.PI / 2)
    for (const s of [-1, 1]) {
      const end = ox + s * (span / 2 + .006)
      at('front', metal, end, rail, .051, .01, .016, .078)
      at('front', metal, end, rail, .009, .023, .042, .004)
      for (const dy of [-.015, .015]) at('rod', '#493e32', end, rail + dy, .013, .005, .003, .005, Math.PI / 2)
    }
    at('towel', dim(cloth), ox - span * .04, rail, .082, span * .78, 1, 1)
    if (lit) {
      // The tube in its tray, under the head of the bay.
      const tx = ox + (open < columns / 2 ? cw * .7 : -cw * .7)
      at('front', '#8a887c', tx, head - .022, .08, .66, .022, .05)
      at('tube', '#fff4dc', tx, head - .045, .08, .016, .6, .016, 0, 0, Math.PI / 2)
    }
    for (let i = 0; i < columns; i += 2) {
      const mid = -w / 2 + (i + 1) * cw, mine = Math.abs(mid - ox) < cw * 1.5
      if (r() < .62) {
        const wide = cw * (.6 + r() * 1.1), side = r() < .5 ? -1 : 1, drop = h * (.72 + r() * .25)
        // Kept to the side of the open light, so the room can be seen into.
        const held = mine ? Math.min(wide, cw * .7) : wide
        // Always within its own pair of casements, so two curtains never lie over one another.
        const px = mid + (mine ? Math.sign(mid - ox) : side) * (cw - held / 2)
        flat('curtain', dim(pick(['#b9ab8a', '#8fa0a0', '#a8614c', '#c9c2ae', '#6f7f5c', '#5d6e8c']), .85), px, head - .05 - drop / 2, .128, held, drop, 1)
        at('rod', dim('#77766a'), mid, head - .045, .13, .008, cw * 2 - .05, .008, 0, 0, Math.PI / 2)
      }
      if (mine) continue
      if (r() < .5) shelf(mid, cw * 1.7, foot + h * (.28 + r() * .34))
      else if (r() < .7) garment(mid + (r() - .5) * cw, foot + h * (.62 + r() * .26), h * (.25 + r() * .15))
      // Folded bedding and boxes on the floor of the bay.
      let top = foot
      for (let k = 0, n = Math.floor(r() * 3); k < n; k++) {
        const high = .04 + r() * .07
        at('carton', dim(pick(['#b08a5c', '#a88a60', '#c2a478', '#8a6c48', ...cloths])), mid + (r() - .5) * .04, top + high / 2, .062, cw * (.9 + r() * .7), high - .004, .09, 0, (r() - .5) * .07)
        top += high
      }
    }
    // Iron bars behind the glass, as most households fitted.
    if (r() < .65) {
      const iron = pick(['#5a4636', '#6f6a5c', '#3f4a44'])
      for (let px = -w / 2 + .06; px < w / 2 - .03; px += .115) at('rod', iron, px, foot + h / 2, .1585, .012, h, .012)
      for (const k of [.18, .66]) at('rod', iron, 0, foot + h * k, .1665, .01, w, .01, 0, 0, Math.PI / 2)
    }
    // Rust breaking out of the joints of the frame.
    for (let i = 0; i < 16; i++) {
      const col = 2 * Math.floor(r() * (columns / 2 + 1)), row = Math.floor(r() * 4)
      if (col === open + 1 && row < 3 && row > 0) continue
      flat('rust', '#ffffff', -w / 2 + col * cw + (r() - .5) * .02, rows[row] + (row === 0 ? .02 : -.015) - r() * .02, .2105 + i * .0001, .03 + r() * .03, .04 + r() * .08)
    }
  }

  // The corrugated hood, eaten ragged at the lip, on two straps.
  at('tin', pick(['#a29e92', '#a0826c', '#848c87']), (r() - .5) * .02, head + .14, .004, w + .14, .075, .34, 0, 0, (r() - .5) * .008)
  for (const s of [-.36, .36]) at('front', '#3a2c22', s * w, head + .068, .12, .016, .012, .2)

  // The parapet: a dark frame carrying lapped steel sheets, on an angle and raking struts.
  const low0 = foot - .62, deep = foot - .06
  at('front', '#3d3a33', 0, (low0 + deep) / 2, .077, w + .1, deep - low0, .15)
  const sheets = low ? 1 : Math.max(2, Math.round(w / .62)), sw = (w + .1) / sheets
  for (let i = 0; i < sheets; i++) {
    const px = -(w + .1) / 2 + (i + .5) * sw
    flat(r() < .5 ? 'sheet' : 'sheet2', paint, px, (low0 + deep) / 2 - r() * .005, i % 2 ? .172 : .163, sw + (sheets > 1 ? .024 : 0), deep - low0 - .012, 1)
  }
  if (!low) {
    // A later repair: an odd offcut screwed over the worst of the rust.
    if (r() < .6) {
      const on = Math.floor(r() * sheets), pw = sw * (.42 + r() * .2), ph = .18 + r() * .16, px = -(w + .1) / 2 + (on + .5) * sw, py = low0 + .06 + ph / 2 + r() * .1
      flat('sheet2', pick(['#8d9088', '#a8a291', '#7a6a58', '#6f8a86']), px, py, on % 2 ? .178 : .169, pw, ph, .5, (r() - .5) * .07)
      for (const a of [-1, 1]) for (const b of [-1, 1]) at('rod', '#4a3426', px + a * (pw / 2 - .025), py + b * (ph / 2 - .025), on % 2 ? .1815 : .1725, .012, .004, .012, Math.PI / 2)
    }
    for (let i = 0; i <= sheets; i++) {
      const px = -(w + .1) / 2 + i * sw + (i === 0 ? .016 : i === sheets ? -.016 : 0)
      // Each batten rests on whichever sheet lies uppermost at its joint.
      const on = i === 0 || (i === sheets && sheets % 2 === 1) ? .17 : .179
      at('front', paint, px, (low0 + deep) / 2, on, .03, deep - low0 - .03, .006)
      for (const py of [low0 + .05, (low0 + deep) / 2, deep - .05]) at('rod', '#5c4434', px, py, on + .0055, .014, .005, .014, Math.PI / 2)
    }
    flat('run', '#ffffff', 0, deep - .24, .1762, w * (r() < .5 ? -1 : 1), .48)
    const drop = Math.min(.45, low0 - .05 - y)
    if (drop > .1) flat('seep', '#ffffff', (r() - .5) * .1, low0 - .03 - drop / 2, .005, w * (r() < .5 ? -1 : 1), drop)
  }
  if (!low) {
    // A telephone or power flex tacked along the parapet, sagging between its clips.
    const clips = 4, cy = deep - .07 - r() * .08
    // Each span hangs by its own amount from clips put in by eye.
    const slack = Array.from({ length: clips + 1 }, () => .008 + r() * .045), rise = Array.from({ length: clips + 1 }, () => (r() - .5) * .04)
    const point = (k: number) => {
      const span = Math.min(clips - 1, Math.floor(k / 6)), t = k / 6 - span
      return [-w / 2 + .04 + (w - .08) * k / (clips * 6), cy + rise[span] * (1 - t) + rise[span + 1] * t - Math.sin(t * Math.PI) * slack[span]] as const
    }
    for (let k = 0; k < clips * 6; k++) {
      const [ax, ay] = point(k), [zx, zy] = point(k + 1)
      at('rod', '#1e1d1a', (ax + zx) / 2, (ay + zy) / 2, .19, .006, Math.hypot(zx - ax, zy - ay) + .002, .006, 0, 0, -Math.atan2(zx - ax, zy - ay))
    }
    for (let k = 0; k <= clips; k++) { const [px, py] = point(k * 6); at('front', '#8a8676', px, py, .19, .018, .022, .012) }
  }

  at('front', '#4a3a2e', 0, low0 - .019, .096, w + .12, .036, .188)
  for (const s of [-.46, 0, .46]) {
    at('front', '#3a2c22', s * w, low0 - .125, .086, .024, .024, .22, .86)
    at('front', '#3a2c22', s * w, low0 - .125, .012, .05, .17, .016)
  }

  // Some households run a pole out under the sill and hang the washing from it.
  if (r() < .22) {
    at('front', '#a89466', 0, foot - .1, .36, w * .9, .022, .022)
    for (const s of [-.42, .42]) at('front', '#4a3a2c', s * w, foot - .1, .28, .025, .025, .18)
    for (let i = 0, n = 3 + Math.floor(r() * 5); i < n; i++) {
      const ch = .3 + r() * .45
      at('cloth', pick(cloths), (r() - .5) * (w * .84), foot - .11 - ch / 2, .37, .15 + r() * .2, ch, 1, 0, (r() - .5) * .4)
    }
  }
}

/** Geometry and materials for the kinds only the band uses. `grime` is the shared mottling sheet. */
export function bandShapes(low: boolean, grime: T.Texture) {
  const standard = (parameters: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ roughness: .82, ...parameters })
  const cube = new T.BoxGeometry(1, 1, 1)

  // Old glass, seen through: sky caught in the upper part, the block opposite below it, dust and rain runs.
  const glass = (seed: number) => canvasMap(128, 192, c => {
    const q = random(seed)
    const sky = c.createLinearGradient(0, 0, 0, 192)
    sky.addColorStop(0, '#dfe7ec'); sky.addColorStop(.3 + q() * .2, '#8d9aa0'); sky.addColorStop(.62, '#3c4446'); sky.addColorStop(1, '#565048')
    c.fillStyle = sky; c.fillRect(0, 0, 128, 192)
    for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(' + (q() < .5 ? '30,34,36' : '170,168,154') + ',.28)'; c.fillRect(q() * 128, 60 + q() * 110, 6 + q() * 36, 8 + q() * 30) }
    c.fillStyle = 'rgba(255,255,255,.13)'; const slant = q() * 80
    c.beginPath(); c.moveTo(slant, 192); c.lineTo(slant + 60, 0); c.lineTo(slant + 60 + 8 + q() * 24, 0); c.lineTo(slant + 20, 192); c.fill()
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 3 ? 'rgba(52,44,30,.2)' : 'rgba(220,222,212,.22)'; c.fillRect(q() * 128, q() * 192, .5 + q() * 2, 4 + q() * q() * 70) }
    for (let i = 0; i < 260; i++) { const y = 192 - q() * q() * 60; c.fillStyle = 'rgba(96,82,58,' + q() * .45 + ')'; c.fillRect(q() * 128, y, 1 + q() * 4, 1 + q() * 3) }
    c.lineWidth = 9; c.strokeStyle = 'rgba(70,58,40,.45)'; c.strokeRect(0, 0, 128, 192)
  })
  const glazed = (seed: number) => standard({ map: glass(seed), roughness: .12, metalness: .25, transparent: true, opacity: .46, depthWrite: false })

  // A thin sheet knocked about: shallow dents and a slack belly.
  const dented = (seed: number) => {
    const q = random(seed), g = new T.PlaneGeometry(1, 1, low ? 1 : 20, low ? 1 : 14), p = g.attributes.position
    const dents = Array.from({ length: 6 }, () => [q() - .5, q() - .5, .08 + q() * .16, (q() - .5) * .007])
    if (!low) for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i)
      let z = 0
      for (const [dx, dy, size, depth] of dents) z += depth * Math.exp(-((x - dx) ** 2 + (y - dy) ** 2) / (size * size))
      p.setZ(i, Math.max(-.0035, Math.min(.0035, z)))
    }
    g.computeVertexNormals()
    return g
  }
  const sheet = (seed: number): [T.BufferGeometry, T.Material] => {
    const map = sheetPaint(seed)
    return [dented(seed + 5), standard({ map, bumpMap: map, bumpScale: .6, roughness: .55, metalness: .25 })]
  }

  const decal = (map: T.Texture) => (map.wrapS = map.wrapT = T.ClampToEdgeWrapping, standard({ map, transparent: true, depthWrite: false, roughness: .9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }))
  const blot = canvasMap(64, 128, c => {
    const q = random(19)
    for (let k = 0; k < 500; k++) { const a = q() * 6.3, d = q() * (14 + 8 * Math.sin(a * 4)); c.fillStyle = ['rgba(120,62,28,.9)', 'rgba(70,38,22,.9)', 'rgba(160,92,42,.7)'][k % 3]; c.fillRect(32 + Math.cos(a) * d, 26 + Math.sin(a) * d, 1 + q() * 3, 1 + q() * 3) }
    for (let i = 0; i < 6; i++) { const x = 22 + q() * 20, long = 30 + q() * 70, run = c.createLinearGradient(0, 30, 0, 30 + long); run.addColorStop(0, 'rgba(130,70,30,.8)'); run.addColorStop(1, 'rgba(130,70,30,0)'); c.fillStyle = run; c.fillRect(x, 30, 1 + q() * 3, long) }
  })
  const runs = canvasMap(512, 128, c => {
    const q = random(311)
    for (let i = 0; i < 110; i++) {
      const x = 4 + q() * 500, long = 12 + q() * q() * 116, run = c.createLinearGradient(0, 0, 0, long)
      const tone = i % 5 === 0 ? '128,72,34' : '30,26,18'
      run.addColorStop(0, 'rgba(' + tone + ',' + (.25 + q() * .4) + ')'); run.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = run; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 1 + q() * q() * 8, 0); c.lineTo(x + 1.5, long); c.lineTo(x + .5, long); c.fill()
    }
  })

  // Damp soaked into the render under the parapet: a soft, uneven wash with a few longer tongues.
  const damp = canvasMap(256, 128, c => {
    const q = random(97)
    const soak = c.createLinearGradient(0, 0, 0, 80)
    soak.addColorStop(0, 'rgba(34,28,20,.42)'); soak.addColorStop(1, 'rgba(34,28,20,0)')
    c.fillStyle = soak; c.fillRect(6, 0, 244, 80)
    for (let i = 0; i < 80; i++) {
      const x = 8 + q() * 236, long = 16 + q() * q() * 110, wide = 1 + q() * q() * 9, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, i % 6 ? 'rgba(30,24,16,.3)' : 'rgba(120,74,40,.3)'); run.addColorStop(1, 'rgba(30,24,16,0)')
      c.fillStyle = run; c.fillRect(x, 0, wide, long)
    }
  })

  // Corrugated tin, its lip bent and nibbled; it falls one unit over its reach, from the wall at the top.
  const tin = new T.PlaneGeometry(1, 1, low ? 40 : 360, 4)
  {
    const at = tin.attributes.position, q = random(58), bent = Array.from({ length: 14 }, () => q())
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), run = .5 - at.getY(i), k = Math.min(12.999, (x + .5) * 13), j = Math.floor(k)
      const sag = (bent[j] + (bent[j + 1] - bent[j]) * (k - j)) * run * run
      at.setXYZ(i, x, -run - sag * .35 + Math.sin(x * 30 * Math.PI * 2) * .09, -run - (run > .99 ? (q() - .5) * .025 : 0))
    }
    tin.computeVertexNormals()
  }

  // A curtain in deep pleats, gathered at the rod and uneven at the hem.
  const curtain = new T.PlaneGeometry(1, 1, low ? 4 : 30, low ? 2 : 8)
  const p = curtain.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), fall = .5 - y
    p.setXYZ(i, x * (1 - .12 * Math.sin(fall * Math.PI) * fall), y + (y < -.49 ? Math.sin(x * 17) * .018 : 0), Math.sin(x * 38 + Math.sin(y * 4)) * (.012 + fall * .008) + Math.sin(x * 11) * .004)
  }
  curtain.computeVertexNormals()
  return {
    glass: [cube, glazed(61)] as [T.BufferGeometry, T.Material],
    glass2: [cube, glazed(62)] as [T.BufferGeometry, T.Material],
    ...goodsShapes(low),
    towel: foldedTowel(low),
    room: [new T.PlaneGeometry(1, 1), roomLining(207, false)] as [T.BufferGeometry, T.Material],
    room2: [new T.PlaneGeometry(1, 1), roomLining(419, true)] as [T.BufferGeometry, T.Material],
    stone: concreteShape(low),
    timber: [cube, timberPaint()] as [T.BufferGeometry, T.Material],
    tube: [new T.CylinderGeometry(.5, .5, 1, 8), standard({ emissive: new T.Color('#fff0d0'), emissiveIntensity: 1.6 })] as [T.BufferGeometry, T.Material],
    curtain: [curtain, standard({ map: grime, side: T.DoubleSide })] as [T.BufferGeometry, T.Material],
    rod: [new T.CylinderGeometry(.5, .5, 1, low ? 4 : 7), standard({ map: grime, metalness: .3, roughness: .6 })] as [T.BufferGeometry, T.Material],
    sheet: sheet(441),
    sheet2: sheet(442),
    rust: [new T.PlaneGeometry(1, 1), decal(blot)] as [T.BufferGeometry, T.Material],
    run: [new T.PlaneGeometry(1, 1), decal(runs)] as [T.BufferGeometry, T.Material],
    seep: [new T.PlaneGeometry(1, 1), decal(damp)] as [T.BufferGeometry, T.Material],
    tin: [tin, standard({ map: grime, side: T.DoubleSide, roughness: .5, metalness: .2 })] as [T.BufferGeometry, T.Material],
  }
}
