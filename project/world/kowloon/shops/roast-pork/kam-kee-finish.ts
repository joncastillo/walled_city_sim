import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'

// Painted skins for the Kam Kee board's own timber, tin and enamel. Each is drawn once and shared.
type Draw = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void
function sheet(w: number, h: number, seed: number, draw: Draw, colour = true) {
  const k = lightGraphics ? .5 : 1
  const map = canvasMap(w * k, h * k, c => { c.scale(k, k); draw(c, w, h, random(seed)) })
  if (!colour) map.colorSpace = T.NoColorSpace
  map.anisotropy = 8
  return map
}
function fill(c: CanvasRenderingContext2D, w: number, h: number, tone: string) {
  c.fillStyle = tone
  c.fillRect(0, 0, w, h)
}
function specks(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, count: number, tones: string[], size: number) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = tones[i % tones.length]
    c.fillRect(r() * w, r() * h, .6 + r() * size, .6 + r() * size)
  }
}
function flake(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, long: number, short: number, tone: string) {
  c.fillStyle = tone
  c.beginPath()
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2, d = .45 + r() * .8
    c.lineTo(x + Math.cos(a) * long * d, y + Math.sin(a) * short * d)
  }
  c.fill()
}

// The frame's red lacquer over timber. Across the sheet is the length of a rail; down it, the moulding's profile.
export function frameLacquer() {
  const map = sheet(1024, 128, 31, (c, w, h, r) => {
    fill(c, w, h, '#6e1b13')
    // Grain telegraphing through the lacquer.
    for (let i = 0; i < 120; i++) {
      c.fillStyle = r() < .5 ? 'rgba(40,6,3,.32)' : 'rgba(150,52,30,.2)'
      c.fillRect(r() * w, r() * h, 60 + r() * 260, .6 + r() * 1.6)
    }
    // Knocks through the red to brown primer and, at the worst, to grey wood.
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, s = 1 + r() ** 3 * 9
      flake(c, r, x, y, s * 1.8, s * .7, '#3f2417')
      if (s > 4) flake(c, r, x, y, s, s * .35, '#8b7258')
    }
    specks(c, r, w, h, 2600, ['rgba(18,9,4,.5)', 'rgba(18,9,4,.3)', 'rgba(214,170,130,.16)'], 1.6)
  })
  const bump = sheet(1024, 128, 31, (c, w, h, r) => {
    fill(c, w, h, '#808080')
    for (let i = 0; i < 120; i++) {
      c.fillStyle = r() < .5 ? 'rgba(40,40,40,.4)' : 'rgba(200,200,200,.25)'
      c.fillRect(r() * w, r() * h, 60 + r() * 260, .6 + r() * 1.6)
    }
    // The same seed again, so each hollow lies under its own chip.
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, s = 1 + r() ** 3 * 9
      flake(c, r, x, y, s * 1.8, s * .7, '#404040')
      if (s > 4) flake(c, r, x, y, s, s * .35, '#303030')
    }
  }, false)
  return new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: .9, roughness: .44, envMapIntensity: .38, emissive: '#1c1409', emissiveMap: map })
}

// Old gold leaf on the carved bead, rubbed through to the red size and blackened by smoke.
export function frameGilt() {
  const map = sheet(1024, 64, 47, (c, w, h, r) => {
    fill(c, w, h, '#a58339')
    for (let x = 0; x < w; x += 34 + r() * 26) {
      c.fillStyle = r() < .5 ? 'rgba(255,224,140,.18)' : 'rgba(90,60,15,.2)'
      c.fillRect(x, 0, 30 + r() * 20, h)
    }
    for (let i = 0; i < 150; i++) {
      const s = 1 + r() ** 2 * 8
      flake(c, r, r() * w, r() * h, s * 1.6, s * .6, r() < .6 ? '#7a2a17' : '#3d2e16')
    }
    specks(c, r, w, h, 1400, ['rgba(30,18,5,.55)', 'rgba(255,232,170,.3)'], 1.4)
  })
  return new T.MeshStandardMaterial({ map, roughness: .34, metalness: .55, envMapIntensity: .9, emissive: '#1c1409', emissiveMap: map })
}

// Weathered galvanised sheet: dull spangle, soot, and rust running down to the drip edges.
// Down the sheet goes from one drip edge over the ridge to the other.
export function hoodTin() {
  const map = sheet(1024, 192, 63, (c, w, h, r) => {
    fill(c, w, h, '#777c76')
    for (let i = 0; i < 520; i++) flake(c, r, r() * w, r() * h, 5 + r() * 16, 4 + r() * 12, r() < .5 ? 'rgba(178,186,180,.16)' : 'rgba(58,62,58,.17)')
    for (let i = 0; i < 90; i++) {
      const x = r() * w, edge = r() < .5, len = 8 + r() ** 2 * 60
      const run = c.createLinearGradient(0, edge ? 0 : h, 0, edge ? len : h - len)
      run.addColorStop(0, 'rgba(116,58,22,.85)'); run.addColorStop(1, 'rgba(116,58,22,0)')
      c.fillStyle = run
      c.fillRect(x, edge ? 0 : h - len, 1.5 + r() * 7, len)
    }
    for (let i = 0; i < 60; i++) flake(c, r, r() * w, r() < .5 ? r() * 12 : h - r() * 12, 3 + r() * 15, 2 + r() * 5, r() < .6 ? '#6a3618' : '#8c5426')
    for (let i = 0; i < 40; i++) flake(c, r, r() * w, h / 2 + (r() - .5) * 90, 14 + r() * 40, 8 + r() * 20, 'rgba(24,18,10,.2)')
    specks(c, r, w, h, 3200, ['rgba(16,12,6,.45)', 'rgba(215,215,200,.2)', 'rgba(120,66,28,.5)'], 1.7)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .48, metalness: .55, envMapIntensity: .6, side: T.DoubleSide })
}

// Green vitreous enamel, knocked to black iron round the rim and filmed with soot on the crown.
export function shadeEnamel(side: T.Side) {
  const map = sheet(256, 128, 77, (c, w, h, r) => {
    fill(c, w, h, '#24483a')
    // The top of the sheet is the rim.
    for (let i = 0; i < 26; i++) {
      const x = r() * w, s = 1.5 + r() ** 2 * 8
      flake(c, r, x, r() * 4, s * 1.4, s, '#7b431f')
      flake(c, r, x, r() * 3, s * .8, s * .55, '#15100d')
    }
    const soot = c.createLinearGradient(0, h, 0, h * .3)
    soot.addColorStop(0, 'rgba(14,10,5,.75)'); soot.addColorStop(1, 'rgba(14,10,5,0)')
    c.fillStyle = soot; c.fillRect(0, 0, w, h)
    specks(c, r, w, h, 500, ['rgba(12,8,4,.55)', 'rgba(205,215,195,.2)'], 1.3)
  })
  return new T.MeshStandardMaterial({ map, roughness: .24, metalness: .2, side })
}

// The lacquered faces: three butted boards under the paint, their grain, and the fine crazing of old lacquer.
// It only shades the surface; the painting keeps its own colours.
export function lacquerRelief() {
  return sheet(1536, 372, 91, (c, w, h, r) => {
    fill(c, w, h, '#808080')
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .5 ? 'rgba(60,60,60,.25)' : 'rgba(170,170,170,.2)'
      c.fillRect(r() * w - 100, r() * h, 80 + r() * 420, .7 + r() * 2)
    }
    for (const y of [h * .34, h * .67]) {
      c.fillStyle = '#202020'; c.fillRect(0, y, w, 2.5)
      c.fillStyle = '#a8a8a8'; c.fillRect(0, y - 2, w, 2)
    }
    c.strokeStyle = 'rgba(45,45,45,.5)'
    c.lineWidth = .8
    for (let i = 0; i < 1100; i++) {
      let x = r() * w, y = r() * h
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 3; k++) c.lineTo(x += (r() - .5) * 9, y += (r() - .3) * 9)
      c.stroke()
    }
  }, false)
}

// Gold leaf laid in small squares: each takes the light a little differently, with creases where they lap.
export function leafSquares() {
  return sheet(1536, 372, 103, (c, w, h, r) => {
    for (let x = 0; x < w; x += 62) for (let y = 0; y < h; y += 62) {
      const v = Math.round(150 + r() * 105)
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
      c.fillRect(x, y, 62, 62)
    }
    specks(c, r, w, h, 5000, ['rgba(255,255,255,.55)', 'rgba(90,90,90,.45)'], 3)
  }, false)
}
