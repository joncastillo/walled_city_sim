import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lampSmears, lump, puddle } from './index'

// The wash place under the taps (P27): small wet mosaic setts with domed glaze and sunk grout, a worn
// concrete kerb along the front and a round floor gully. Metres, floor at y = 0, front toward -Z.

const SETT = .032, CELL = 20 // one 20 px cell to a sett

// Colour, height and roughness drawn together, so every tile's glaze, chip and bed agree.
function setts(wide: number, long: number, seed: number, drain: [number, number]) {
  const w = Math.round(wide / SETT) * CELL, h = Math.round(long / SETT) * CELL
  const layers = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: w, height: h }))
  const [colour, height, rough] = layers.map(c => c.getContext('2d')!)
  const r = random(seed)
  colour.fillStyle = '#5d5544'; colour.fillRect(0, 0, w, h)
  height.fillStyle = '#404040'; height.fillRect(0, 0, w, h)
  rough.fillStyle = '#4c4c4c'; rough.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += CELL) for (let x = 0; x < w; x += CELL) {
    // Laid by hand: rows wander and no two setts quite square.
    const cx = x + 10 + Math.sin(y / 97 + seed) * 2 + (r() - .5) * 2, cy = y + 10 + Math.sin(x / 131) * 2 + (r() - .5) * 2
    const pick = r(), half = 7.6 + r() * .9
    if (r() < .016) { height.fillStyle = '#202020'; height.fillRect(cx - 9, cy - 9, 18, 18); colour.fillStyle = '#4a4334'; colour.fillRect(cx - 9, cy - 9, 18, 18); continue }
    const tone = new T.Color(pick > .93 ? '#4f6258' : pick > .86 ? '#d6caa0' : pick < .1 ? '#6e4f30' : pick < .45 ? '#a88e58' : '#bca56e').multiplyScalar(.84 + r() * .28)
    for (const c of [colour, height, rough]) { c.save(); c.translate(cx, cy); c.rotate((r() - .5) * .07) }
    const tile = (c: CanvasRenderingContext2D, fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); c.roundRect(-half, -half, half * 2, half * 2, 2.5); c.fill() }
    tile(colour, '#' + tone.getHexString())
    // A glaze pooled darker at the edges, pale where the light sits on the crown.
    const glaze = colour.createRadialGradient(-3, -3, 1, 0, 0, half * 1.4)
    glaze.addColorStop(0, 'rgba(255,240,200,.18)'); glaze.addColorStop(1, 'rgba(30,20,6,.22)')
    tile(colour, glaze)
    const dome = height.createRadialGradient(0, 0, 2, 0, 0, half * 1.35)
    dome.addColorStop(0, '#d8d8d8'); dome.addColorStop(.7, '#c0c0c0'); dome.addColorStop(1, '#808080')
    tile(height, dome)
    tile(rough, pick > .7 ? '#1c1c1c' : '#2c2c2c')
    if (r() < .07) { // chipped corner down to the body
      colour.fillStyle = '#6a604c'; colour.beginPath(); colour.moveTo(half, half); colour.lineTo(half - 4 - r() * 5, half); colour.lineTo(half, half - 4 - r() * 5); colour.fill()
    }
    for (const c of [colour, height, rough]) c.restore()
  }
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, far: number, tone: string) => {
    const soft = c.createRadialGradient(x, y, 0, x, y, far)
    soft.addColorStop(0, `rgba(${tone})`); soft.addColorStop(1, `rgba(${tone.replace(/[^,]+$/, '0')})`)
    c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
  }
  // Dirt settled in patches; black-green slime along the wall (the far edge is the bottom of the canvas).
  for (let i = 0; i < 80; i++) blot(colour, r() * w, r() * h, 18 + r() * 70, '34,26,10,.42')
  for (let i = 0; i < 90; i++) blot(colour, r() * w, h - r() * r() * h * .3, 8 + r() * 38, '16,24,8,.7')
  for (let i = 0; i < 40; i++) blot(rough, r() * w, r() * h, 24 + r() * 80, '8,8,8,.75')
  // Soap scum and lime left in a broken ring round the gully.
  const px = (drain[0] / wide + .5) * w, py = (drain[1] / long + .5) * h, k = CELL / SETT
  for (let i = 0; i < 70; i++) {
    const a = r() * 7, far = (.15 + r() * r() * .1) * k
    blot(colour, px + Math.cos(a) * far, py + Math.sin(a) * far, 4 + r() * 14, '206,200,172,.5')
    blot(rough, px + Math.cos(a) * far, py + Math.sin(a) * far, 4 + r() * 14, '150,150,150,.5')
  }
  blot(colour, px, py, .19 * k, '12,9,4,.55')
  for (let i = 0; i < 2600; i++) { colour.fillStyle = i % 5 ? 'rgba(24,18,8,.45)' : 'rgba(225,218,190,.35)'; colour.fillRect(r() * w, r() * h, 1 + r() * r() * 3, 1 + r() * r() * 3) }
  const [map, bump, gloss] = layers.map(source => canvasMap(w, h, c => c.drawImage(source, 0, 0)))
  bump.colorSpace = gloss.colorSpace = T.NoColorSpace
  return { map, bump, gloss }
}

// A cast upstand in worn lengths, chipped along its arris, the foot dark with standing damp.
function kerbRun(g: T.Group, from: number, to: number, z: number, seed: number) {
  const r = random(seed)
  const concrete = new T.MeshStandardMaterial({ color: '#a09278', roughness: .5, vertexColors: true })
  for (let x = from; x < to - .02;) {
    const long = Math.min(to - x, .26 + r() * .3), high = .03 + r() * .006
    const geo = new RoundedBoxGeometry(long - .006, high, .062, 3, .012)
    const p = geo.attributes.position, colour: number[] = []
    for (let i = 0; i < p.count; i++) {
      const at = p.getX(i) + x, up = p.getY(i) / high + .5
      const wob = Math.sin(at * 61 + seed) * Math.sin(at * 23 + p.getZ(i) * 90)
      p.setXYZ(i, p.getX(i), p.getY(i) - (up > .5 ? Math.max(0, wob - .35) * .012 : 0), p.getZ(i) + Math.sin(at * 37) * .003)
      const shade = (.34 + .66 * Math.min(1, up * 1.5)) * (.86 + .14 * Math.sin(at * 17 + up * 4) + .08 * wob)
      colour.push(shade, shade * .98, shade * .93)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, concrete)
    m.position.set(x + long / 2, high / 2 - .002, z)
    m.rotation.y = (r() - .5) * .025
    m.castShadow = m.receiveShadow = true
    g.add(m)
    x += long
  }
  const grit = new T.MeshStandardMaterial({ color: '#2b281f', roughness: .3 })
  for (let i = 0; i < (to - from) * 90; i++) {
    const s = .003 + r() * r() * .009, bit = lump(s, s * .7, s, 3100 + i % 30, grit)
    bit.position.set(from + r() * (to - from), 0, z + (r() < .6 ? .034 : -.034) + (r() - .5) * .012)
    g.add(bit)
  }
}

// A round floor gully: dark sump, raised iron seat and slotted bars, rust bled round it, hair and scum caught.
export function floorDrain(radius = .14, seed = 8) {
  const g = new T.Group(), r = random(seed)
  const iron = new T.MeshStandardMaterial({ color: '#77695a', roughness: .34, metalness: .75 })
  const rust = new T.MeshStandardMaterial({ color: '#5c3a1e', roughness: .5, metalness: .35 })
  const flat = (geo: T.BufferGeometry, material: T.Material, y: number) => {
    const m = new T.Mesh(geo, material)
    m.rotation.x = -Math.PI / 2; m.position.y = y
    g.add(m)
    return m
  }
  flat(new T.CircleGeometry(radius, 32), new T.MeshBasicMaterial({ color: '#030302' }), .004)
  // The cement collar it is bedded in, then the iron seat.
  flat(new T.RingGeometry(radius + .012, radius + .045, 40), new T.MeshStandardMaterial({ color: '#6e6757', roughness: .42 }), .0045)
  flat(new T.TorusGeometry(radius + .006, .011, 8, 40), iron, .008)
  flat(new T.TorusGeometry(radius - .012, .006, 6, 36), rust, .009)
  for (let x = -radius + .034; x < radius - .016; x += .028) {
    const half = Math.sqrt(radius * radius - x * x) - .012
    rod(g, [x, .01, -half], [x, .01, half], .0052, iron, 6)
  }
  rod(g, [-radius + .01, .009, 0], [radius - .01, .009, 0], .0048, rust, 6)
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.3, far = radius * (i < 24 ? .92 + r() * .25 : r() * .8), s = .003 + r() * r() * .012
    const bit = lump(s, s * .5, s * 1.4, seed + i, i % 3 ? rust : iron)
    bit.position.set(Math.cos(a) * far, .009, Math.sin(a) * far)
    g.add(bit)
  }
  return g
}

// kerb is the run of the front upstand in local X; leave a gap where something lies across the edge.
export function washFloor(wide = 1.8, long = 1.2, seed = 12, drainAt: [number, number] = [wide * .18, -long * .06], kerb: [number, number] = [-wide / 2, wide / 2]) {
  const g = new T.Group()
  const { map, bump, gloss } = setts(wide, long, seed, drainAt)
  const geo = new T.PlaneGeometry(wide, long)
  geo.rotateX(-Math.PI / 2)
  // The far edge of the canvas is +Z, the wall.
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  const floor = new T.Mesh(geo, new T.MeshStandardMaterial({ map, color: '#e4dcc8', roughness: 1, roughnessMap: gloss, metalness: .2, bumpMap: bump, bumpScale: 3, envMap: lampSmears(), envMapIntensity: .42, emissive: '#c8b890', emissiveMap: map, emissiveIntensity: .035 }))
  floor.position.y = .002
  floor.receiveShadow = true
  const drain = floorDrain(.11, seed)
  drain.position.set(drainAt[0], 0, drainAt[1])
  g.add(floor, drain)
  kerbRun(g, kerb[0], kerb[1], -long / 2 - .012, seed + 5)
  // Water standing in the low places and running from the taps to the drain.
  const r = random(seed + 31)
  for (let i = 0; i < 9; i++) {
    const t = i / 8, film = puddle(.08 + r() * .18, .05 + r() * .12, seed + i * 7, 1.1)
    film.position.set(T.MathUtils.lerp(wide * .34, drainAt[0], t) + (r() - .5) * .12, .0035 + i * .0001, T.MathUtils.lerp(long * .28, drainAt[1], t) + (r() - .5) * .12)
    film.rotation.y = r() * 6
    g.add(film)
  }
  return g
}
