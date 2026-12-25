// Bills pasted up the stair round the 7/F clinic, where its patients climb: practitioners, tradesmen, a room to let
// and a residents' notice, layered over the scraps of older ones. No photo shows this stair; the firms are invented
// and the placing inferred.
import * as T from 'three'
import { about } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { handbill, weathered, type Handbill } from '../../../../components/signs/handbill'
import { dogEar, loosen, pastedPaper, pasteSmear } from '../../../../components/signs/pasted-paper'
import { floorY, inner, stair } from './plan'
import toLet from '../../../../components/signs/stair-bills/to-let.webp'
import notice from '../../../../components/signs/stair-bills/stair-notice.webp'
import dentist from '../../../../components/signs/clinic-bills/dentist.webp'
import western from '../../../../components/signs/clinic-bills/western-doctor.webp'
import herbalist from '../../../../components/signs/clinic-bills/herbalist.webp'
import skin from '../../../../components/signs/clinic-bills/skin-clinic.webp'
import overdue from '../../../../components/signs/clinic-bills/overdue.webp'

const trades: Handbill[] = [
  { firm: '明記渠務', head: '通渠', services: ['廁所廚房　即叫即到', '收費公道'], number: '382 4617', picture: 'drain', layout: 0, paper: '#c9b878', ink: '#2a2620' },
  { firm: '利安運輸', head: '搬屋', services: ['大小搬運', '唐樓上落'], number: '716 0385', picture: 'porter', layout: 1, paper: '#d6d0bc', ink: '#8e2418' },
  { firm: '強記工程', head: '水喉', services: ['駁喉換掣　水泵', '日夜服務'], number: '383 9052', picture: 'tap', layout: 2, paper: '#c7a593', ink: '#26344e' },
]
type Print = 'to-let' | 'notice' | 'dentist' | 'western' | 'herbalist' | 'skin' | 'overdue' | 0 | 1 | 2
const files = { 'to-let': toLet, notice, dentist, western, herbalist, skin, overdue }
const sizes = (print: Print): [number, number] =>
  print === 'notice' ? [.3, .22] : print === 'to-let' ? [.17, .255] : typeof print === 'number' ? [.18, .253] : [.22, .33]

const loaded = new Map<string, T.Texture>()
function printed(url: string, shade: string) {
  let map = loaded.get(url)
  if (!map) {
    map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    loaded.set(url, map)
  }
  return new T.MeshStandardMaterial({ map, color: shade, alphaTest: .4, roughness: .9, side: T.DoubleSide })
}

function sheet(print: Print, seed: number) {
  const [w, h] = sizes(print)
  if (typeof print === 'number') return pastedPaper(w, h, seed, trades[print].paper, c => {
    handbill(c, trades[print])
    weathered(c, seed)
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), printed(files[print], ['#c4bba4', '#a99d82', '#b7ad97'][seed % 3]))
  loosen(mesh, seed, .02)
  pasteSmear(mesh, w, h, seed)
  if (seed % 3 === 0) dogEar(mesh, w, h, seed, .012)
  return mesh
}

// What is left of a bill that was scraped off: a ragged patch of paper, a few strokes of its print still on it.
const remains: T.MeshStandardMaterial[] = []
function scrap(seed: number) {
  const k = seed % 5
  remains[k] ??= new T.MeshStandardMaterial({ color: '#b9b2a0', roughness: .95, alphaTest: .5, map: canvasMap(128, 160, c => {
    let n = 311 + k * 97
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647
    c.fillStyle = ['#b8ae92', '#a8705a', '#c2b27e', '#9c988a', '#b7a58c'][k]
    c.beginPath()
    // A torn rectangle: each side wanders, with fine fibres along the tear.
    const corners = [[14, 18], [112, 10], [118, 140], [18, 150]].map(([x, y]) => [x + (r() - .5) * 26, y + (r() - .5) * 34])
    for (let side = 0, drift = 0; side < 4; side++) for (let i = 0; i < 18; i++) {
      const [ax, ay] = corners[side], [bx, by] = corners[(side + 1) % 4], t = i / 18
      drift = drift * .75 + (r() - .5) * 9
      c.lineTo(ax + (bx - ax) * t + drift + (r() - .5) * 2.5, ay + (by - ay) * t + drift + (r() - .5) * 2.5)
    }
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = 'rgba(70,26,18,.55)'
    for (let i = 0; i < 22; i++) c.fillRect(30 + (i % 4) * 20 + r() * 6, 24 + Math.floor(i / 4) * 20 + r() * 5, 3 + r() * 13, 2 + r() * 4)
    // Skinned fibres where the top layer came away, and soft stains.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .5 ? 'rgba(228,220,198,.45)' : 'rgba(62,44,20,.18)'
      c.fillRect(r() * 128, r() * 160, 1 + r() * 2, 2 + r() * 9)
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * 128, y = r() * 160, far = 12 + r() * 30, stain = c.createRadialGradient(x, y, 0, x, y, far)
      stain.addColorStop(0, 'rgba(96,70,34,.35)'); stain.addColorStop(1, 'rgba(96,70,34,0)')
      c.fillStyle = stain; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
  }) })
  return new T.Mesh(new T.PlaneGeometry(.13 + (seed % 3) * .03, .16 + (seed % 4) * .025), remains[k])
}

type Wall = 'north' | 'south' | 'west'

export function stairBills(g: T.Group) {
  const low = floorY(7), h = floorY(8) - low, rise = h / 16, below = floorY(6)
  // The height of the step under a point along each flight.
  const climbing = (x: number) => low + Math.max(0, Math.min(8, Math.ceil((stair.entry - x) / stair.tread))) * rise
  const arriving = (x: number) => below + h / 2 + Math.max(0, Math.min(8, Math.ceil((x - stair.turn) / stair.tread))) * rise
  const turned = low + h / 2
  let count = 0
  about(g, 'home-clinic-bill', () => {
    // Each group: the wall, the place along it, eye height there, and its sheets as [along, up, which, tilt].
    const group = (wall: Wall, along: number, eye: number, sheets: [number, number, Print, number][]) => {
      const spot = new T.Group()
      spot.position.set(wall === 'west' ? stair.west : along, eye, wall === 'north' ? inner.north : wall === 'south' ? stair.south : along)
      spot.rotation.y = wall === 'north' ? 0 : wall === 'south' ? Math.PI : Math.PI / 2
      sheets.forEach(([x, y, print, tilt], i) => {
        const seed = ++count * 7 + 3
        // Scraps lie lowest, and each later sheet stands clear of the one before it.
        const [w, high] = sizes(print)
        for (const [k, side] of [-1, 1].entries()) {
          // Half of each shows past the edge of the sheet that covered it.
          const old = scrap(seed + k * 3)
          old.position.set(x + side * w * .52, y + side * ((seed % 3) - 1.3) * high * .28, .0024 + i * .0006 + k * .0003)
          old.rotation.z = ((seed + k * 2) % 7 - 3) * .3
          spot.add(old)
        }
        const bill = sheet(print, seed)
        bill.position.set(x, y, .008 + i * .004)
        bill.rotation.z = tilt
        spot.add(bill)
      })
      spot.traverse(o => { o.userData.excludeFromBake = true })
      g.add(spot)
    }
    // Facing whoever steps off the stair.
    group('north', -2.2, low + 1.45, [[-.2, .02, 'notice', -.015], [.09, -.06, 0, .05], [.3, .08, 'western', -.04]])
    // Up beside the flight that leaves this floor.
    group('north', -3.3, climbing(-3.3) + 1.3, [[-.12, .02, 'to-let', .03], [.1, -.05, 'dentist', -.05]])
    group('north', -4.15, climbing(-4.15) + 1.36, [[0, 0, 2, -.07], [.17, .09, 'herbalist', .02]])
    // The half landing above, straight ahead on the way up.
    group('west', -3.75, turned + 1.42, [[-.14, 0, 'skin', .04], [.08, -.08, 1, -.03], [.2, .12, 'overdue', .06]])
    // Beside the flight climbed to reach the clinic.
    group('south', -3.25, arriving(-3.25) + 1.34, [[-.11, 0, 'overdue', -.04], [.14, .05, 0, .06]])
    group('south', -4.3, arriving(-4.3) + 1.4, [[0, 0, 'dentist', .025], [.21, -.09, 'to-let', -.06]])
  })
}
