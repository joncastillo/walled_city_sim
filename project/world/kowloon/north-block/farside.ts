import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { onceLoaded, paintedMap } from '../../../materials/painted'
import { tier } from '../../../../engine/quality'
import { concrete, concreteGrain, estateRelief } from './estate-relief'
import { podiumShops, SHOP_DEPTH } from '../../../components/architecture/podium-shops'
import { shopUnits } from './estate-units'
import { podiumFront, podiumWallTile, slabFront, slabWallTile } from './estate-front'
import { stairScreens } from './estate-screens'
import { estate as wholeEstate, estateShops as allShops, road } from './road-plan'

// The far side of Tung Tau Tsuen Road: Mei Tung House of Mei Tung Estate, a Housing Authority slab on a podium of shops,
// with Tung Tau Estate's towers behind. The clinics and their signs were on the walled city's side, not here. Seen from
// across the road: merged boxes with painted facades.
const low = tier === 'low'

function paint(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!, size)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

const greens = ['#4f7a5a', '#6b8f6c', '#a0452f', '#476d86', '#8a7a4a']

// One tile is 2 bays by 2 storeys (6.4 m by 6 m): shut and open windows, caged balconies with laundry, stains, slab edges.
export function facadeTile(seed: number, wall: string) {
  const r = random(seed)
  return paint(low ? 128 : 256, (c, s) => {
    c.fillStyle = wall
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = 'rgba(40,36,30,' + (.05 + r() * .09) + ')'
      c.fillRect(r() * s, r() * s * .4, 2 + r() * 5, s * (.2 + r() * .6))
    }
    for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
      const x = col * s / 2, y = row * s / 2, w = s / 2, h = s / 2
      c.fillStyle = 'rgba(30,28,24,.5)'
      c.fillRect(x, y + h - 5, w, 5)
      const kind = r()
      if (kind < .5) {
        c.fillStyle = '#26231f'
        c.fillRect(x + w * .1, y + h * .22, w * .8, h * .64)
        c.strokeStyle = greens[Math.floor(r() * greens.length)]
        c.lineWidth = 2
        for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(x + w * (.1 + .1 * k), y + h * .2); c.lineTo(x + w * (.1 + .1 * k), y + h * .88); c.stroke() }
        c.strokeRect(x + w * .1, y + h * .2, w * .8, h * .68)
        for (let k = 0; k < 4; k++) { c.fillStyle = ['#e8e4da', '#c24b3a', '#3d6a8f', '#e0b84a', '#d9d9c8'][Math.floor(r() * 5)]; c.fillRect(x + w * (.16 + k * .18 + r() * .04), y + h * .3, w * .1, h * (.2 + r() * .22)) }
      } else if (kind < .85) {
        c.fillStyle = '#6f7f86'
        c.fillRect(x + w * .22, y + h * .26, w * .56, h * .5)
        c.fillStyle = r() < .4 ? '#2a2a28' : '#8da0a6'
        c.fillRect(x + w * .25, y + h * .3, w * .22, h * .42)
        c.fillStyle = r() < .5 ? '#2a2a28' : '#9fb0b3'
        c.fillRect(x + w * .53, y + h * .3, w * .22, h * .42)
        c.strokeStyle = '#d6d1c2'; c.lineWidth = 2
        c.strokeRect(x + w * .2, y + h * .24, w * .6, h * .54)
        if (r() < .5) { c.fillStyle = '#9b9588'; c.fillRect(x + w * .2, y + h * .8, w * .6, 4) }
      } else {
        c.fillStyle = 'rgba(30,26,22,.22)'
        c.fillRect(x + w * .3, y, w * .25, h)
        c.fillStyle = '#6d6a61'
        c.fillRect(x + w * .8, y, 4, h)
      }
    }
  })
}

// A box with UVs in metres, so a facade tile repeats once every tile of the given size.
export function slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tw: number, th: number) {
  const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > .5, u = side ? p.getZ(i) : p.getX(i)
    uv.setXY(i, u / tw, n.getY(i) !== 0 ? p.getZ(i) / th : p.getY(i) / th)
  }
  return g
}

export function merge(list: T.BufferGeometry[]) {
  const flat = list.map(g => g.index ? g.toNonIndexed() : g)
  let count = 0
  for (const g of flat) count += g.attributes.position.count
  const out = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) {
    const size = name === 'uv' ? 2 : 3, a = new Float32Array(count * size); let o = 0
    for (const g of flat) { a.set(g.attributes[name].array as Float32Array, o); o += g.attributes[name].array.length }
    out.setAttribute(name, new T.BufferAttribute(a, size))
  }
  return out
}

// Four bays by four storeys of a public housing block, after the photograph of the estate opposite (photo guide U06): a
// white pier between every bay, a grey balcony front per storey, windows with green shutters above, washing and boxes.
export function estateTile(seed: number, wall: string) {
  const r = random(seed)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  return paint(low ? 256 : 512, (c, s) => {
    const k = s / 512, rect = (colour: string, x: number, y: number, w: number, h: number) => { c.fillStyle = colour; c.fillRect(x * k, y * k, w * k, h * k) }
    rect(wall, 0, 0, 512, 512)
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * 128, y = row * 128
      rect('#22231f', x + 8, y + 12, 112, 64) // the open flat behind
      const shutter = pick(['#6f8a70', '#6f8a70', '#7d9480', '#4f8c8a', '#8a8d80'])
      let at = x + 10
      while (at < x + 116) {
        const w = 16 + r() * 16, kind = r(), wide = Math.min(w, x + 118 - at)
        if (kind < .28) rect(shutter, at, y + 14, wide - 2, 60)
        else if (kind < .8) {
          rect(pick(['#d9d8cc', '#c8c9bd', '#b9bcb0']), at, y + 22, wide - 2, 48)
          rect(pick(['#2b2f31', '#4d5a5e', '#76878b', '#c9b27c']), at + 3, y + 25, wide - 8, 42)
          rect('#d9d8cc', at + wide / 2 - 2, y + 22, 2, 48); rect('#d9d8cc', at, y + 45, wide - 2, 2)
        }
        at += w
      }
      // The balcony front, its top rail and the shadow under the slab.
      rect(pick(['#cbbf9f', '#d2c6a6', '#c4b896', '#d6cbad']), x + 6, y + 76, 116, 40)
      rect('#d3d1c4', x + 4, y + 73, 120, 5)
      rect('rgba(20,20,18,.5)', x + 6, y + 116, 116, 8)
      rect('#c9c7ba', x + 4, y + 124, 120, 4)
      // Washing on poles and over the rail, a box cooler now and then.
      for (let n = 2 + Math.floor(r() * 9); n > 0; n--) {
        const gx = x + 10 + r() * 92, gy = y + pick([34, 56, 74]) + r() * 6, gw = 8 + r() * 18, gh = 14 + r() * 28
        rect(pick(['#e6e2d6', '#e6e2d6', '#b4423a', '#35597e', '#c9a24a', '#2c2c30', '#7fa38a']), gx, gy, gw, gh)
        // A fold down the garment and the peg at its top.
        rect('rgba(20,18,16,.25)', gx + gw * (.3 + r() * .4), gy + 2, 2, gh - 2); rect('#4a4438', gx + 2, gy - 3, 2, 5)
      }
      if (r() < .14) { const ax = x + 16 + r() * 72; rect('#b9bab2', ax, y + 58, 24, 17); rect('#5d5f5a', ax + 3, y + 62, 18, 9) }
    }
    for (let col = 0; col <= 4; col++) { rect('#dedcd0', col * 128 - 6, 0, 12, 512); rect('rgba(30,28,22,.25)', col * 128 + 6, 0, 4, 512) }
    for (let i = 0; i < 110; i++) rect('rgba(70,62,46,' + (.05 + r() * .1) + ')', r() * 512, r() * 512, 2 + r() * 6, 16 + r() * 90)
  })
}

// A sprig of small pointed leaves, clear between them, so a crown shows sky through its edge.
function leaves() {
  const map = paint(256, c => {
    const q = random(415)
    for (let i = 0; i < 520; i++) {
      const a = q() * 7, d = Math.sqrt(q()) * 118, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, tone = 46 + q() * 58 - y * .12
      c.fillStyle = 'rgb(' + Math.round(tone * .72) + ',' + Math.round(tone + 14) + ',' + Math.round(tone * .46) + ')'
      c.beginPath()
      c.ellipse(x, y, 7 + q() * 6, 2.5 + q() * 3, q() * 7, 0, Math.PI * 2)
      c.fill()
    }
  })
  return map
}

// Sprigs set around a rounded head, each facing its own way.
function crown() {
  const q = random(416), list: T.BufferGeometry[] = []
  for (let i = 0; i < (low ? 12 : 30); i++) {
    const a = q() * Math.PI * 2, up = q() * 2 - 1, out = Math.sqrt(1 - up * up) * (.5 + q() * .6)
    const g = new T.PlaneGeometry(1.5, 1.5)
    g.rotateX((q() - .5) * 1.6).rotateY(q() * 7).translate(Math.cos(a) * out * 1.3, up * 1.05, Math.sin(a) * out * 1.3)
    list.push(g)
  }
  return merge(list)
}

// A box whose facade tile starts at its own foot, so a storey of the picture meets a storey of the wall.
function face(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tw: number, th: number) {
  return slab(x0, x1, 0, y1 - y0, z0, z1, tw, th).translate(0, y0, 0)
}

function wide(w: number, h: number, draw: (c: CanvasRenderingContext2D, k: number) => void) {
  const c = document.createElement('canvas'), k = low ? .5 : 1
  c.width = w * k; c.height = h * k
  draw(c.getContext('2d')!, k)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
// Runs of rain dirt down a pale wall.
function streak(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) { c.fillStyle = 'rgba(70,62,46,' + (.04 + r() * .09) + ')'; c.fillRect(r() * w, r() * h * .5, 1 + r() * 5, h * (.2 + r() * .7)) }
}

// The flats over the shops: a wide barred window per bay, a painted panel under it, washing on a pole here and there.
function flatsTile(seed: number) {
  const r = random(seed), pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  return wide(1024, 256, (c, k) => {
    c.scale(k, k)
    // Bare grey concrete with the bays set back dark between the piers, as the podium shows in the 1980s photograph (P03).
    c.fillStyle = '#b3afa0'; c.fillRect(0, 0, 1024, 256)
    for (let b = 0; b < 4; b++) {
      const x = b * 256
      c.fillStyle = '#4b4c47'; c.fillRect(x + 30, 30, 196, 200)
      c.fillStyle = '#8f9084'; c.fillRect(x + 40, 150, 176, 78)
      c.fillStyle = '#c2beb0'; c.fillRect(x, 0, 30, 256); c.fillRect(x + 226, 0, 30, 256) // concrete piers between the bays
      c.fillStyle = '#6d6e66'; c.fillRect(x + 40, 44, 176, 106)
      for (let p = 0; p < 4; p++) { c.fillStyle = pick(['#23272a', '#3a4a50', '#6f8086', '#2a2a28', '#b7a878']); c.fillRect(x + 45 + p * 42, 49, 39, 96) }
      c.strokeStyle = 'rgba(210,205,190,.75)'; c.lineWidth = 1.5
      for (let y = 58; y < 146; y += 11) { c.beginPath(); c.moveTo(x + 44, y); c.lineTo(x + 212, y); c.stroke() }
      // Two iron brackets carry the washing pole.
      c.fillStyle = '#7d7a6c'; c.fillRect(x + 60, 150, 3, 40); c.fillRect(x + 192, 150, 3, 40)
      if (r() < .6) for (let n = 2 + Math.floor(r() * 5); n > 0; n--) { c.fillStyle = pick(['#e6e2d6', '#b4423a', '#35597e', '#c9a24a', '#7fa38a', '#d8c9c0']); c.fillRect(x + 64 + r() * 110, 156, 10 + r() * 16, 18 + r() * 30) }
      if (r() < .3) { c.fillStyle = '#b9bab2'; c.fillRect(x + 8, 90, 28, 22); c.fillStyle = '#5d5f5a'; c.fillRect(x + 11, 94, 22, 13) }
      c.fillStyle = 'rgba(40,36,28,.22)'; c.fillRect(x, 0, 3, 256)
    }
    streak(c, r, 1024, 256, 60)
  })
}

// Four bays by four storeys of the slab: a living room window and a small louvred one per flat, punched in a plain wall.
function towerTile(seed: number) {
  const r = random(seed), pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  return wide(1024, 1024, (c, k) => {
    c.scale(k * 2, k * 2)
    c.fillStyle = '#d9cdaa'; c.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 4; row++) {
      // A band of slightly deeper paint runs through each line of windows.
      c.fillStyle = '#cdbf9a'; c.fillRect(0, row * 128 + 30, 512, 58)
      for (let col = 0; col < 4; col++) {
        const x = col * 128, y = row * 128
        c.fillStyle = '#cfb08c'; c.fillRect(x + 78, y + 30, 14, 58) // the painted panel between the two windows
        c.fillStyle = '#ece8d8'; c.fillRect(x + 12, y + 28, 66, 62)
        for (let p = 0; p < 3; p++) { c.fillStyle = pick(['#23272a', '#34464c', '#6f8086', '#2a2a28', '#b7a878', '#8d9aa0']); c.fillRect(x + 15 + p * 21, y + 31, 18, 56) }
        c.fillStyle = '#ece8d8'; c.fillRect(x + 12, y + 50, 66, 2)
        c.fillStyle = '#ece8d8'; c.fillRect(x + 92, y + 38, 26, 44)
        c.fillStyle = '#3a3f40'; c.fillRect(x + 94, y + 40, 22, 40)
        for (let l = 0; l < 6; l++) { c.fillStyle = '#9aa4a2'; c.fillRect(x + 94, y + 42 + l * 6.5, 22, 2.5) }
        if (r() < .25) { c.fillStyle = '#b9bab2'; c.fillRect(x + 82, y + 86, 20, 15); c.fillStyle = '#5d5f5a'; c.fillRect(x + 84, y + 89, 16, 9) }
        // Painted washing for the light path, which has no memory to spare for garments.
        if (r() < .55) { c.fillStyle = '#6d6a5e'; c.fillRect(x + 12, y + 91, 68, 1.5); for (let n = 1 + Math.floor(r() * 5); n > 0; n--) { c.fillStyle = pick(['#e6e2d6', '#e6e2d6', '#b4423a', '#35597e', '#c9a24a', '#2c2c30', '#7fa38a']); c.fillRect(x + 14 + r() * 54, y + 93, 6 + r() * 9, 10 + r() * 18) } }
        c.fillStyle = 'rgba(40,36,28,.3)'; c.fillRect(x, y + 126, 128, 2)
      }
    }
    streak(c, r, 512, 512, 140)
  })
}

// One storey of a blank end bay: cream wall, with a panel of pierced screen blocks painted on for the light path. The
// rest build the screens (estate-screens.ts).
function coreTile(seed: number, painted: boolean) {
  const r = random(seed)
  return wide(128, 128, (c, k) => {
    c.scale(k, k)
    c.fillStyle = '#ddd2b2'; c.fillRect(0, 0, 128, 128)
    if (painted) {
      c.fillStyle = '#7f8f7c'; c.fillRect(34, 14, 60, 100)
      for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { c.fillStyle = '#2c302c'; c.fillRect(37 + i * 10, 17 + j * 10, 5, 5) }
    }
    c.fillStyle = 'rgba(40,36,28,.3)'; c.fillRect(0, 126, 128, 2)
    streak(c, r, 128, 128, 10)
  })
}

function awningCloth() {
  const r = random(525)
  return wide(128, 64, (c, k) => {
    c.scale(k, k)
    c.fillStyle = '#cfc8b2'; c.fillRect(0, 0, 128, 64)
    for (let y = 0; y < 64; y += 2) { c.fillStyle = 'rgba(40,36,28,.07)'; c.fillRect(0, y, 128, 1) }
    streak(c, r, 128, 64, 14)
  })
}

const BRUSH = '700 SIZEpx "SignBrushEstate", "DFKai-SB", "KaiTi", serif'
function brush(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, ink: string, spread = 1.12) {
  c.fillStyle = ink; c.font = BRUSH.replace('SIZE', String(size)); c.textAlign = 'center'; c.textBaseline = 'middle'
  const chars = [...text]
  chars.forEach((ch, i) => c.fillText(ch, x + (i - (chars.length - 1) / 2) * size * spread, y))
}

// The share of a copied front's picture that is its name board.
const BOARD = 92 / 410

// One podium shop front, 4 m by 3.2 m, after a photograph: its board as lettered there.
function copiedFront(which: (typeof allShops)[number][1]) {
  const r = random(600 + which.length), pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const map = wide(512, 410, (c, k) => {
    c.scale(k, k)
    const rect = (colour: string, x: number, y: number, w: number, h: number) => { c.fillStyle = colour; c.fillRect(x, y, w, h) }
    rect('#d8d2bf', 0, 0, 512, 410)
    if (which === 'food') {
      rect('#efe9d8', 36, 10, 440, 74); brush(c, '\u{516c}\u{5229}\u{98df}\u{54c1}\u{516c}\u{53f8}', 256, 48, 60, '#b3261e')
    } else if (which === 'bicycles') {
      rect('#e9e0c4', 36, 10, 440, 74); brush(c, '\u{7f8e}\u{6771}\u{55ae}\u{8eca}\u{884c}', 256, 48, 64, '#b3261e', 1.25)
    } else if (which === 'parts') {
      rect('#e8c23a', 36, 10, 440, 74); brush(c, '\u{96f6}\u{4ef6}\u{90e8}', 256, 48, 60, '#1d1c1a', 1.6)
    } else if (which === 'office') {
      rect('#f2efe6', 36, 10, 440, 74); brush(c, '\u{623f}\u{5c4b}\u{7f72}\u{8fa6}\u{4e8b}\u{8655}', 236, 38, 40, '#1d1c1a'); brush(c, '\u{7f8e}\u{6771}\u{90a8}', 432, 38, 22, '#b3261e', 1.05)
      c.fillStyle = '#b3261e'; c.beginPath(); c.arc(70, 46, 22, 0, 7); c.fill(); rect('#f2efe6', 60, 42, 20, 8)
      c.fillStyle = '#1d1c1a'; c.font = '600 15px sans-serif'; c.textAlign = 'center'; c.fillText('HOUSING DEPARTMENT ESTATE OFFICE  MEI TUNG ESTATE', 262, 72)
    } else rect('#d9d3c0', 36, 10, 440, 74)
    // Sun and rain on the board: flecks lifted off the lettering, primer showing at the edges, rust under each screw.
    for (let i = 0; i < 520; i++) rect(pick(['rgba(232,226,208,.5)', 'rgba(90,80,62,.25)']), 36 + r() * 438, 10 + r() * 73, 1 + r() * 2.4, 1 + r() * 1.6)
    for (let i = 0; i < 46; i++) {
      const x = 36 + r() * 440, y = r() < .5 ? 11 + r() * r() * 9 : 83 - r() * r() * 9
      c.fillStyle = pick(['#8d877a', '#a39c8b', '#6e4a30'])
      c.beginPath(); c.ellipse(x, y, 1 + r() * r() * 7, .8 + r() * 2.2, r() * .6, 0, 7); c.fill()
    }
    for (const [x, y] of screws) {
      const drip = c.createLinearGradient(0, y, 0, y + 30)
      drip.addColorStop(0, 'rgba(116,62,26,.7)'); drip.addColorStop(1, 'rgba(116,62,26,0)')
      c.fillStyle = drip; c.fillRect(x - 1.6, y, 3.2, Math.min(30, 84 - y))
    }
  })
  // Brush strokes and grime of the painted surface, laid over the whole board once the picture arrives.
  onceLoaded('signpaint', image => {
    const canvas = map.image as HTMLCanvasElement, c = canvas.getContext('2d')!, k = canvas.width / 512
    c.setTransform(k, 0, 0, k, 0, 0)
    c.globalCompositeOperation = 'multiply'
    c.drawImage(image, 0, 0, image.width, image.height * .3, 36, 10, 440, 74)
    c.globalCompositeOperation = 'source-over'
    map.needsUpdate = true
  })
  return map
}

// Where the screws of a board sit on its 512 by 410 picture.
const screws = [46, 184, 328, 466].flatMap(x => [[x, 17], [x, 76]] as const)

// The fixings of a copied front: a raised frame round the board on two brackets, screw heads, and the shutter's drum box.
function boardFittings(x: number, z: number) {
  const g = new T.Group()
  const frame = new T.MeshLambertMaterial({ map: paintedMap('wornenamel', 'color'), color: '#8a8272' })
  const steel = new T.MeshLambertMaterial({ color: '#3c352c' })
  const add = (w: number, h: number, d: number, px: number, py: number, pz: number, m: T.Material) => {
    const b = new T.Mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * .25), m)
    b.position.set(x + px, py, z + pz)
    g.add(b)
  }
  const px = (u: number) => u * 4 / 512 - 2, py = (v: number) => 3.2 - v * 3.2 / 410
  for (const v of [8, 86]) add(3.52, .05, .075, 0, py(v), .03, frame)
  for (const u of [34, 478]) add(.05, .66, .07, px(u), py(47), .028, frame)
  for (const [u, v] of screws) {
    const head = new T.Mesh(new T.CylinderGeometry(.014, .017, .014, 8).rotateX(Math.PI / 2), steel)
    head.position.set(x + px(u), py(v), z + .028)
    g.add(head)
  }
  for (const s of [-1.3, 1.3]) add(.05, .1, .09, s, py(90), .045, steel)
  return g
}

// The canvas awnings of two of those shops: red and white stripes, and a cream one lettered along its edge.
function copiedAwning(which: string, edge: boolean) {
  const r = random(640)
  return wide(512, edge ? 48 : 128, (c, k) => {
    c.scale(k, k)
    const h = edge ? 48 : 128
    c.fillStyle = '#e6dfc8'; c.fillRect(0, 0, 512, h)
    if (which === 'striped') for (let i = 0; i < 16; i += 2) { c.fillStyle = '#b3372e'; c.fillRect(i * 32, 0, 32, h) }
    else if (edge) { brush(c, '\u{7f8e}\u{6771}', 120, 25, 34, '#b3261e', 1.3); brush(c, '\u{96f6}\u{4ef6}\u{90e8}', 350, 25, 30, '#23508a', 1.5) }
    streak(c, r, 512, h, 16)
  })
}

// The whole far side. The original scene's road stage is shorter than the block's: it gives a range along the road and
// asks for the block alone, since it lays its own pavement, kerb and railings.
export function farSide(parent: T.Object3D, range?: { from: number, to: number, blockOnly: boolean }) {
  const root = new T.Group(), r = random(1982)
  const from = range?.from ?? -Infinity, to = range?.to ?? Infinity
  const estate = wholeEstate.filter(([x0, x1]) => x1 > from && x0 < to).map(([x0, x1, floors, back]) => [Math.max(x0, from), Math.min(x1, to), floors, back] as [number, number, number, number])
  const estateShops = allShops.filter(([x]) => x > from + 2 && x < to - 2)
  root.name = 'far-side'
  const front = road.estateFront
  // Mei Tung House, after photographs of the block taken before it was cleared (Wikimedia Commons, 2007 and March 2021,
  // listed in docs/research/tung-tau-tsuen-road.md): a two storey podium on the road, shops below and flats above, with
  // the housing slab set back on its roof deck. Its 1989 paint is not recorded: the cream of the 1989 aerial is kept and
  // the later orange and green panels are shown in muted tones.
  const podiumTop = 6.2, shopTop = 3.2, deckBack = 5, storey = 2.75, bay = 4
  const west = estate[0][0], east = estate[estate.length - 1][1]
  const trim: T.BufferGeometry[] = [], dark: T.BufferGeometry[] = [], back: T.BufferGeometry[] = []
  // Lighter graphics keep flat painted faces; the rest get walls with openings in front of a set back core.
  const flush = low ? front : front - .56
  const core = face(west, east, 0, shopTop, front - 9, front - SHOP_DEPTH - .03, 3, 3)
  const flatsFace = [face(west, east, shopTop + .1, podiumTop, front - 9, flush, bay * 4, podiumTop - shopTop - .1)]
  const towerFace: T.BufferGeometry[] = [], cores: T.BufferGeometry[] = [], awnings: T.BufferGeometry[] = []
  // The thin canopy over the shops, the deck, its parapet and the rail along it.
  trim.push(slab(west - .2, east + .2, shopTop, shopTop + .1, front - 9, front + .9, 6.4, 6))
  // East of the last joint the podium carries a second floor of flats (Street View frames the owner supplied).
  const step = estate[estate.length - 1][0], upper = podiumTop - shopTop - .1
  flatsFace.push(face(step, east, podiumTop, podiumTop + upper, front - 9, flush, bay * 4, upper))
  for (const [x0, x1, deck] of [[west, step, podiumTop], [step, east, podiumTop + upper]]) {
    trim.push(slab(x0, x1, deck - .01, deck + .03, front - 9.02, front, 6.4, 6))
    trim.push(slab(x0, x1, deck, deck + .5, front - .2, front + .02, 6.4, 6))
    dark.push(slab(x0, x1, deck + 1.0, deck + 1.05, front - .12, front - .07, 6.4, 6))
    for (let px = x0; px <= x1; px += 2) dark.push(slab(px, px + .05, deck + .5, deck + 1.0, front - .12, front - .07, 6.4, 6))
  }
  // Where two lengths meet, a recessed core of screen blocks rises between the slabs; the shop bay under it is the way
  // through to the stair.
  const screens = stairScreens()
  function stair(x0: number, x1: number, top: number, rear: number, z: number) {
    const deck = x0 >= step ? podiumTop + upper : podiumTop
    const foot = low ? podiumTop : deck + .032
    const shell = face(x0, x1, foot, top + .9, rear, z, x1 - x0, storey)
    if (!low) {
      // The recessed screen and its surround own the entire road face.
      const indices = Array.from(shell.index!.array)
      shell.setIndex(indices.filter(i => shell.attributes.normal.getZ(i) < .5))
      screens.bay(x0, x1, podiumTop, top, storey, z, foot)
    }
    cores.push(shell)
  }
  const joints = estate.slice(1).map(([x0, , floors], k) => {
    const from = estate[k][1], top = podiumTop + (floors - 2) * storey
    stair(from, x0, top, front - deckBack - 9, front - deckBack - 1.6)
    return (from + x0) / 2
  })
  root.add(podiumShops({ units: shopUnits(west, east, bay, joints, estateShops), front, low }))
  // Canvas awnings over some of the shops, clear of the lamps on the pavement.
  for (let k = 0, cx = west + bay / 2; cx + bay / 2 <= east; cx += bay, k++) if (k * 7 % 5 < 2 && !estateShops.some(([x]) => Math.abs(x - cx) < bay / 2))
    awnings.push(new T.BoxGeometry(bay - .7, .03, 1).rotateX(.35).translate(cx, 2.28, front + .47))
  for (const [x0, x1, floors, back0] of estate) {
    const top = podiumTop + (floors - 2) * storey, z = front - deckBack - back0, end = 2.4
    towerFace.push(face(x0 + end, x1 - end, podiumTop, top, z - 10, low ? z : z - 1, 12.8, storey * 4))
    // A blank end bay at each end of a length, with a column of pierced screen blocks lighting the stair.
    for (const ex of [x0, x1 - end]) stair(ex, ex + end, top, z - 10.3, z + .3)
    trim.push(slab(x0 + end, x1 - end, top, top + .6, z - .2, z, 6.4, 6))
    trim.push(slab(x0 + end, x1 - end, top - .01, top + .03, z - 10.02, z - .2, 6.4, 6))
    // Lift and tank houses on the roof.
    for (let bx = x0 + 12; bx < x1 - 8; bx += 22) trim.push(slab(bx, bx + 4, top, top + 2.4, z - 7, z - 3, 6.4, 6))
  }
  // The east end at Pui Man Street: blank painted end walls on the podium and the slab, and a stair core at the
  // back that stands a storey proud of the roof.
  {
    const [, x1, floors, back0] = estate[estate.length - 1], top = podiumTop + (floors - 2) * storey, z = front - deckBack - back0
    trim.push(slab(east, east + .06, 0, podiumTop + upper + .5, front - 9, front + .02, 6.4, 6))
    trim.push(slab(x1, x1 + .06, podiumTop, top + .9, z - 10.3, z + .3, 6.4, 6))
    trim.push(slab(x1 - 4, x1 + .06, 0, top + 3, z - 13.5, z - 10.3, 6.4, 6))
  }
  // Tung Tau Estate's taller towers behind, toward the east end.
  if (!range?.blockOnly) for (let bx = 40; bx < 120; bx += 24 + r() * 8) back.push(slab(bx, bx + 14 + r() * 6, 0, 52 + r() * 8, -92, -80, 6.4, 5.5))

  if (!low) root.add(screens.build(concrete('#ffffff')))
  if (!low) root.add(podiumFront(west, east, step, front, flatsFace), slabFront(estate, front, towerFace))

  // On the light path, window coolers on iron brackets and washing on poles stand out from the flats, so the front
  // is not one flat picture.
  const kit = random(1986), garments: T.BufferGeometry[][] = [[], [], []]
  for (let x = west; x + bay <= east; x += bay) {
    const pick = kit()
    if (low && pick < .45) {
      const ax = x + (kit() < .5 ? .75 : bay - .75), ay = shopTop + 1 + kit() * .3
      trim.push(slab(ax - .34, ax + .34, ay, ay + .44, front, front + .3, 6.4, 6))
      dark.push(slab(ax - .28, ax + .28, ay + .06, ay + .38, front + .3, front + .315, 6.4, 6))
      for (const side of [-.28, .25]) dark.push(slab(ax + side, ax + side + .03, ay - .2, ay, front, front + .04, 6.4, 6))
    }
    if (low && pick > .3 && pick < .75) {
      const px = x + 1.2 + kit() * 1.2, py = shopTop + 1.15
      dark.push(slab(px, px + .025, py, py + .025, front, front + 1.1, 6.4, 6))
      for (let n = 0, out = .25; out < 1 && n < 3; n++, out += .28) {
        const long = .28 + kit() * .34, wide = .16 + kit() * .1
        garments[Math.floor(kit() * 3)].push(new T.PlaneGeometry(wide, long).rotateY(Math.PI / 2).translate(px + .012, py - long / 2, front + out))
      }
    }
  }
  // Rain and waste pipes run down the front between some bays, clipped at each floor with a hopper at the head,
  // and bare aerials stand along the slab roofs.
  for (let x = west + bay * 2, k = 0; x < east; x += bay * 2, k++) {
    const head = podiumTop - .2 - (k % 3) * .15
    dark.push(slab(x - .045, x + .045, .1, head, front + .05, front + .13, 6.4, 6))
    trim.push(slab(x - .1, x + .1, head, head + .18, front + .02, front + .18, 6.4, 6))
    for (let y = .9; y < head; y += storey) trim.push(slab(x - .07, x + .07, y, y + .05, front, front + .14, 6.4, 6))
  }
  for (const [x0, x1, floors, back0] of estate) {
    const top = podiumTop + (floors - 2) * storey + .6, z = front - deckBack - back0 - .3
    for (let x = x0 + 4; x < x1 - 3; x += 5 + kit() * 7) {
      const tall = 1.2 + kit() * 1.4
      dark.push(slab(x, x + .06, top, top + tall, z, z + .06, 6.4, 6))
      for (let n = 0; n < 3; n++) dark.push(slab(x - .45 + n * .08, x + .51 - n * .08, top + tall - n * .22, top + tall - n * .22 + .035, z, z + .04, 6.4, 6))
    }
  }
  garments.forEach((list, i) => { if (list.length) root.add(new T.Mesh(merge(list), new T.MeshLambertMaterial({ color: ['#d9d5c8', '#8e3f36', '#40607c'][i], side: T.DoubleSide }))) })

  // A little of its own light, so the shaded face still reads pale as in the photographs.
  const lit = (map: T.Texture) => new T.MeshLambertMaterial({ map, emissive: '#ffe6c0', emissiveMap: map, emissiveIntensity: .14 })
  // The podium pictures start at the block's west end, so their piers fall on the bay lines.
  const fromWest = (map: T.Texture) => { map.offset.x = ((-west / (bay * 4)) % 1 + 1) % 1; return map }
  root.add(new T.Mesh(core, concrete('#8d8776')))
  const podium = new T.Mesh(merge(flatsFace), lit(fromWest(concreteGrain(low ? flatsTile(522) : podiumWallTile(), 4))))
  const tower = new T.Mesh(merge(towerFace), lit(low ? towerTile(523) : slabWallTile()))
  podium.receiveShadow = tower.receiveShadow = !low
  root.add(podium, tower)
  root.add(new T.Mesh(merge(cores), lit(coreTile(524, low))))
  root.add(new T.Mesh(merge(awnings), new T.MeshLambertMaterial({ map: awningCloth(), side: T.DoubleSide })))
  // The boards copied from photographs. Each picture is 4 m by 3.2 m, of which the board is the top.
  for (const [x, which] of estateShops) {
    const high = shopTop * BOARD, plane = new T.PlaneGeometry(bay - .4, high), uv = plane.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .05 + uv.getX(i) * .9, 1 - BOARD + uv.getY(i) * BOARD)
    const sign = new T.Mesh(plane, lit(copiedFront(which)))
    sign.position.set(x, shopTop - high / 2, front + .02)
    root.add(sign, boardFittings(x, front + .02))
    if (which !== 'parts' && which !== 'striped') continue
    const cloth = new T.Mesh(new T.BoxGeometry(bay - .6, .03, 1.1).rotateX(.4).translate(x, 2.36, front + .52), new T.MeshLambertMaterial({ map: copiedAwning(which, false), side: T.DoubleSide }))
    const valance = new T.Mesh(new T.PlaneGeometry(bay - .6, .34), new T.MeshLambertMaterial({ map: copiedAwning(which, true), side: T.DoubleSide }))
    valance.position.set(x, 2.36 - Math.sin(.4) * .55 - .17, front + .52 + Math.cos(.4) * .55)
    root.add(cloth, valance)
  }
  root.add(new T.Mesh(merge(dark), new T.MeshLambertMaterial({ color: '#55554d' })))
  root.add(new T.Mesh(merge(trim), concrete('#d6ccae')))
  root.add(estateRelief(west, east, step, front))
  if (back.length) root.add(new T.Mesh(merge(back), new T.MeshLambertMaterial({ map: estateTile(411, '#c9b49c') })))

  // The far pavement from the kerb to under the block, a kerb railing (U24) and a few street trees.
  const deep = 14, rail = road.farKerb - .3
  const inRange = ([x]: number[]) => x > from + 1 && x < to - 1
  const pave = new T.Mesh(new T.BoxGeometry(300, .14, deep), new T.MeshLambertMaterial({ color: '#77746c' }))
  pave.position.set(0, .02, road.farKerb - deep / 2)
  if (!range?.blockOnly) root.add(pave)
  const iron = new T.MeshLambertMaterial({ color: '#3d4a42' }), d = new T.Object3D()
  const many = (geo: T.BufferGeometry, m: T.Material, at: [number, number, number, number][]) => {
    const mesh = new T.InstancedMesh(geo, m, at.length)
    at.forEach(([px, py, pz, scale], k) => { d.position.set(px, py, pz); d.scale.setScalar(scale); d.updateMatrix(); mesh.setMatrixAt(k, d.matrix) })
    root.add(mesh)
  }
  if (!range?.blockOnly) many(new T.BoxGeometry(.06, 1, .06), iron, Array.from({ length: 200 }, (_, k) => [-100 + k, .55, rail, 1]))
  if (!range?.blockOnly) for (const y of [.55, 1.05]) { const bar = new T.Mesh(new T.BoxGeometry(200, .05, .05), iron); bar.position.set(0, y, rail); root.add(bar) }
  // Trees stand midway between the lamps, so no crown swallows a globe.
  const trees = Array.from({ length: low ? 6 : 11 }, (_, k) => [-108 + 12 * Math.floor(k * (low ? 3 : 1.5)) + (r() - .5) * 3, front + 3.4 + r() * .8, .6 + r() * .4]).filter(inRange)
  // Where trees and lamps stand, for anything placed on this pavement later (estate-market.ts).
  const lamps: [number, number, number, number][] = Array.from({ length: low ? 8 : 16 }, (_, k) => [-90 + k * (low ? 24 : 12), 0, front + 1.7, 1] as [number, number, number, number]).filter(inRange)
  parent.userData.farPosts = [...trees.map(([x, z]) => ({ x, z, r: .3 })), ...lamps.map(([x, , z]) => ({ x, z, r: .12 }))]
  many(new T.CylinderGeometry(.14, .22, 3.2, 6), new T.MeshLambertMaterial({ color: '#4d3d2c' }), trees.map(([px, pz]) => [px, 1.6, pz, 1]))
  many(crown(), new T.MeshLambertMaterial({ map: leaves(), alphaTest: .5, side: T.DoubleSide, emissive: '#1a2614' }), trees.map(([px, pz, s]) => [px, 3.6 + s * .5, pz, s]))
  // The estate's yellow globe lamps along its pavement (U06).
  many(new T.CylinderGeometry(.06, .08, 3.6, 6).translate(0, 1.8, 0), new T.MeshLambertMaterial({ color: '#1d1f1d' }), lamps)
  many(new T.SphereGeometry(.3, 12, 8).translate(0, 3.85, 0), new T.MeshLambertMaterial({ color: '#e8a618', emissive: '#e8a618', emissiveIntensity: .55 }), lamps)
  // The hills north of the town, behind the estate in the aerial photographs (P20). Hazed by hand, since at this range
  // the scene's fog would erase them.
  for (const [z, base, colour, seed] of range?.blockOnly ? [] : [[-150, 26, '#5d6d68', 7], [-175, 46, '#7d8d94', 19]] as const) {
    const q = random(seed), ridge = new T.Shape()
    ridge.moveTo(-320, 0)
    for (let px = -320; px <= 320; px += 20) ridge.lineTo(px, base * (.7 + q() * .5) + 6 * Math.sin(px / 47 + seed))
    ridge.lineTo(320, 0)
    const hill = new T.Mesh(new T.ShapeGeometry(ridge), new T.MeshLambertMaterial({ color: colour, fog: false }))
    hill.position.z = z
    root.add(hill)
  }
  parent.add(root)
  return root
}
