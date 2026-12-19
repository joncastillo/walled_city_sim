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
function frosted(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = '#8fb3a6'; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 2600; i++) { c.fillStyle = q() < .5 ? 'rgba(230,245,225,.35)' : 'rgba(40,70,60,.35)'; c.fillRect(q() * px, q() * px, 3 + q() * 3, 3 + q() * 3) }
    dirt(c, q)
  })
}

// Clear glass over a dark room: a faint slanted reflection, sometimes a broken corner or a pasted paper.
function darkGlass(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = '#1b2a2b'; c.fillRect(0, 0, px, px)
    c.fillStyle = 'rgba(130,170,165,.22)'
    c.beginPath(); c.moveTo(20, px); c.lineTo(110, 0); c.lineTo(160, 0); c.lineTo(70, px); c.fill()
    dirt(c, q)
  })
}

// A year of dust on glass: pale, blotched and streaked, with nothing to see through it.
function dusty(seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = '#8c7a78'; c.fillRect(0, 0, px, px)
    for (let i = 0; i < 500; i++) { c.fillStyle = q() < .5 ? 'rgba(200,180,170,.18)' : 'rgba(60,40,45,.18)'; c.beginPath(); c.arc(q() * px, q() * px, 3 + q() * 18, 0, 7); c.fill() }
    dirt(c, q)
  })
}

// Faded striped cotton hung behind the glass.
function curtain(base: string, seed: number) {
  return canvasMap(px, px, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, px, px)
    for (let x = 0; x < px; x += 20) {
      c.fillStyle = 'rgba(0,0,0,' + (.15 + q() * .4) + ')'; c.fillRect(x, 0, 7 + q() * 6, px)
      c.fillStyle = 'rgba(255,235,190,.16)'; c.fillRect(x + 13, 0, 3, px)
    }
    dirt(c, q)
  })
}

// Square welded wire at 3 cm, one tile 0.24 m across, rusted in patches (P33).
export const meshTile = .24
function wire() {
  return canvasMap(px, px, c => {
    const q = random(19), cell = px / 8
    for (let k = 0; k < 8; k++) {
      c.fillStyle = '#8d8a7c'; c.fillRect(k * cell, 0, 5, px); c.fillRect(0, k * cell, px, 5)
    }
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 90; i++) { c.fillStyle = q() < .5 ? 'rgba(130,62,22,.6)' : 'rgba(20,18,12,.55)'; c.fillRect(q() * px, q() * px, 8 + q() * 26, 8 + q() * 26) }
  })
}

export function windowMaterials() {
  const flat = (map: T.Texture, glow = 0) => new T.MeshLambertMaterial({ map, emissive: glow ? '#ffffff' : '#000000', emissiveMap: glow ? map : null, emissiveIntensity: glow })
  return {
    lit: flat(frosted(31), .42), dim: flat(frosted(47), .16), dark: flat(darkGlass(53), .35),
    shade: flat(dusty(67), .05), dusty: flat(dusty(71), .22),
    red: flat(curtain('#b8563e', 5), .35), green: flat(curtain('#64947a', 9), .3),
    mesh: new T.MeshLambertMaterial({ map: wire(), alphaTest: .4, side: T.DoubleSide }),
  }
}
export type WindowMaterials = ReturnType<typeof windowMaterials>
