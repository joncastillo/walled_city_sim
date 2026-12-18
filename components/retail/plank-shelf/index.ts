import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { glossy } from '../../../materials/shop-reflection'
import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export type Stock = 'tins' | 'flat' | 'boxes' | 'paper'
type Print = [name: string, caption: string, ground: string, ink: string]

const prints: Record<Stock, Print[]> = {
  tins: [['\u{7149}\u{5976}', 'MILK', '#22508c', '#f2e2b4'], ['\u{83e0}\u{863f}', 'PINEAPPLE', '#d9a32b', '#7d2318'], ['\u{5348}\u{9910}\u{8089}', 'PORK', '#a82c22', '#f4ddb0'], ['\u{7c9f}\u{7c73}', 'CORN', '#e0b53c', '#2c5a35'], ['\u{8354}\u{679d}', 'LYCHEE', '#e6dcc8', '#a8383a']],
  flat: [['\u{8c46}\u{8c49}\u{9bea}\u{9b5a}', 'DACE', '#c8362a', '#f6dca0'], ['\u{6c99}\u{7538}\u{9b5a}', 'SARDINES', '#d7b441', '#8f2219'], ['\u{6b16}\u{83dc}', 'OLIVE', '#2d6443', '#ecd9a6']],
  boxes: [['\u{706b}\u{67f4}', 'MATCHES', '#c2402c', '#f3dca4'], ['\u{9eb5}\u{7c89}', 'FLOUR', '#e4d6b4', '#27528a'], ['\u{8336}\u{5305}', 'TEA', '#2e5c3d', '#e8c763'], ['\u{91dd}\u{7dda}', 'THREAD', '#31527f', '#eadfc2']],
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
  let x = a, print = Math.floor(r() * choice.length), left = 2 + Math.floor(r() * 4)
  while (x < b) {
    const radius = kind === 'tins' ? .037 : .042
    const wide = kind === 'paper' ? .235 : kind === 'boxes' ? .075 + r() * .05 : radius * 2 + .004
    if (x + wide > b) break
    if (!left--) { print = (print + 1) % choice.length; left = 2 + Math.floor(r() * 5) }
    const at = x + wide / 2, repeat = kind === 'tins' || kind === 'flat' ? 2 : 1
    let h = y(at)
    const levels = Math.max(1, stack - (r() < .22 ? 1 : 0))
    for (let level = 0; level < levels && r() > .03; level++) {
      const nudge = (r() - .5) * .012, turn = (r() - .5) * .16
      const wear = Math.floor(scuff() ** 1.6 * 3), look = printed(choice[print], repeat, wear)
      if (kind === 'tins' || kind === 'flat') {
        const tall = kind === 'tins' ? .096 : .036
        const body = rod(g, [at + nudge, h, z + nudge], [at + nudge, h + tall, z + nudge], radius, look, 16)
        body.rotateY(scuff() * Math.PI * 2)
        for (const end of [.002, tall - .002]) rod(g, [at + nudge, h + end - .002, z + nudge], [at + nudge, h + end + .0025, z + nudge], radius + .0014, rims[wear], 16)
        h += tall + .001
      } else if (kind === 'boxes') {
        const tall = .035 + r() * .03
        box(g, [at + nudge, h + tall / 2, z], [wide - .006, tall, .1], look).rotation.y = turn
        h += tall
      } else {
        // Rolls show as soft lumps under a tight printed wrapper.
        const pack = new T.Mesh(new RoundedBoxGeometry(.228, .104, .15, 3, .03), look)
        pack.position.set(at + nudge, h + .052, z + nudge)
        pack.rotation.y = turn
        g.add(pack)
        h += .102
      }
    }
    x += wide + (r() < .07 ? .03 + r() * .05 : .002)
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
    const sag = (x: number) => y - .02 * Math.sin(Math.PI * (x % bay) / bay) ** 2 - .006 * Math.sin(x * 1.7 + row * 2)
    const steps = bays * 8
    const plank = new T.BoxGeometry(length, THICK, depth, steps, 1, 1), at = plank.attributes.position
    boardUV(plank)
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + sag(at.getX(i) + length / 2) - THICK / 2)
    plank.computeVertexNormals()
    const board = new T.Mesh(plank, pbrFinish(maps, 'prop-plank-shelf-v' + (1 + (seed + row) % 3), { color: '#ffffff', envMapIntensity: .15 }))
    board.position.set(length / 2, 0, depth / 2)
    g.add(board)
    for (let i = 0; i <= bays; i++) {
      const x = Math.min(length - .03, Math.max(.03, i * bay)), h = sag(x) - .03
      rod(g, [x, h, .006], [x, h, depth - .03], .006, iron, 6)
      rod(g, [x, h - .12, .006], [x, h, depth - .05], .005, iron, 6)
    }
    stockRun(g, kind, .03, length - .03, sag, depth * .56, stack, seed * 7 + row)
  }
  return g
}
