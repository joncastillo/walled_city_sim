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

// Patterned frosted glass, lit dimly from the room behind (P13, P24).
function frosted(seed: number, base: string) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 2600; i++) { c.fillStyle = q() < .5 ? 'rgba(230,245,225,.35)' : 'rgba(40,70,60,.35)'; c.fillRect(q() * px, q() * px, 3 + q() * 3, 3 + q() * 3) }
    dirt(c, q)
    dirt(c, q)
  })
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
  barred: { w: .4, h: 1.06, j: .14, tone: '#5c5546' }, steel: { w: .6, h: 1.04, j: .11, tone: '#7d7a70' },
  grille: { w: .48, h: 1.08, j: .15, tone: '#8b857a' }, timber: { w: .66, h: .96, j: .14, tone: '#a3968c' },
  shutter: { w: .62, h: .86, j: .17, tone: '#c4bbb2' },
}
function render({ w, h, j, tone }: { w: number, h: number, j: number, tone: string }, seed: number) {
  const ppm = 320, cw = Math.round((w + j * 2) * ppm), ch = Math.round((h + j * 2) * ppm), edge = j * ppm
  const map = canvasMap(cw, ch, c => {
    const q = random(seed)
    // A ragged outline, so the patch ends in broken plaster and not a ruled edge.
    const side = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => {
      for (let i = 0; i < 16; i++) { const t = i / 16, d = q() * edge * .55; c.lineTo(ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d) }
    }
    c.beginPath(); side(0, 0, cw, 0, 0, 1); side(cw, 0, cw, ch, -1, 0); side(cw, ch, 0, ch, 0, -1); side(0, ch, 0, 0, 1, 0); c.closePath(); c.clip()
    c.fillStyle = tone; c.fillRect(0, 0, cw, ch)
    for (let i = 0; i < 2600; i++) { c.fillStyle = q() < .5 ? 'rgba(255,245,225,.13)' : 'rgba(30,24,16,.2)'; c.fillRect(q() * cw, q() * ch, 2 + q() * 7, 2 + q() * 5) }
    for (let i = 0; i < 50; i++) { c.fillStyle = 'rgba(30,26,16,' + (.05 + q() * .18) + ')'; c.fillRect(q() * cw, q() * ch, 2 + q() * 9, 20 + q() * 120) }
    for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(55,40,28,.55)'; c.beginPath(); c.arc(q() * cw, q() * ch, 3 + q() * 12, 0, 7); c.fill() }
    // The opening itself, its arris chipped.
    c.clearRect(edge, edge, w * ppm, h * ppm)
    for (let i = 0; i < 60; i++) {
      const up = q() < .5, a = q(), b = q() < .5 ? 0 : 1
      c.clearRect((up ? edge + a * w * ppm : edge + b * w * ppm) - 4, (up ? edge + b * h * ppm : edge + a * h * ppm) - 4, 3 + q() * 8, 3 + q() * 8)
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return map
}

// Square welded wire at 3 cm, one tile 0.24 m across, rusted in patches (P33).
export const meshTile = .24
function wire() {
  return canvasMap(px, px, c => {
    const q = random(19), cell = px / 8
    for (let k = 0; k < 8; k++) {
      c.fillStyle = '#6f685a'; c.fillRect(k * cell, 0, 5, px); c.fillRect(0, k * cell, px, 5)
    }
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 190; i++) { c.fillStyle = q() < .5 ? 'rgba(130,62,22,.6)' : 'rgba(20,18,12,.55)'; c.fillRect(q() * px, q() * px, 8 + q() * 26, 8 + q() * 26) }
  })
}

export function windowMaterials() {
  const flat = (map: T.Texture, glow = 0) => new T.MeshLambertMaterial({ map, emissive: glow ? '#ffffff' : '#000000', emissiveMap: glow ? map : null, emissiveIntensity: glow })
  const cut = (map: T.Texture) => new T.MeshLambertMaterial({ map, alphaTest: .4, side: T.DoubleSide })
  return {
    void: flat(unlit(53), .1), flat: flat(stained('#3b3836', 3, 'rgba(20,18,14,.07)', 220), .14),
    violet: flat(frosted(31, '#8d84a6'), .2), violetDim: flat(frosted(47, '#6e6784'), .09), frost: flat(frosted(59, '#b4bab0'), .24),
    rust: flat(stained('#3c2f23', 7, 'rgba(110,56,24,.45)', 160), .07), cable: flat(stained('#141312', 9, 'rgba(70,60,50,.3)', 60)),
    mesh: cut(wire()),
    barred: cut(render(renderSpec.barred, 101)), steel: cut(render(renderSpec.steel, 103)), grille: cut(render(renderSpec.grille, 107)),
    timber: cut(render(renderSpec.timber, 109)), shutter: cut(render(renderSpec.shutter, 113)),
  }
}
export type WindowMaterials = ReturnType<typeof windowMaterials>
