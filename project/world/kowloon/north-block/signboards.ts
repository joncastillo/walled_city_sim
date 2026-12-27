import { wearBoard } from './sign-wear'
import { describe } from '../../../../engine/entities'
import { textureURL } from '../../../../engine/quality'
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { boardFrames } from './board-frames'

// The road face of the walled city was crowded with the boards of its unlicensed dentists and doctors (Girard's photos of
// the Tung Tau Tsuen Road front). Every name here is invented. Sheets share materials, so the detail group merges them.
const low = tier === 'low'
// Sign writers used a heavy brush regular script. The boards' paintings in public/signs are made from these canvases.
const FONT = '"DFKai-SB", "KaiTi", "SignBrush", serif'
const texts = ['\u{7259}\u{79d1}\u{91ab}\u{751f}', '\u{9673}\u{6c0f}\u{7259}\u{79d1}', '\u{897f}\u{91ab}\u{8a3a}\u{6240}', '\u{9472}\u{7259}\u{812b}\u{7259}', '\u{674e}\u{6587}\u{7259}\u{91ab}', '\u{4e2d}\u{91ab}\u{8dcc}\u{6253}', '\u{7259}\u{75db}\u{5373}\u{6b62}', '\u{9ec3}\u{6c0f}\u{897f}\u{91ab}', '\u{5927}\u{773e}\u{8a3a}\u{6240}', '\u{5f35}\u{6a39}\u{8f1d}\u{7259}\u{79d1}', '\u{897f}\u{91ab}\u{6797}\u{5fd7}\u{826f}', '\u{5bcc}\u{58eb}\u{7259}\u{79d1}\u{6240}', '\u{65b0}\u{8208}\u{91ab}\u{52d9}\u{6240}', '\u{5149}\u{660e}\u{7259}\u{91ab}']
const colours = [['#e9e4d2', '#a5231c'], ['#e9e4d2', '#1c1c1a'], ['#e9e4d2', '#1f3f86'], ['#a5231c', '#f2e7c4'], ['#e9e4d2', '#1c1c1a'], ['#e8b423', '#1c1c1a'], ['#1b1b19', '#e8b84a'], ['#e9e4d2', '#a5231c'], ['#21498f', '#eee8d6'], ['#d9691e', '#161412'], ['#e3d9b4', '#1f4a3a']]

let flat: T.MeshLambertMaterial[] | null = null, tall: T.MeshLambertMaterial[] | null = null
function sheet(i: number, upright: boolean) {
  const n = i % texts.length, clinic = n === 8 // The named clinic of U26: black on white, two small characters set inside.
  const text = [...texts[n]], [paper, ink] = clinic ? ['#e9e4d2', '#171614'] : colours[i % colours.length], r = random(40 + i)
  const named = clinic && !upright // U26's board, lettered as photographed.
  const map = canvasMap(upright ? 96 : named ? 768 : 384, upright ? 384 : named ? 278 : 96, c => {
    const w = c.canvas.width, h = c.canvas.height
    c.fillStyle = named ? '#c6bb97' : paper; c.fillRect(0, 0, w, h)
    if (named) { lettered(c, text, ink, r); return }
    c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(5, 5, w - 10, h - 10)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 ' + Math.min(70, Math.floor(360 / text.length)) + 'px ' + FONT
    c.strokeStyle = ink; c.lineWidth = 3.4; c.lineJoin = 'round' // Loaded brush: thicker than the face is drawn.
    text.forEach((ch, k) => {
      const x = upright ? w / 2 : w * (k + .5) / text.length, y = upright ? h * (k + .5) / text.length : h / 2 + 2
      c.fillText(ch, x, y)
      c.strokeText(ch, x, y)
    })
    // Rust weeping from the two hanging screws.
    for (const x of [w * .12, w * .88]) { c.fillStyle = 'rgba(120,58,22,.5)'; c.beginPath(); c.arc(x, 7, 3, 0, 7); c.fill(); c.fillRect(x - 1, 7, 2, h * (.25 + r() * .5)) }
    for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(55,42,28,' + (.05 + r() * .13) + ')'; c.fillRect(r() * w, r() * h * .7, 2 + r() * 4, 8 + r() * h * .4) }
  })
  if (!named) painted(map, 'sign-' + i % texts.length + (upright ? 'tall' : 'flat'))
  // A little of its own colour stands in for the tubes that lit these boards.
  return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: named ? .14 : .24 })
}
const rim = new T.MeshLambertMaterial({ color: '#35302a' })
const chain = new T.MeshLambertMaterial({ color: '#2e2a25' }) // Black iron links.

// Four heavy characters filling the board, two small ones set between the middle pair, and years of runs and grime.
function lettered(c: CanvasRenderingContext2D, text: string[], ink: string, r: () => number) {
  const w = c.canvas.width, h = c.canvas.height
  const write = (ch: string, x: number, y: number, size: number, wide: number) => {
    c.save(); c.translate(x, y); c.scale(wide, 1)
    c.font = '900 ' + size + 'px ' + FONT
    c.fillStyle = c.strokeStyle = ink; c.lineWidth = size * .028; c.lineJoin = 'round'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.strokeText(ch, 0, 0); c.fillText(ch, 0, 0)
    // A loaded brush drags: the same stroke laid again a little down and across.
    c.transform(1, -.035, -.05, 1, size * .006, size * .006); c.strokeText(ch, 0, 0); c.fillText(ch, 0, 0)
    c.restore()
  }
  // Characters go on a clear layer first, are swollen by blur and cut again: round, joined, loaded-brush strokes.
  const face = c, layer = document.createElement('canvas')
  layer.width = w; layer.height = h
  c = layer.getContext('2d')!
  text.forEach((ch, k) => write(k === 1 ? '\u{8846}' : ch, w * [.13, .358, .657, .872][k], h * .53, h * .635, k === 1 ? .92 : 1))
  const soft = document.createElement('canvas')
  soft.width = w; soft.height = h
  const s = soft.getContext('2d')!
  s.filter = 'blur(1.6px)'; s.drawImage(layer, 0, 0)
  // The brush loads unevenly: swellings along some strokes, dry nicks out of others.
  s.filter = 'blur(2px)'
  const ink0 = s.getImageData(0, 0, w, h).data
  for (let k = 0; k < 420; k++) {
    const x = Math.floor(r() * w), y = Math.floor(r() * h)
    if (ink0[(y * w + x) * 4 + 3] < 60) continue
    s.fillStyle = ink; s.beginPath(); s.ellipse(x, y, 2 + r() * 5, 1 + r() * 2, -.5 + r() * .4, 0, 7); s.fill()
  }
  const px = s.getImageData(0, 0, w, h)
  // Cut the letters again from a gently bent copy, so no stroke runs ruler straight.
  const from = px.data.slice()
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = Math.max(0, Math.min(w - 1, Math.round(x + 5 * Math.sin(y / 31 + x / 97)))), sy = Math.max(0, Math.min(h - 1, Math.round(y + 6 * Math.sin(x / 43 + y / 89))))
    const i = (y * w + x) * 4, k = (sy * w + sx) * 4
    px.data.set(from.subarray(k, k + 3), i)
    px.data[i + 3] = Math.max(0, Math.min(255, (from[k + 3] - 74) * 5))
  }
  s.putImageData(px, 0, 0)
  c = face
  // Yellowing in patches.
  for (let k = 0; k < 16; k++) {
    const x = r() * w, y = r() * h, d = 30 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, d)
    g.addColorStop(0, 'rgba(150,118,48,' + (.14 + r() * .18) + ')'); g.addColorStop(1, 'rgba(150,118,48,0)')
    c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
  }
  c.drawImage(soft, 0, 0)
  write('\u{798f}', w * .51, h * .22, h * .19, 1)
  write('\u{5229}', w * .495, h * .83, h * .19, 1)
  // Grey stains of very unlike size: each a crowd of small spots, hard at the edge, thinning outwards.
  for (const [sx, sy, sd, sa] of [[.05, .78, 120, .2], [.3, .07, 55, .16], [.58, .68, 30, .14], [.93, .22, 95, .18], [.76, .96, 60, .2], [.45, .4, 16, .2]]) {
    for (let j = 0; j < sd * 6; j++) {
      const t = r() * r(), q = r() * 7
      c.fillStyle = 'rgba(56,52,44,' + sa * (.4 + r()) + ')'
      c.beginPath(); c.arc(w * sx + Math.cos(q) * t * sd * 1.7, h * sy + Math.sin(q) * t * sd, .8 + r() * r() * sd * .09, 0, 7); c.fill()
    }
  }
  // Blotched damp, and long rusty runs under the rail and the chain screws.
  for (let k = 0; k < 24; k++) {
    const x = r() * w, y = r() < .6 ? r() * h * .25 : h - r() * h * .2, d = 14 + r() * 60, g = c.createRadialGradient(x, y, 0, x, y, d)
    g.addColorStop(0, 'rgba(84,70,48,' + (.12 + r() * .22) + ')'); g.addColorStop(1, 'rgba(84,70,48,0)')
    c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
  }
  for (let k = 0; k < 22; k++) {
    const x = k < 8 ? w * (k < 4 ? .12 : .88) + (r() - .5) * 30 : r() * w, len = h * (.2 + r() * .75), g = c.createLinearGradient(0, 0, 0, len)
    g.addColorStop(0, 'rgba(92,58,30,' + (.25 + r() * .3) + ')'); g.addColorStop(1, 'rgba(92,58,30,0)')
    c.fillStyle = g; c.fillRect(x, 8, 2 + r() * 7, len)
  }
  // Grey film, heavier towards the edges, and thin runs from the top rail.
  const film = c.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .6)
  film.addColorStop(0, 'rgba(90,86,74,.04)'); film.addColorStop(1, 'rgba(70,62,48,.42)')
  c.fillStyle = film; c.fillRect(0, 0, w, h)
  for (let k = 0; k < 70; k++) { c.fillStyle = 'rgba(70,58,42,' + (.05 + r() * .16) + ')'; c.fillRect(r() * w, r() * r() * h, 1 + r() * 4, 20 + r() * h * .6) }
  for (let k = 0; k < 60; k++) {
    const x = r() * w, y = r() * h, d = 8 + r() * r() * 46
    for (let j = 0; j < 7; j++) {
      const px = x + (r() - .5) * d * 1.6, py = y + (r() - .5) * d, rad = d * (.25 + r() * .5), g = c.createRadialGradient(px, py, 0, px, py, rad)
      g.addColorStop(0, 'rgba(62,62,58,' + (.04 + r() * .1) + ')'); g.addColorStop(1, 'rgba(62,62,58,0)')
      c.fillStyle = g; c.fillRect(px - rad, py - rad, rad * 2, rad * 2)
    }
  }
  // The raised metal frame round the face.
  c.strokeStyle = '#8d877a'; c.lineWidth = 9; c.strokeRect(5, 5, w - 10, h - 10)
  c.strokeStyle = '#4a443a'; c.lineWidth = 2; c.strokeRect(11, 11, w - 22, h - 22)
}

// As photographed (U26): a bar above each board, the board hung from it on two short chains, and the bar carried
// back to the wall. Returns the space the board and its iron take.
type Part = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => unknown
export function hang(part: Part, iron: T.Material, x: number, y: number, z: number, w: number, h: number, flat: boolean, wall: number) {
  const bar = y + h / 2 + .13
  // Chain: links turned turn about.
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    const link = new T.TorusGeometry(.017, .0032, 4, 10).scale(1, 1.6, 1)
    if (k % 2) link.rotateY(Math.PI / 2)
    part(link, chain, flat ? x + s * w * .38 : x, bar - .02 - k * .028, flat ? z : z + s * w * .38)
  }
  if (flat) {
    part(new T.BoxGeometry(w + .12, .035, .035), iron, x, bar, z)
    for (const s of [-1, 1]) part(new T.BoxGeometry(.035, .035, Math.max(.02, wall - z)), iron, x + s * (w / 2 + .05), bar, (wall + z) / 2)
  } else {
    const from = z - w / 2 - .06
    part(new T.BoxGeometry(.035, .035, wall - from), iron, x, bar, (wall + from) / 2)
  }
  const sx = flat ? w + .14 : .1, near = flat ? z - .05 : z - w / 2 - .07
  const space = new T.Box3(new T.Vector3(x - sx / 2, y - h / 2, near), new T.Vector3(x + sx / 2, bar + .02, wall))
  ;((globalThis as { boardsUp?: T.Box3[] }).boardsUp ||= []).push(space)
  return space
}

// The boards' faces repainted by a local Krea model from their own lettered canvases (public/signs). The canvas stays
// as it is until the painting arrives, or if there is none.
export function painted(map: T.CanvasTexture, name: string) {
  map.name = name
  const art = new Image()
  art.onload = () => {
    const canvas = map.image as HTMLCanvasElement
    canvas.getContext('2d')!.drawImage(art, 0, 0, canvas.width, canvas.height)
    wearBoard(canvas, name)
    map.needsUpdate = true
  }
  art.src = textureURL(name + '.webp', '/signs/' + name + '.webp')
}

// One road face. at(u, out) puts a point u along the face and out from it. `from` is the lowest sign height, raised where
// shops or the owner's painted boards need the first floor.
// The boards beyond the stretch matched to the photograph (photo-signs.ts), placed one by one. Each column of the street
// has its boards written out below: position along the road (x), height, width, height of the board and its wording.
// Flat boards are centred on a column; standing boards sit midway to the next one, so none can cross another.
type Row = [x: number, y: number, w: number, h: number, text: number]
const flats: Row[] = [
  [4.6, 3.75, 1.9, .55, 0], [4.6, 6.4, 1.6, .48, 7],
  [8.2, 4.35, 1.7, .5, 4],
  [11.8, 3.7, 2.0, .58, 8], [11.8, 7.3, 1.7, .5, 11],
  [15.4, 5.1, 1.8, .52, 1],
  [19, 3.85, 1.6, .5, 13], [19, 6.6, 1.9, .55, 3],
  [22.6, 4.7, 1.94, .7, 8],
  [22.3, 5.54, 2.1, .6, 1], [23.0, 3.96, 1.5, .42, 4], [21.18, 4.75, .5, .42, 2], [24.0, 4.6, .5, .42, 7], // Crowding it above and below, as in U26.
  [26.2, 3.7, 1.7, .5, 2], [26.2, 7.0, 1.5, .46, 12],
  [29.8, 5.3, 1.9, .54, 10],
  [34, 3.9, 1.8, .52, 5], [38, 4.8, 1.7, .5, 9],
  [-24.4, 3.8, 1.8, .54, 4], [-24.4, 6.5, 1.6, .48, 0],
  [-28, 4.7, 1.9, .55, 6],
  [-31.6, 3.7, 1.6, .5, 1], [-31.6, 7.1, 1.8, .52, 6],
  [-35.2, 5.0, 1.7, .5, 13],
  [-38.8, 3.9, 1.9, .55, 3], [-42.4, 4.6, 1.6, .48, 11],
]
const talls: Row[] = [
  [6.4, 5.4, .62, 2.6, 9], [10, 6.6, .55, 2.2, 1], [13.6, 5.0, .65, 2.8, 4], [17.2, 7.0, .55, 2.3, 8], [20.8, 5.3, .6, 2.5, 13],
  [24.4, 6.4, .55, 2.2, 0], [28, 4.9, .62, 2.6, 3], [31.9, 6.7, .55, 2.3, 6], [36, 5.6, .6, 2.4, 11],
  [-22.6, 5.6, .6, 2.5, 2], [-26.2, 6.8, .55, 2.2, 10], [-29.8, 5.1, .65, 2.8, 5], [-33.4, 6.5, .55, 2.3, 12], [-37, 5.4, .6, 2.5, 7], [-40.6, 6.2, .55, 2.2, 4],
]

// The space they take, so that no cage is built through one.
export const boardSpaces = [
  ...flats.map(([x, y, w, h]) => new T.Box3(new T.Vector3(x - w / 2 - .1, y - h / 2 - .1, -.6), new T.Vector3(x + w / 2 + .1, y + h / 2 + .1, 1.9))),
  ...talls.map(([x, y, , h]) => new T.Box3(new T.Vector3(x - .25, y - h / 2 - .1, -.6), new T.Vector3(x + .25, y + h / 2 + .1, 1.9))),
]

// What fixes each board to its wall, keyed by painting name: plates and bolts where the iron enters, the shade the board
// throws, and one more fitting of its own. Inferred, not copied from a photograph.
type Fitting = 'stay' | 'cable' | 'lamp' | 'runs' | 'wedge'
const fitted: Record<string, Fitting> = { 'sign-4flat': 'stay', 'sign-3tall': 'wedge', 'sign-3flat': 'runs', 'sign-2tall': 'lamp', 'sign-2flat': 'cable', 'sign-1flat': 'stay', 'sign-13tall': 'wedge', 'sign-13flat': 'runs', 'sign-12tall': 'lamp', 'sign-12flat': 'cable', 'sign-11tall': 'stay', 'sign-11flat': 'wedge', 'sign-10tall': 'runs', 'sign-10flat': 'lamp', 'sign-0tall': 'cable', 'sign-0flat': 'stay',}
let soft: T.MeshBasicMaterial | undefined, rust: T.MeshBasicMaterial | undefined
const decal = (draw: (c: CanvasRenderingContext2D) => void) => new T.MeshBasicMaterial({ map: canvasMap(64, 128, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
function fix(part: Part, name: string, x: number, y: number, z: number, w: number, h: number, flat: boolean, wall: number) {
  const extra = fitted[name]
  if (!extra) return
  soft ??= decal(c => { c.filter = 'blur(7px)'; c.fillStyle = '#00000085'; c.fillRect(12, 14, 40, 100) })
  rust ??= decal(c => {
    for (const [at, wide, long, alpha] of [[24, 9, 108, .7], [33, 5, 70, .6], [40, 4, 124, .45]]) {
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(120,58,22,' + alpha + ')'); run.addColorStop(1, 'rgba(120,58,22,0)')
      c.fillStyle = run; c.fillRect(at - wide / 2, 0, wide, long)
    }
  })
  const iron = chain, bolt = new T.MeshLambertMaterial({ color: '#7d5a3c' }), bar = y + h / 2 + .13
  // A face on the wall, turned to look out into the road.
  const onWall = (m: T.Material, u: number, v: number, sx: number, sy: number, out = .006) => part(new T.PlaneGeometry(sx, sy).rotateY(Math.PI), m, u, v, wall - out)
  const rod = (a: number[], b: number[], thick: number, m: T.Material = iron) => {
    const from = new T.Vector3(...a as [number, number, number]), to = new T.Vector3(...b as [number, number, number]), along = to.clone().sub(from)
    const geo = new T.CylinderGeometry(thick, thick, along.length(), 6)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize()))
    part(geo, m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  }
  const feet = flat ? [[x - w / 2 - .05, bar], [x + w / 2 + .05, bar]] : [[x, bar], [x, y - h / 2 + .08]]
  for (const [u, v] of feet) {
    part(new T.BoxGeometry(.11, .13, .012), iron, u, v, wall - .006)
    for (const du of [-.035, .035]) for (const dv of [-.045, .045]) part(new T.SphereGeometry(.011, 6, 4), bolt, u + du, v + dv, wall - .014)
    onWall(rust!, u, v - .3, .13, .5, .014)
  }
  if (flat) onWall(soft!, x + .08, y - .14, w * 1.25, h * 1.6)
  else onWall(soft!, x + .14, y - .16, .34, h * 1.2)
  if (extra === 'stay') for (const [u, v] of flat ? feet : feet.slice(0, 1)) {
    rod([u, v + .42, wall - .01], [u, v + .01, flat ? z : z - w / 2], .006)
    part(new T.BoxGeometry(.06, .06, .012), iron, u, v + .42, wall - .006)
  }
  if (extra === 'cable') {
    const u = x + (flat ? w * .34 : 0), black = new T.MeshLambertMaterial({ color: '#171614' })
    const run = new T.CatmullRomCurve3([[u, y + h / 2, z + (flat ? .02 : w * .3)], [u + .12, y + h / 2 + .03, (z + wall) / 2], [u + .2, y + h / 2 + .24, wall - .03], [u + .22, bar + .7, wall - .012]].map(p => new T.Vector3(...p as [number, number, number])))
    part(new T.TubeGeometry(run, 20, .009, 5), black, 0, 0, 0)
    part(new T.BoxGeometry(.09, .12, .05), black, u + .22, bar + .74, wall - .025)
  }
  if (extra === 'lamp') {
    // A tube on two short arms over the board, its own light falling on the lettering.
    const front = flat ? z - .2 : z, top = y + h / 2 + .09
    const tube = new T.MeshBasicMaterial({ color: '#e8f4e4' })
    if (flat) {
      for (const s of [-1, 1]) rod([x + s * w * .3, top + .04, z], [x + s * w * .3, top + .02, front], .007)
      part(new T.BoxGeometry(w * .8, .03, .075), iron, x, top + .035, front)
      part(new T.BoxGeometry(w * .74, .022, .03), tube, x, top + .01, front)
    } else for (const s of [-1, 1]) {
      rod([x, top + .06, z], [x + s * .17, top + .03, z], .007)
      part(new T.BoxGeometry(.075, .03, w * .9), iron, x + s * .17, top + .025, z)
      part(new T.BoxGeometry(.03, .022, w * .82), tube, x + s * .17, top, z)
    }
  }
  if (extra === 'runs') for (const s of [-1, 1]) onWall(rust!, x + s * (flat ? w * .3 : .05), y - h / 2 - .36, .22, .72, .008)
  if (extra === 'wedge') {
    // Timber packing driven in under the foot, to hold the board off a wall that is out of true.
    const timber = new T.MeshLambertMaterial({ color: '#6b4c2e' })
    for (const s of [-1, 1]) {
      if (flat) rod([x + s * w * .4, y - h / 2 - .02, z], [x + s * w * .4, y - h / 2 - .06, wall], .028, timber)
      else if (s > 0) rod([x, y, z + w / 2], [x, y - .03, wall], .032, timber)
    }
  }
}

// wallAt gives the built front behind a point (facade-depth.ts), or null where there is nothing to fix a board to.
export function streetBoards(wallAt: (x: number, y: number) => number | null) {
  const g = new T.Group()
  const part = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, yaw = 0) => {
    const mesh = new T.Mesh(geo, m)
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    if (geo instanceof T.PlaneGeometry) describe(mesh, 'object', 'Road sign', ['study-5'])
    g.add(mesh)
  }
  const art = new Map<string, T.MeshLambertMaterial>()
  const face = (text: number, tall: boolean) => {
    const key = text + (tall ? 't' : 'f')
    if (!art.has(key)) art.set(key, sheet(text, tall))
    return art.get(key)!
  }
  const frames = boardFrames()
  for (const [x, y, w, h, text] of flats) {
    const wall = wallAt(x, y)
    if (wall === null) continue
    // In front of the frontmost wall behind either end, so a stepped front cannot swallow half a board.
    const z = Math.min(wall, wallAt(x - w / 2, y) ?? wall, wallAt(x + w / 2, y) ?? wall) - .36 // Clear of the sills and hoods.
    part(new T.BoxGeometry(w, h, .08), rim, x, y, z)
    part(new T.PlaneGeometry(w - .03, h - .03), face(text, false), x, y, z - .045, Math.PI)
    frames.add(w, h, x, y, z - .045, Math.PI, 'nb-sign-' + text % texts.length + 'flat')
    hang(part, rim, x, y, z, w, h, true, z + .36)
    fix(part, 'sign-' + text % texts.length + 'flat', x, y, z, w, h, true, z + .36)
    for (const s of [-1, 1]) frames.mount('nb-sign-' + text % texts.length + 'flat', x + s * (w / 2 + .05), y + h / 2 + .13, wall)
    // The clinic's iron also carries two older boards close behind it, peeping over and under (U26).
    if (text === 8) for (const [dx, dy, bw, bh, t] of [[.02, .5, 1.75, .36, 4], [-.08, -.48, 1.7, .34, 2]]) {
      part(new T.BoxGeometry(bw, bh, .05), rim, x + dx, y + dy, z + .2)
      part(new T.PlaneGeometry(bw - .03, bh - .03), face(t, false), x + dx, y + dy, z + .17, Math.PI)
    }
  }
  for (const [x, y, d, h, text] of talls) {
    const wall = wallAt(x, y)
    if (wall === null) continue
    const z = wall - .3 - d / 2
    part(new T.BoxGeometry(.08, h, d), rim, x, y, z)
    for (const s of [-1, 1]) {
      part(new T.PlaneGeometry(d - .03, h - .03), face(text, true), x + s * .045, y, z, s * Math.PI / 2)
      frames.add(d, h, x + s * .045, y, z, s * Math.PI / 2, 'nb-sign-' + text % texts.length + 'tall')
    }
    for (const up of [-h / 2 + .08, h / 2 + .13]) frames.mount('nb-sign-' + text % texts.length + 'tall', x, y + up, wall)
    part(new T.BoxGeometry(.035, .035, .34), rim, x, y - h / 2 + .08, wall - .15)
    hang(part, rim, x, y, z, d, h, false, wall)
    fix(part, 'sign-' + text % texts.length + 'tall', x, y, z, d, h, false, wall)
  }
  g.add(frames.done())
  return g
}
