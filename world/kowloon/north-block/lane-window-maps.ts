import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const px = 256
// Grime for one pane: runs from the head, a dirty foot and speckle.
function dirt(c: CanvasRenderingContext2D, q: () => number) {
  for (let i = 0; i < 70; i++) {
    c.fillStyle = 'rgba(24,26,12,' + (.05 + q() * .2) + ')'
    c.fillRect(q() * px, q() < .6 ? 0 : q() * px, 1 + q() * 5, 20 + q() * 150)
  }
  const foot = c.createLinearGradient(0, px, 0, px * .5)
  foot.addColorStop(0, 'rgba(30,24,8,.8)'); foot.addColorStop(1, 'rgba(30,24,8,0)')
  c.fillStyle = foot; c.fillRect(0, px * .5, px, px * .5)
  for (let i = 0; i < 1400; i++) { c.fillStyle = 'rgba(15,14,8,' + q() * .5 + ')'; c.fillRect(q() * px, q() * px, 2, 2) }
}

// Dust on glass over an unlit room: nearly black, a little grey where hands and rain have not reached.
function unlit(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = '#0b0b0c'; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(120,108,100,' + q() * .07 + ')'; c.beginPath(); c.arc(q() * px, q() * px, 3 + q() * 22, 0, 7); c.fill() }
    dirt(c, q)
  })
}

// A flat colour gone blotchy with dirt, for iron, cable and painted infill.
function stained(base: string, seed: number, mark: string, count: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    for (let i = 0; i < count; i++) { c.fillStyle = mark; c.beginPath(); c.arc(q() * px, q() * px, 2 + q() * 14, 0, 7); c.fill() }
  })
}

// Rough render round an opening: w and h are the opening, j the width of render, all in metres.
export const renderSpec = {
  barred: { w: .4, h: 1.06, j: .14, tone: '#736a4e' }, steel: { w: .46, h: 1.04, j: .12, tone: '#837f86' },
  grille: { w: .48, h: 1.08, j: .15, tone: '#878074' }, timber: { w: .66, h: .96, j: .14, tone: '#a3928a' },
  shutter: { w: .62, h: .86, j: .17, tone: '#837e82' }, casement: { w: .7, h: .9, j: .2, tone: '#8d8478' },
}
// A soft round patch, the unit of lumps, damp and haze.
function blot(c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
}
// lumps is 1 for broken render and near 0 for plaster trowelled smooth.
function render({ w, h, j, tone }: { w: number, h: number, j: number, tone: string }, seed: number, lumps = 1) {
  const ppm = 420, cw = Math.round((w + j * 2) * ppm), ch = Math.round((h + j * 2) * ppm), edge = j * ppm
  const map = canvasMap(cw, ch, c => {
    const q = random(seed)
    // A wandering outline, so the patch ends in broken plaster and not a ruled edge.
    const side = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => {
      let d = edge * .15
      for (let i = 0; i < 40; i++) { const t = i / 40; d = Math.max(0, Math.min(edge * .4 * lumps, d + (q() - .5) * edge * .14 * lumps)); c.lineTo(ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d) }
    }
    c.beginPath(); side(0, 0, cw, 0, 0, 1); side(cw, 0, cw, ch, -1, 0); side(cw, ch, 0, ch, 0, -1); side(0, ch, 0, 0, 1, 0); c.closePath(); c.clip()
    c.fillStyle = tone; c.fillRect(0, 0, cw, ch)
    // Lumps lit from above: a pale crown with its shadow just under it.
    for (let i = 0; i < 260; i++) { const x = q() * cw, y = q() * ch, r = 5 + q() * 22; blot(c, x, y, r, '255,240,215', .2 * lumps); blot(c, x, y + r * .7, r, '25,18,10', .24 * lumps) }
    for (let i = 0; i < 24; i++) blot(c, q() * cw, q() * ch, 25 + q() * 70, '35,26,14', .3)
    for (let i = 0; i < 9000; i++) { c.fillStyle = q() < .5 ? 'rgba(255,245,225,.16)' : 'rgba(30,24,16,.22)'; c.fillRect(q() * cw, q() * ch, 1.5, 1.5) }
    // The opening itself, its arris chipped.
    c.clearRect(edge, edge, w * ppm, h * ppm)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 46; i++) {
      const up = q() < .5, t = q(), far = q() < .5 ? 0 : 1
      c.beginPath(); c.arc(edge + (up ? t : far) * w * ppm, edge + (up ? far : t) * h * ppm, 2 + q() * 7, 0, 7); c.fill()
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return map
}

// Speckled, rippled glass with soft dirt and no ruled streaks (P13, P24). alpha haze lies over the base.
function mottled(seed: number, base: string) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 90; i++) blot(c, q() * px, q() * px, 14 + q() * 50, q() < .6 ? '30,36,26' : '225,235,215', .28)
    for (let i = 0; i < 3200; i++) { c.fillStyle = q() < .5 ? 'rgba(235,245,225,.35)' : 'rgba(30,45,38,.38)'; c.beginPath(); c.arc(q() * px, q() * px, 1 + q() * 2.5, 0, 7); c.fill() }
    for (let i = 0; i < 14; i++) blot(c, q() * px, q() * px, 16 + q() * 44, '35,28,12', .25 + q() * .3)
  })
}

// Old clear glass with a dim room behind: a soft fall of light, a slanted reflection and a film of dust.
function seeThrough(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed), g = c.createLinearGradient(0, 0, px * q(), px)
    g.addColorStop(0, '#46524e'); g.addColorStop(1, '#1d201f')
    c.fillStyle = g; c.fillRect(0, 0, px, px)
    // Shapes in the room, out of focus.
    for (let i = 0; i < 5; i++) blot(c, q() * px, q() * px, 40 + q() * 60, q() < .5 ? '5,6,6' : '130,120,100', .4)
    c.fillStyle = 'rgba(200,215,210,.12)'
    const x = q() * px
    c.beginPath(); c.moveTo(x, px); c.lineTo(x + 70, 0); c.lineTo(x + 100, 0); c.lineTo(x + 30, px); c.fill()
    for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(190,180,160,' + q() * .25 + ')'; c.fillRect(q() * px, q() * px, 1.5, 1.5) }
  })
}

// A torn rag: it hangs in a curve, frayed and thinning to a point. The rest of the plane is cut away.
function rag(seed: number) {
  return canvasMap(64, px, c => {
    const q = random(seed)
    c.fillStyle = '#b4a586'
    c.beginPath(); c.moveTo(14, 0); c.lineTo(44, 0)
    c.bezierCurveTo(66, 80, 20, 130, 42, px)
    for (let y = px - 24; y > 0; y -= 24) c.lineTo(8 + Math.sin(y / 46) * 12 + q() * 12, y)
    c.closePath(); c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 40; i++) blot(c, q() * 64, q() * px, 6 + q() * 18, '45,36,22', .55)
  })
}

// Square welded wire at 1.5 cm, one tile 0.24 m across, sagging, dull and clotted with dirt (P33).
export const meshTile = .24
function wire() {
  return canvasMap(px, px, c => {
    const q = random(19), cell = px / 16
    c.lineWidth = 2; c.strokeStyle = '#77716a'
    for (let k = 0; k < 16; k++) for (const up of [true, false]) {
      c.beginPath()
      for (let i = 0; i <= 16; i++) {
        // The ends meet the next tile square; the middle wanders.
        const v = k * cell + 2 + (i % 16 ? (q() - .5) * 3 : 0), t = i * cell
        if (up) c.lineTo(v, t); else c.lineTo(t, v)
      }
      c.stroke()
    }
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 160; i++) blot(c, q() * px, q() * px, 8 + q() * 26, q() < .25 ? '95,62,40' : '30,28,24', .5)
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 40; i++) blot(c, q() * px, q() * px, 3 + q() * 7, '40,34,24', .9)
  })
}

export function windowMaterials() {
  const flat = (map: T.Texture, glow = 0, cast = '#ffffff') => new T.MeshLambertMaterial({ map, emissive: glow ? cast : '#000000', emissiveMap: glow ? map : null, emissiveIntensity: glow })
  const cut = (map: T.Texture, glow = 0, cast = '#ffffff') => Object.assign(flat(map, glow, cast), { alphaTest: .4, side: T.DoubleSide })
  // Render takes a little light of its own, or the surround is lost in the dark of the lane.
  const wall = (name: keyof typeof renderSpec, seed: number, cast = '#ffffff', lumps = 1) => cut(render(renderSpec[name], seed, lumps), name === 'shutter' ? .02 : .06, cast)
  return {
    void: flat(unlit(53), .1), flat: flat(stained('#161416', 3, 'rgba(60,52,60,.06)', 120), .08),
    pale: flat(mottled(31, '#a3ab9a'), .17, '#d6dcc8'), paleDim: flat(mottled(47, '#8d958a'), .1, '#c6ccc0'), paleLow: flat(mottled(83, '#97a094'), .13, '#d0d4c4'),
    frost: flat(mottled(59, '#cdd6cc'), .5), frostShade: flat(mottled(67, '#6c7a74'), .2),
    glass: flat(seeThrough(61), .16), glassLow: flat(seeThrough(89), .09), haze: flat(mottled(61, '#6d6660'), .09),
    paint: flat(stained('#c4a498', 11, 'rgba(110,84,66,.12)', 60), .12), rag: cut(rag(71), .12),
    rust: flat(stained('#2b231d', 7, 'rgba(96,54,28,.3)', 90), .08), black: flat(stained('#151312', 17, 'rgba(128,62,24,.4)', 60), .06),
    glint: flat(stained('#d8ccae', 13, 'rgba(70,58,40,.3)', 60), .28),
    cable: flat(stained('#141312', 9, 'rgba(70,60,50,.3)', 60)),
    mesh: cut(wire(), .12),
    barred: wall('barred', 101, '#e4e0c0'), steel: wall('steel', 103, '#d8d0e4'), grille: wall('grille', 107),
    timber: wall('timber', 109), shutter: wall('shutter', 113, '#e4dee6', .25), casement: wall('casement', 127),
  }
}
export type WindowMaterials = ReturnType<typeof windowMaterials>
