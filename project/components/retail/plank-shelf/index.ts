import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { glossy } from '../../../materials/shop-reflection'
import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export type Stock = 'tins' | 'flat' | 'boxes' | 'paper' | 'noodles'
type Print = [name: string, caption: string, ground: string, ink: string]

const prints: Record<Stock, Print[]> = {
  tins: [['\u{7149}\u{5976}', 'MILK', '#22508c', '#f2e2b4'], ['\u{83e0}\u{863f}', 'PINEAPPLE', '#d9a32b', '#7d2318'], ['\u{5348}\u{9910}\u{8089}', 'PORK', '#a82c22', '#f4ddb0'], ['\u{7c9f}\u{7c73}', 'CORN', '#e0b53c', '#2c5a35'], ['\u{8354}\u{679d}', 'LYCHEE', '#e6dcc8', '#a8383a']],
  flat: [['\u{8c46}\u{8c49}\u{9bea}\u{9b5a}', 'DACE', '#c8362a', '#f6dca0'], ['\u{6c99}\u{7538}\u{9b5a}', 'SARDINES', '#d7b441', '#8f2219'], ['\u{6b16}\u{83dc}', 'OLIVE', '#2d6443', '#ecd9a6']],
  boxes: [['\u{706b}\u{67f4}', 'MATCHES', '#c2402c', '#f3dca4'], ['\u{9eb5}\u{7c89}', 'FLOUR', '#e4d6b4', '#27528a'], ['\u{8336}\u{5305}', 'TEA', '#2e5c3d', '#e8c763'], ['\u{91dd}\u{7dda}', 'THREAD', '#31527f', '#eadfc2']],
  // Dried noodle cakes wrapped for sale.
  noodles: [['蝦子麵', 'SHRIMP ROE NOODLES', '#e9d9b0', '#9a2318'], ['雞蛋麵', 'EGG NOODLES', '#e2b84a', '#5a1c10'], ['上海麵', 'WHEAT NOODLES', '#e6e0cc', '#24507d']],
  paper: [['\u{885b}\u{751f}\u{7d19}', 'TISSUE', '#d995a8', '#7b2a50'], ['\u{885b}\u{751f}\u{7d19}', 'TISSUE', '#8fb9d3', '#24507d'], ['\u{5ec1}\u{7d19}', 'SOFT', '#a99bcb', '#4c357c']],
}
const cache = new Map<string, T.Material>()

// Wear runs from 0, shelf dust, to 2, rusted and scraped.
function printed(print: Print, repeat: number, wear = 0) {
  const key = print[1] + repeat + wear
  if (!cache.has(key)) {
    const [name, caption, ground, ink] = print, r = random(name.charCodeAt(0) + wear * 911)
    const map = canvasMap(256, 128, c => {
      c.fillStyle = ground
      c.fillRect(0, 0, 256, 128)
      c.fillStyle = ink
      c.fillRect(0, 8, 256, 5)
      c.fillRect(0, 114, 256, 5)
      c.textAlign = 'center'
      c.font = `bold ${name.length > 3 ? 46 : 58}px "Microsoft JhengHei","PingFang TC",sans-serif`
      c.fillText(name, 128, 76, 230)
      c.font = 'bold 20px Arial,sans-serif'
      c.fillText(caption, 128, 104)
      for (let i = 0; i < 260; i++) {
        c.fillStyle = i % 3 ? '#2d1c1026' : '#fff3d426'
        c.fillRect(r() * 256, r() * 128, 1 + r() * 9, 1 + r() * 2)
      }
      for (let i = 0; i < wear * 26; i++) {
        const x = r() * 256, y = r() < .6 ? (r() < .5 ? r() * 16 : 128 - r() * 16) : r() * 128, size = 2 + r() * r() * 17
        c.fillStyle = 'rgba(' + (r() < .7 ? '112,56,22,' : '196,186,166,') + (.25 + r() * .55) + ')'
        c.beginPath()
        c.ellipse(x, y, size, size * (.25 + r() * .6), r() * 3, 0, 6.3)
        c.fill()
      }
      c.fillStyle = 'rgba(46,34,20,' + wear * .11 + ')'
      c.fillRect(0, 0, 256, 128)
    })
    map.repeat.x = repeat
    cache.set(key, new T.MeshLambertMaterial({ map }))
  }
  return cache.get(key)!
}

// Fill a run of shelf from x = a to b. Goods face +Z and stand on y(x).
export function stockRun(g: T.Group, kind: Stock, a: number, b: number, y: (x: number) => number, z: number, stack: number, seed: number) {
  const r = random(seed * 211 + 17), metal = glossy({ color: '#b3ad98' }, .35)
  const choice = prints[kind]
  // Turning and wear draw on their own sequence, so the stock keeps its places.
  const scuff = random(seed * 977 + 3), rims = [metal, glossy({ color: '#8d7a60' }, .2), glossy({ color: '#7a4a2a' }, .12)]
  const handling = random(seed * 379 + 29)
  let x = a, print = Math.floor(r() * choice.length), left = 2 + Math.floor(r() * 4)
  while (x < b) {
    const radius = kind === 'tins' ? .037 : .042
    const wide = kind === 'paper' ? .235 : kind === 'noodles' ? .15 + r() * .03 : kind === 'boxes' ? .075 + r() * .05 : radius * 2 + .004
    if (x + wide > b) break
    if (!left--) { print = (print + 1) % choice.length; left = 2 + Math.floor(r() * 5) }
    const at = x + wide / 2, repeat = kind === 'tins' || kind === 'flat' ? 2 : 1
    // Seat the stack on the same two contact points as its base.
    const half = wide / 2 - .002
    const leftEdge = y(at - half), rightEdge = y(at + half)
    const pile = new T.Group()
    const clearance = kind === 'paper' ? .012 : .043
    const setback = clearance * (handling() * 1.65 - .95)
    pile.position.set(at, (leftEdge + rightEdge) / 2, z + setback)
    pile.rotation.z = Math.atan2(rightEdge - leftEdge, 2 * half)
    g.add(pile)
    let h = 0
    const levels = handling() < .32 ? 1 : Math.max(1, stack - (r() < .26 ? 1 : 0))
    for (let level = 0; level < levels && r() > .03; level++) {
      const nudge = (r() - .5) * .003
      const offset = (handling() - .5) * (kind === 'paper' ? .009 : .017)
      const turn = (r() - .5) * (kind === 'paper' ? .075 : .26)
      const wear = Math.floor(scuff() ** 1.6 * 3), look = printed(choice[print], repeat, wear)
      if (kind === 'tins' || kind === 'flat') {
        const tall = kind === 'tins' ? .096 : .036
        const body = rod(pile, [nudge, h, offset], [nudge, h + tall, offset], radius, look, 16)
        body.rotateY(scuff() * Math.PI * 2)
        for (const end of [.002, tall - .002]) rod(pile, [nudge, h + end - .002, offset], [nudge, h + end + .0025, offset], radius + .0014, rims[wear], 16)
        h += tall + .001
      } else if (kind === 'boxes' || kind === 'noodles') {
        const tall = kind === 'noodles' ? .055 + r() * .015 : .035 + r() * .03
        box(pile, [nudge, h + tall / 2, offset], [wide - .014, tall, .1], look).rotation.y = turn
        h += tall
      } else {
        // Rolls show as soft lumps under a tight printed wrapper.
        const pack = new T.Mesh(new RoundedBoxGeometry(.228, .104, .15, 3, .03), look)
        pack.position.set(nudge, h + .052, offset)
        pack.rotation.y = turn
        pile.add(pack)
        h += .104
      }
    }
    x += wide + (handling() < .13 ? .034 + r() * .063 : .005 + .008 * handling())
  }
}

const THICK = .026

// Map a box onto the baked board strip: 2.56 m x 0.32 m, grain along the length.
// Rows 0-168 hold the top, measured from the wall at 800 px per metre. Rows 184-205 hold the front edge.
function boardUV(plank: T.BoxGeometry) {
  const { position: at, normal, uv } = plank.attributes
  const along = plank.parameters.width / 2, back = plank.parameters.depth / 2
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) + along, z = at.getZ(i) + back, flat = Math.abs(normal.getY(i)) > .5
    const row = flat ? z * 800 : 184 + (THICK / 2 - at.getY(i)) * 800
    uv.setXY(i, Math.abs(normal.getX(i)) > .5 ? z * 800 / 2048 : x / 2.56, 1 - row / 256)
  }
}

// Long boards on iron brackets, sagging between them. Origin at the left end on the wall, front faces +Z.
export function plankShelf(length: number, tiers: { y: number, kind: Stock, stack: number }[], depth = .2, seed = 1) {
  const g = new T.Group(), iron = aged('#4a4136')
  const bays = Math.max(1, Math.round(length / 1.1)), bay = length / bays
  for (const [row, { y, kind, stack }] of tiers.entries()) {
    const build = random(seed * 7919 + row * 104729)
    const lean = (build() - .5) * .032
    const mounts = Array.from({length: bays + 1}, (_, i) => ({
      x: i === 0 ? .03 : i === bays ? length - .03 : i * bay + (build() - .5) * .12,
      top: y + lean * (i * bay - length / 2) + (build() - .5) * .012,
      dip: .004 + build() ** 2 * .018,
      skew: (build() - .5) * .022,
    }))
    const steps = bays * 8
    // Interpolate between the actual board vertices, including each support.
    const profile = [{x: 0, top: mounts[0].top}]
    for (let i = 0; i < bays; i++) {
      const a = mounts[i], b = mounts[i + 1]
      for (let j = 0; j < 8; j++) {
        const t = j / 8
        profile.push({x: a.x + (b.x - a.x) * t, top: a.top + (b.top - a.top) * t - 4 * a.dip * t * (1-t)})
      }
    }
    profile.push(mounts[bays], {x: length, top: mounts[bays].top})
    const sag = (x: number) => {
      const i = profile.findIndex(p => p.x >= x)
      if (i <= 0) return profile[i === 0 ? 0 : profile.length - 1].top
      const a = profile[i-1], b = profile[i]
      return a.top + (b.top - a.top) * (x - a.x) / (b.x - a.x)
    }
    const plank = new T.BoxGeometry(length, THICK, depth, steps + 2, 1, 1), at = plank.attributes.position
    boardUV(plank)
    for (let i = 0; i < at.count; i++) {
      const {x} = profile[Math.round((at.getX(i) / length + .5) * (steps + 2))]
      at.setX(i, x - length / 2)
      at.setY(i, at.getY(i) + sag(x) - THICK / 2)
    }
    plank.computeVertexNormals()
    const board = new T.Mesh(plank, pbrFinish(maps, 'prop-plank-shelf-v' + (1 + (seed + row) % 3), { color: '#ffffff', envMapIntensity: .15 }))
    board.position.set(length / 2, 0, depth / 2)
    g.add(board)
    for (const {x, top, skew} of mounts) {
      const h = top - .032
      rod(g, [x, h, .006], [x, h, depth - .03], .006, iron, 6)
      rod(g, [x + skew, h - .12, .006], [x, h, depth - .05], .005, iron, 6)
      // Uneven fixing heads on the front of each bracket.
      rod(g, [x, h, depth - .032], [x + skew * .25, h, depth - .024], .007, iron, 8)
    }
    stockRun(g, kind, .03, length - .03, sag, depth * .56, stack, seed * 7 + row)
  }
  return g
}
