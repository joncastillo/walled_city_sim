import * as T from 'three'
import { random } from '../../../../engine/objects'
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
  barred: { w: .4, h: 1.06, j: .07, tone: '#3e3022' }, steel: { w: .42, h: 1.04, j: .12, tone: '#837f86' },
  grille: { w: .48, h: 1.08, j: .15, tone: '#878074' }, timber: { w: .66, h: .96, j: .14, tone: '#a3928a' },
  shutter: { w: .62, h: .86, j: .17, tone: '#6c5c66' }, casement: { w: .7, h: .9, j: .2, tone: '#565048' },
}
// A soft round patch, the unit of lumps, damp and haze.
function blot(c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
}
// lumps is 1 for broken render and near 0 for plaster trowelled smooth.
function render({ w, h, j, tone }: { w: number, h: number, j: number, tone: string }, seed: number, lumps = 1, speckle = 1) {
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
    for (let i = 0; i < 9000 * speckle; i++) { c.fillStyle = q() < .5 ? 'rgba(255,245,225,.16)' : 'rgba(30,24,16,.22)'; c.fillRect(q() * cw, q() * ch, 1.5, 1.5) }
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
// grain below 1 softens the speckle.
function mottled(seed: number, base: string, grain = 1) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 90; i++) blot(c, q() * px, q() * px, 14 + q() * 50, q() < .6 ? '30,36,26' : '225,235,215', .28)
    for (let i = 0; i < 3200; i++) { c.fillStyle = q() < .5 ? 'rgba(235,245,225,' + .35 * grain + ')' : 'rgba(30,45,38,' + .38 * grain + ')'; c.beginPath(); c.arc(q() * px, q() * px, 1 + q() * 2.5, 0, 7); c.fill() }
    for (let i = 0; i < 14; i++) blot(c, q() * px, q() * px, 16 + q() * 44, '35,28,12', .25 + q() * .3)
  })
}

// Rippled obscured glass, lit from behind: hard wavy ridges, pits and fly dirt (P13).
function rippled(seed: number, base: string) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    c.lineWidth = 3
    for (let x = -10; x < px + 10; x += 9) for (const [dx, tone] of [[0, 'rgba(245,250,240,.55)'], [3.5, 'rgba(30,44,40,.5)']] as const) {
      c.strokeStyle = tone
      c.beginPath()
      for (let y = 0; y <= px; y += 8) c.lineTo(x + dx + Math.sin(y / 17 + x) * 3.5 + (q() - .5) * 3, y)
      c.stroke()
    }
    for (let i = 0; i < 14; i++) blot(c, q() * px, q() * px, 20 + q() * 60, q() < .6 ? '20,26,18' : '255,255,245', .4)
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(14,12,6,' + (.3 + q() * .6) + ')'; c.beginPath(); c.arc(q() * px, q() * px, .6 + q() * q() * 4, 0, 7); c.fill() }
  })
}

// Old clear glass with a dim room behind: a soft fall of light, a slanted reflection and a film of dust.
function seeThrough(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed), g = c.createLinearGradient(0, 0, px * q(), px)
    g.addColorStop(0, '#46524e'); g.addColorStop(1, '#1d201f')
    c.fillStyle = g; c.fillRect(0, 0, px, px)
    // Shapes in the room, out of focus.
    for (let i = 0; i < 7; i++) blot(c, q() * px, q() * px, 25 + q() * 80, q() < .65 ? '5,6,6' : '110,104,90', .28)
    // Dust that has settled unevenly and run.
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(170,158,136,' + q() * .16 + ')'; c.fillRect(q() * px, q() * px, 3 + q() * 20, 20 + q() * 120) }
    c.fillStyle = 'rgba(200,215,210,.12)'
    const x = q() * px
    c.beginPath(); c.moveTo(x, px); c.lineTo(x + 70, 0); c.lineTo(x + 100, 0); c.lineTo(x + 30, px); c.fill()
    for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(190,180,160,' + q() * .25 + ')'; c.fillRect(q() * px, q() * px, 1.5, 1.5) }
  })
}

// Obscured glass with the day behind it: soft wavy ripples, dim shapes showing through and black specks (P13).
function obscured(seed: number, base: string) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 12; i++) blot(c, q() * px, q() * px, 30 + q() * 70, q() < .6 ? '50,56,48' : '255,255,250', .45)
    for (let i = 0; i < 1100; i++) {
      const x = q() * px, y = q() * px, r = 3 + q() * 8
      c.lineWidth = 1 + q()
      c.strokeStyle = q() < .55 ? 'rgba(255,255,250,.45)' : 'rgba(60,70,62,.32)'
      c.beginPath(); c.arc(x, y, r, q() * 6, q() * 6 + 2.4); c.stroke()
    }
    for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(16,14,8,' + (.4 + q() * .6) + ')'; c.beginPath(); c.arc(q() * px, q() * px, .5 + q() * q() * 3.5, 0, 7); c.fill() }
  })
}

// Flat grey glass under a fine even speckle of old dust, darker towards the foot (P24).
function speckled(seed: number, base: string) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 40; i++) blot(c, q() * px, q() * px, 20 + q() * 50, q() < .4 ? '40,30,50' : '235,235,228', .14)
    for (let i = 0; i < 2200; i++) { c.fillStyle = 'rgba(248,248,240,' + q() * .7 + ')'; c.beginPath(); c.arc(q() * px, q() * px, .5 + q() * 1.6, 0, 7); c.fill() }
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(28,20,24,' + q() * .55 + ')'; c.beginPath(); c.arc(q() * px, q() * px, .5 + q() * q() * 3.5, 0, 7); c.fill() }
    for (let i = 0; i < 9000; i++) { c.fillStyle = q() < .5 ? 'rgba(235,235,228,' + q() * .5 + ')' : 'rgba(35,28,40,' + q() * .5 + ')'; c.fillRect(q() * px, q() * px, 1.5, 1.5) }
    // The pale, lumpy wall behind shows unevenly through the glass.
    for (let i = 0; i < 34; i++) { const x = q() * px, y = q() * px, r = 10 + q() * 34; blot(c, x, y, r, '245,244,232', .42); blot(c, x, y + r * .8, r, '70,62,80', .2) }
    const foot = c.createLinearGradient(0, px, 0, px * .45)
    foot.addColorStop(0, 'rgba(58,18,84,.6)'); foot.addColorStop(1, 'rgba(58,18,84,0)')
    c.fillStyle = foot; c.fillRect(0, 0, px, px)
  })
}

// Dark see-through glass: something dim far inside, fine dust thickening to the foot, short runs from the head (U14).
function dusty(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = '#181215'; c.fillRect(0, 0, px, px)
    c.filter = 'blur(3px)'
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(112,90,94,' + (.12 + q() * .18) + ')'; c.fillRect(q() * px, q() * px, 8 + q() * 40, 40 + q() * 150) }
    c.filter = 'none'
    for (let i = 0; i < 2600; i++) { const low = q() < .6; c.fillStyle = 'rgba(190,162,166,' + q() * (low ? .34 : .14) + ')'; c.fillRect(q() * px, low ? px - q() * q() * px * .5 : q() * px, 1.5, 1.5) }
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(176,150,156,' + (.05 + q() * .13) + ')'; c.fillRect(q() * px, 0, 1 + q() * 2, 20 + q() * q() * 180) }
    const edge = c.createLinearGradient(0, px, 0, px * .75)
    edge.addColorStop(0, 'rgba(170,140,146,.45)'); edge.addColorStop(1, 'rgba(170,140,146,0)')
    c.fillStyle = edge; c.fillRect(0, 0, px, px)
  })
}

// One sheet for the whole steel window, so no two panes carry the same grime: pale wall behind, violet dirt creeping up (P24).
function steelSheet(seed: number) {
  return canvasMap(168, 416, c => {
    const q = random(seed)
    c.fillStyle = '#a2a29e'; c.fillRect(0, 0, 168, 416)
    for (let i = 0; i < 90; i++) { const x = q() * 168, y = q() * 416, r = 8 + q() * 34; blot(c, x, y, r, '240,240,228', .45); blot(c, x, y + r * .8, r, '66,60,76', .25) }
    for (let i = 0; i < 170; i++) { const up = q() * q(); blot(c, q() * 168, 416 - up * 380, 8 + q() * 36, '48,34,58', .34 * (1 - up)) }
    // Grime in ragged clumps of every size, thicker towards the frame; nothing ruled or repeated.
    for (let i = 0; i < 70; i++) {
      const x = q() < .5 ? q() * q() * 90 : 168 - q() * q() * 90, y = q() * 416
      for (let k = 2 + q() * 14; k > 0; k--) blot(c, x + (q() - .5) * 34, y + (q() - .5) * 46, 2 + q() * q() * 17, q() < .7 ? '38,28,42' : '70,48,34', .2 + q() * .3)
    }
    for (let i = 0; i < 6000; i++) { c.fillStyle = q() < .5 ? 'rgba(220,220,214,' + q() * .25 + ')' : 'rgba(34,26,40,' + q() * .5 + ')'; c.fillRect(q() * 168, q() * 416, 1, 1) }
  })
}

// A heavy jamb of the same timber, its edges knocked about.
function jambWood(seed: number) {
  const map = grain(seed), c = (map.image as HTMLCanvasElement).getContext('2d')!, q = random(seed + 1)
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 34; i++) { c.beginPath(); c.arc(q() < .5 ? 0 : 64, q() * 512, 5 + q() * q() * 25, 0, 7); c.fill() }
  c.globalCompositeOperation = 'source-over'
  // Bruises and missing flakes within the face, dark where the old wood shows.
  c.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 16; i++) { const x = q() * 64, y = q() * 512, r = 3 + q() * 10; blot(c, x, y, r * 1.6, '46,26,22', .95); blot(c, x, y + r, r, '240,222,214', .25) }
  c.globalCompositeOperation = 'source-over'
  map.needsUpdate = true
  return map
}

// Bare weathered timber: long wandering grain, splits, knots and the last of a pinkish paint (U14).
function grain(seed: number) {
  return canvasMap(64, 512, c => {
    const q = random(seed)
    c.fillStyle = '#9c8884'; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 26; i++) blot(c, q() * 64, q() * 512, 15 + q() * 50, q() < .5 ? '70,50,48' : '200,184,182', .4)
    for (let i = 0; i < 60; i++) {
      let x = q() * 64, y = q() * 512
      c.strokeStyle = q() < .7 ? 'rgba(52,34,30,' + (.2 + q() * .5) + ')' : 'rgba(222,208,204,.45)'
      c.lineWidth = .7 + q() * q() * 3
      c.beginPath(); c.moveTo(x, y)
      for (let k = 2 + q() * 14; k > 0; k--) { x += (q() - .5) * 3; y += 12; c.lineTo(x, y) }
      c.stroke()
    }
    for (let i = 0; i < 5; i++) blot(c, q() * 64, q() * 512, 3 + q() * 5, '40,24,20', .9)
    for (let i = 0; i < 1800; i++) { c.fillStyle = 'rgba(40,28,24,' + q() * .45 + ')'; c.fillRect(q() * 64, q() * 512, 1.5, 2) }
  }, true)
}

// An old oil drum: pressed ribs, rust blooms and runs, dirt at the foot (P24).
function ribbed(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = '#4a2c38'; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 40; i++) blot(c, q() * px, q() * px, 8 + q() * 36, q() < .6 ? '120,58,34' : '24,16,26', .5)
    for (const y of [34, 58, 124, 148, 212]) { c.fillStyle = 'rgba(190,120,96,.6)'; c.fillRect(0, y, px, 5); c.fillStyle = 'rgba(8,2,6,.85)'; c.fillRect(0, y + 5, px, 8) }
    for (let i = 0; i < 70; i++) blot(c, q() * px, [34, 58, 124, 148, 212][i % 5] + q() * 24, 3 + q() * 11, '150,72,28', .75)
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(130,66,30,' + q() * .4 + ')'; c.fillRect(q() * px, q() * px, 1 + q() * 3, 10 + q() * 60) }
    for (let i = 0; i < 3000; i++) { c.fillStyle = q() < .5 ? 'rgba(140,86,60,.3)' : 'rgba(10,6,10,.35)'; c.fillRect(q() * px, q() * px, 1.5, 1.5) }
  })
}

// A torn rag: it hangs in a curve, frayed and thinning to a point. The rest of the plane is cut away.
function rag(seed: number) {
  return canvasMap(64, px, c => {
    const q = random(seed)
    c.fillStyle = '#b4a586'
    c.beginPath(); c.moveTo(14, 0); c.lineTo(44, 0)
    c.bezierCurveTo(84, 90, -6, 150, 50, px)
    for (let y = px - 24; y > 0; y -= 24) c.lineTo(8 + Math.sin(y / 46) * 12 + q() * 12, y)
    c.closePath(); c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 40; i++) blot(c, q() * 64, q() * px, 6 + q() * 18, '45,36,22', .55)
  })
}

// Square welded wire at 1.5 cm, one tile 0.24 m across, sagging, dull and clotted with dirt (P33).
export const meshTile = .24
function wire(rust = true) {
  return canvasMap(px, px, c => {
    const q = random(19), cell = px / 16
    c.lineWidth = 2; c.strokeStyle = '#4c4943'
    for (let k = 0; k < 16; k++) for (const up of [true, false]) {
      c.beginPath()
      for (let i = 0; i <= 16; i++) {
        // The ends meet the next tile square; the middle wanders.
        const v = k * cell + 2 + (i % 16 ? (q() - .5) * 5 : 0), t = i * cell
        if (up) c.lineTo(v, t); else c.lineTo(t, v)
      }
      c.stroke()
    }
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; rust && i < 160; i++) blot(c, q() * px, q() * px, 8 + q() * 26, q() < .25 ? '95,62,40' : '30,28,24', .5)
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; rust && i < 40; i++) blot(c, q() * px, q() * px, 3 + q() * 7, '40,34,24', .9)
  })
}

export function windowMaterials() {
  const flat = (map: T.Texture, glow = 0, cast = '#ffffff') => new T.MeshLambertMaterial({ map, emissive: glow ? cast : '#000000', emissiveMap: glow ? map : null, emissiveIntensity: glow })
  const cut = (map: T.Texture, glow = 0, cast = '#ffffff') => Object.assign(flat(map, glow, cast), { alphaTest: .4, side: T.DoubleSide })
  // Render takes a little light of its own, or the surround is lost in the dark of the lane.
  const wall = (name: keyof typeof renderSpec, seed: number, cast = '#ffffff', lumps = 1) => cut(render(renderSpec[name], seed, lumps, name === 'shutter' ? .15 : 1), name === 'shutter' ? .1 : name === 'barred' ? .05 : name === 'casement' ? .04 : .06, cast)
  return {
    void: flat(unlit(53), .1, '#ffd0a0'), flat: flat(stained('#141218', 3, 'rgba(80,72,90,.03)', 60), .08, '#b8a8e8'),
    pale: flat(mottled(31, '#939a8c', .5), .13, '#c0a4f0'), paleDim: flat(mottled(47, '#7e857c', .5), .08, '#b092ee'), paleLow: flat(mottled(83, '#878f84', .5), .1, '#b89cee'),
    frost: Object.assign(flat(obscured(59, '#b4b6aa'), .62, '#fff4e0'), { color: new T.Color('#f0dcc0') }), frostShade: Object.assign(flat(obscured(67, '#74776c'), .32, '#fff4e0'), { color: new T.Color('#e0ccb0') }),
    cord: flat(stained('#8a6a44', 43, 'rgba(50,34,20,.4)', 60), .14), steelRust: flat(stained('#4a3a2c', 45, 'rgba(140,76,32,.45)', 130), .14),
    ribbed: Object.assign(flat(ribbed(37), .09, '#b490ec'), { color: new T.Color('#6e5e76') }),
    dustB: flat(dusty(131), .2), dustC: flat(dusty(151), .15),
    speck: flat(speckled(31, '#aaaaa6'), .24, '#d8d4e0'), speckDim: flat(speckled(47, '#96968f'), .18, '#ccc4dc'),
    dust: flat(dusty(61), .2), dustLow: flat(dusty(89), .12), grain: flat(grain(23), .17, '#ffd4dc'), jamb: cut(jambWood(29), .13, '#ffd4dc'), drum: flat(stained('#46283c', 37, 'rgba(34,14,26,.25)', 130), .13),
    iron: flat(stained('#8f897e', 41, 'rgba(50,40,30,.35)', 90), .14),
    glass: flat(seeThrough(61), .15), glassLow: flat(seeThrough(89), .09), glassDust: flat(seeThrough(97), .2), glassDull: flat(seeThrough(131), .12),
    wood: flat(stained('#b9a89a', 23, 'rgba(90,70,56,.22)', 110), .24), sheen: flat(stained('#8d8468', 29, 'rgba(50,44,30,.4)', 60), .12), haze: flat(mottled(61, '#6d6660'), .09),
    paint: flat(stained('#c4a498', 11, 'rgba(110,84,66,.12)', 60), .12), rag: cut(rag(71), .12), oldRag: Object.assign(cut(rag(73), .05), { color: new T.Color('#8a7a62') }),
    rust: flat(stained('#34241a', 7, 'rgba(132,66,26,.5)', 110), .1), black: flat(stained('#17120f', 17, 'rgba(150,72,26,.65)', 150), .12),
    glint: flat(stained('#d8ccae', 13, 'rgba(70,58,40,.3)', 60), .28),
    cable: flat(stained('#0e0d0d', 9, 'rgba(50,44,40,.3)', 60)),
    mesh: cut(wire(), .2), meshDark: Object.assign(cut(wire(false), .08), { color: new T.Color('#86827e') }),
    steelSheet: flat(steelSheet(31), .15, '#b490ec'), steelBar: flat(stained('#3a3040', 57, 'rgba(14,10,18,.55)', 150), .07, '#c0a8dc'), trim: flat(stained('#2a2422', 51, 'rgba(12,10,10,.25)', 60), .05), pipeDark: flat(stained('#1e1b1a', 53, 'rgba(80,72,66,.25)', 90), .04),
    barred: Object.assign(wall('barred', 101, '#ff9c48', .7), { color: new T.Color('#ffc890'), emissiveIntensity: .09 }), steel: wall('steel', 103, '#a88cd0', .5), grille: wall('grille', 107, '#ffffff', 1.8),
    timber: wall('timber', 109), shutter: wall('shutter', 113, '#d890b0', .25), casement: wall('casement', 127),
  }
}
export type WindowMaterials = ReturnType<typeof windowMaterials>
