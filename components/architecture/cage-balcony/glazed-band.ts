import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The glazed window band over a painted sheet-metal parapet (P44). It is a shallow box built out from the wall:
// a room lining at the back, household things behind window bars, then old glass in timber casements, so an open
// or missing light shows real depth. All distances `out` are measured from the wall face toward the street.
export type BandKind = 'pane' | 'glass' | 'glass2' | 'room' | 'curtain' | 'crock' | 'hung' | 'rod' | 'sheet' | 'sheet2' | 'rust' | 'run' | 'seep' | 'tin' | 'front' | 'cloth'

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

  flat('room', pick(['#8a7e6a', '#6f7a70', '#857464']), 0, foot + h / 2, .006, w, h)
  // Concrete jambs, head and a drip sill; their faces and ends are all stepped so none lie together.
  for (const s of [-1, 1]) at('front', '#8d877a', s * (w / 2 + .03), foot + h / 2, .116, .06, h, .228)
  at('front', '#9a9486', 0, head + .03, .119, w + .13, .06, .234)
  at('front', '#9a9486', 0, foot - .03, .136, w + .14, .06, .268)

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
  for (let i = 0; i <= columns; i += 2) at('front', frame, -w / 2 + i * cw, foot + h / 2, .192, .042, h, .03)
  for (const [k, py] of rows.entries()) {
    const spans = k === 1 && !low ? [[-w / 2, -w / 2 + open * cw], [-w / 2 + (open + 1) * cw, w / 2]] : [[-w / 2, w / 2]]
    for (const [a, b] of spans) at('front', frame, (a + b) / 2, k === 0 ? py + .019 : k === 3 ? py - .019 : py, .193, b - a, k === 2 ? .044 : .038, .031)
  }
  for (let i = 0; i < columns; i++) {
    if (low) { if (i % 2) at('front', frame, -w / 2 + i * cw, foot + h / 2, .19, .024, h, .016); continue }
    for (let k = 0; k < 3; k++) {
      if (i === open && k < 2) continue
      const py = (rows[k] + rows[k + 1]) / 2, ph = rows[k + 1] - rows[k]
      for (const s of [-1, 1]) at('front', frame, cx(i) + s * (cw / 2 - .02), py, .19, .022, ph - .03, .016)
      for (const s of [-1, 1]) at('front', frame, cx(i), py + s * (ph / 2 - .028), .1895, cw - .05, .022, .015)
      // A glazing bar across the two tall rows.
      if (k < 2) at('front', frame, cx(i), py + (r() - .5) * .008, .185, cw - .05, .012, .006)
    }
    if (i !== open && i % 2 === 0) at('front', '#3c332a', cx(i) + cw / 2 - .02, foot + h * .34, .206, .014, .07, .014, 0, 0, r() < .3 ? .9 : 0)
  }

  if (!low) {
    // The open sash: hung on the left, pushed out on its stay, with its own glass, bar, hinges and catch.
    const turn = .75 + r() * .55, leaf = cw - .03, tall = rows[2] - rows[0] - .07, mid = rows[0] + .042 + tall / 2
    const hx = -w / 2 + open * cw + .022, hz = .225
    const on = (kind: BandKind, c: string, along: number, py: number, off: number, sx: number, sy: number, sz: number) =>
      at(kind, c, hx + Math.cos(turn) * along - Math.sin(turn) * off, py, hz + Math.sin(turn) * along + Math.cos(turn) * off, sx, sy, sz, 0, turn)
    for (const along of [.014, leaf - .014]) on('front', frame, along, mid, 0, .028, tall, .026)
    for (const [py, high] of [[mid - tall / 2 + .018, .036], [mid, .014], [mid + tall / 2 - .016, .032]]) on('front', frame, leaf / 2, py, 0, leaf - .056, high, .022)
    for (const s of [-1, 1]) on('glass', tint, leaf / 2, mid + s * tall / 4, 0, leaf - .052, tall / 2 - .04, .004)
    for (const s of [-1, 1]) on('front', '#3c2e24', .002, mid + s * tall * .38, .018, .022, .06, .012)
    on('front', '#3c332a', leaf - .014, mid, .022, .016, .07, .016)
    // The stay runs from the sill out to the foot of the sash.
    const endX = hx + Math.cos(turn) * leaf * .7, endOut = hz + Math.sin(turn) * leaf * .7
    const fromX = hx + leaf * .9, long = Math.hypot(endX - fromX, endOut - .235)
    at('front', '#4a3a2c', (endX + fromX) / 2, foot + .034, (endOut + .235) / 2, .01, .01, long, 0, Math.atan2(endX - fromX, .235 - endOut))

    // Inside: a shelf of jars, clothes on hangers, curtains drawn part across and things stood along the sill.
    const crocks = (from: number, to: number, base: number) => {
      for (let px = from + .04; px < to - .04; px += .085 + r() * .06) {
        const size = .06 + r() * .08, thick = .045 + r() * .03
        at('crock', dim(pick(['#c9c6b8', '#a86448', '#4a6a52', '#3d6ea0', '#b5332a', '#d8d2c4', '#8a7a52']), .7), px, base + size / 2, .065, thick, size, thick, 0, r() * 6.3)
      }
    }
    const shelf = (mid: number, wide: number, py: number) => {
      at('front', dim('#8a6c48'), mid, py, .058, wide, .022, .084)
      for (const s of [-1, 1]) at('front', dim('#5a4630'), mid + s * wide * .4, py - .04, .04, .018, .058, .05)
      crocks(mid - wide / 2, mid + wide / 2, py + .011)
    }
    const garment = (mid: number, top: number, high: number) => {
      at('rod', dim('#a89466'), mid, top + .012, .09, .006, .25, .006, 0, 0, Math.PI / 2)
      at('rod', dim('#77766a'), mid, top + .045, .09, .004, .065, .004)
      flat('hung', dim(pick(cloths), .7), mid, top - high / 2, .09, .25, high, .7)
    }
    const ox = cx(open)
    shelf(ox, cw * .92, foot + h * .3)
    garment(ox, foot + h * .8, h * .3)
    crocks(ox - cw / 2, ox + cw / 2, foot + .002)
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
        at('front', dim(pick([...cloths, '#8a6c48', '#a88a60'])), mid + (r() - .5) * .04, top + high / 2, .055, cw * (.9 + r() * .7), high - .004, .09, 0, (r() - .5) * .12)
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

  // The lining of the room behind: stained limewash, darker up under the head, with the shapes of furniture.
  const lining = canvasMap(512, 256, c => {
    const q = random(207)
    c.fillStyle = '#948c7c'; c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 90; i++) { const x = q() * 512, y = q() * 256, R = 8 + q() * 40, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, q() < .6 ? 'rgba(40,32,22,.3)' : 'rgba(220,214,194,.22)'); g.addColorStop(1, 'rgba(60,52,40,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 7; i++) {
      const x = i * 74 + q() * 30, wide = 26 + q() * 44, top = 60 + q() * 120
      c.fillStyle = ['#3a2e22', '#4a3a2a', '#2c2c28'][i % 3]; c.fillRect(x, top, wide, 256 - top)
      c.fillStyle = 'rgba(190,170,130,.2)'; for (let y = top + 6; y < 250; y += 22) c.fillRect(x + 3, y, wide - 6, 2)
    }
    const shade = c.createLinearGradient(0, 0, 0, 256)
    shade.addColorStop(0, 'rgba(8,6,4,.85)'); shade.addColorStop(.45, 'rgba(8,6,4,.35)'); shade.addColorStop(1, 'rgba(8,6,4,.15)')
    c.fillStyle = shade; c.fillRect(0, 0, 512, 256)
  })

  // Painted sheet: chalked paint, rust eating up from the foot and out of the fixings, weeping below each patch.
  const sheeting = (seed: number) => canvasMap(256, 256, c => {
    const q = random(seed)
    c.fillStyle = '#e9e7e0'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 110; i++) { const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 50, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(96,100,88,.16)' : 'rgba(255,255,250,.4)'); g.addColorStop(1, 'rgba(180,180,170,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(58,50,38,' + (.08 + q() * .16) + ')'; c.fillRect(q() * 256, q() * 180, .6 + q() * 2, 14 + q() * 90) }
    const flakes = ['rgba(128,68,32,.85)', 'rgba(82,44,26,.85)', 'rgba(166,98,48,.6)']
    for (let i = 0; i < 17; i++) {
      const foot = i < 11, x = q() * 256, y = foot ? 256 - q() * q() * 40 : q() * 190, R = foot ? 5 + q() * q() * 24 : 2 + q() * q() * 12
      const run = c.createLinearGradient(0, y, 0, y + 16 + R * 4); run.addColorStop(0, 'rgba(146,84,40,.42)'); run.addColorStop(1, 'rgba(146,84,40,0)')
      c.fillStyle = run; c.fillRect(x - R * .35, y, R * .7, 16 + R * 4)
      // Each patch is several ragged lobes strung sideways, pale where the paint has lifted round them.
      for (let lobe = 0, n = 2 + Math.floor(q() * 4); lobe < n; lobe++) {
        const lx = x + (q() - .5) * R * 2.6, ly = y + (q() - .5) * R * .9, size = R * (.25 + q() * .6)
        for (let k = 0; k < size * size * 1.6 + 14; k++) {
          const a = q() * 6.3, d = Math.pow(q(), .7) * size * (1 + .45 * Math.sin(a * 3 + lobe) + .3 * Math.sin(a * 7 + i))
          c.fillStyle = q() < .1 ? 'rgba(224,206,168,.6)' : flakes[k % 3]
          c.fillRect(lx + Math.cos(a) * d * 1.3, ly + Math.sin(a) * d * .75, .6 + q() * 1.5, .6 + q() * 1.5)
        }
      }
    }
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? 'rgba(255,252,236,.5)' : 'rgba(96,58,36,.45)'; c.fillRect(q() * 256, q() * 256, 3 + q() * q() * 30, .8) }
  })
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
    const map = sheeting(seed)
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
  const tin = new T.PlaneGeometry(1, 1, low ? 40 : 200, 4)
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
  // Jars, tins and bottles: a shouldered body with a neck and lid.
  const crock = new T.LatheGeometry([[0, -.5], [.42, -.5], [.5, -.42], [.5, .14], [.42, .27], [.22, .33], [.22, .43], [.29, .45], [.29, .5], [0, .5]].map(([a, b]) => new T.Vector2(a, b)), low ? 6 : 12)

  return {
    glass: [cube, glazed(61)] as [T.BufferGeometry, T.Material],
    glass2: [cube, glazed(62)] as [T.BufferGeometry, T.Material],
    room: [new T.PlaneGeometry(1, 1), standard({ map: lining, roughness: .95 })] as [T.BufferGeometry, T.Material],
    curtain: [curtain, standard({ map: grime, side: T.DoubleSide })] as [T.BufferGeometry, T.Material],
    crock: [crock, standard({ roughness: .35 })] as [T.BufferGeometry, T.Material],
    rod: [new T.CylinderGeometry(.5, .5, 1, low ? 4 : 7), standard({ map: grime, metalness: .3, roughness: .6 })] as [T.BufferGeometry, T.Material],
    sheet: sheet(441),
    sheet2: sheet(442),
    rust: [new T.PlaneGeometry(1, 1), decal(blot)] as [T.BufferGeometry, T.Material],
    run: [new T.PlaneGeometry(1, 1), decal(runs)] as [T.BufferGeometry, T.Material],
    seep: [new T.PlaneGeometry(1, 1), decal(damp)] as [T.BufferGeometry, T.Material],
    tin: [tin, standard({ map: grime, side: T.DoubleSide, roughness: .5, metalness: .2 })] as [T.BufferGeometry, T.Material],
  }
}
