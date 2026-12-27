// What is set before the gods: the censer with its sticks, candles, fruit, buns, wine, flowers and joss paper.
import * as T from 'three'
import { brass, ember, flame, flat, material, type Parts, red, texture, type XYZ } from './kit'

const porcelain = () => material('altar-porcelain', () => new T.MeshStandardMaterial({ color: '#e8e6da', roughness: .18, map: texture(256, 64, 3, (c, r, w, h) => {
  c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h)
  // A blue double line and a running scroll.
  c.strokeStyle = '#2c4a80'; c.lineWidth = 3
  for (const y of [10, 18]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
  for (let x = 8; x < w; x += 24) { c.beginPath(); c.arc(x, 34, 7, r(), 5); c.stroke() }
}) }))
const peel = () => material('altar-peel', () => new T.MeshStandardMaterial({ color: '#e8861c', roughness: .55, map: texture(64, 64, 9, (c, r, w, h) => {
  c.fillStyle = '#fff6e8'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(150,70,0,.3)'; c.fillRect(r() * w, r() * h, 1, 1) }
}) }))

export function plate(p: Parts, [x, y, z]: XYZ, r = .075) {
  p.turned(porcelain(), [[0, .006], [r * .5, .004], [r * .55, 0], [r * .62, .004], [r, .022], [r * .96, .026], [r * .6, .012], [0, .012]], [x, y, z])
}
export function oranges(p: Parts, [x, y, z]: XYZ) {
  plate(p, [x, y, z])
  const places: XYZ[] = [[-.031, .042, .018], [.031, .042, .018], [0, .042, -.034], [0, .093, 0]]
  for (const [dx, dy, dz] of places) {
    p.ball(peel(), [.064, .058, .064], [x + dx, y + dy, z + dz], 14)
    p.ball(flat('#4c5c22'), [.01, .005, .01], [x + dx, y + dy + .029, z + dz], 6)
  }
}
// Longevity peach buns: pointed, blushed at the tip, each on a green leaf.
export function peaches(p: Parts, [x, y, z]: XYZ) {
  plate(p, [x, y, z])
  const places: XYZ[] = [[-.03, .012, .02], [.032, .012, .016], [0, .012, -.032], [0, .055, 0]]
  for (const [dx, dy, dz] of places) {
    p.turned(flat('#eadfc8'), [[0, 0], [.022, .004], [.033, .02], [.028, .036], [.012, .048]], [x + dx, y + dy, z + dz], 16)
    p.turned(flat('#d4636a'), [[.0122, .048], [.006, .055], [0, .062]], [x + dx, y + dy, z + dz], 16)
    p.ball(flat('#47702f'), [.04, .004, .018], [x + dx + .02, y + dy + .008, z + dz + .024], 8)
  }
}
// Three cups of rice wine or tea.
export function cups(p: Parts, [x, y, z]: XYZ, gap = .06) {
  for (let i = -1; i <= 1; i++) {
    p.turned(porcelain(), [[0, .002], [.012, .002], [.012, 0], [.015, 0], [.022, .03], [.019, .03], [.012, .008], [0, .008]], [x + i * gap, y, z], 16)
    p.add(flat('#8a5a22', .1), new T.CircleGeometry(.018, 16).rotateX(-Math.PI / 2), [x + i * gap, y + .023, z])
  }
}
// A red candle in a brass pricket holder, run with its own wax and burning.
export function candle(p: Parts, [x, y, z]: XYZ, high: number) {
  p.turned(brass(), [[0, 0], [.045, 0], [.042, .012], [.014, .03], [.01, .06], [.02, .072], [.01, .084], [.009, .1], [.03, .112], [.032, .118], [0, .118]], [x, y, z])
  const top = y + .118 + high
  p.turned(red(), [[0, 0], [.02, 0], [.018, high * .5], [.0165, high * .93], [.019, high], [.012, high - .006], [0, high - .004]], [x, y + .118, z], 16)
  for (const [a, long] of [[.5, .07], [2.6, .04], [4.1, .1]]) {
    const dx = Math.cos(a) * .019, dz = Math.sin(a) * .019
    p.bar(red(), [x + dx, top, z + dz], [x + dx, top - long, z + dz], .003, .005, 6)
  }
  p.ball(red(), [.055, .008, .055], [x, y + .119, z])
  p.bar(flat('#171210'), [x, top - .006, z], [x + .002, top + .012, z], .0015)
  p.turned(flame(), [[0, 0], [.007, .007], [.008, .018], [.004, .033], [0, .046]], [x, top + .008, z], 8)
}
// A bronze censer on three feet with loop handles, deep in ash, bristling with burnt and burning sticks.
export function censer(p: Parts, [x, y, z]: XYZ, r: number, sticks: number, rand: () => number) {
  p.turned(brass(), [[0, r * .28], [r * .7, r * .3], [r * 1.02, r * .62], [r * .98, r * 1.05], [r * .86, r * 1.3], [r, r * 1.46], [r * .98, r * 1.52], [r * .82, r * 1.48], [r * .8, r * 1.3], [0, r * 1.3]], [x, y, z], 32)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 1.57
    p.bar(brass(), [x + Math.cos(a) * r * .68, y + r * .46, z + Math.sin(a) * r * .68], [x + Math.cos(a) * r * .8, y, z + Math.sin(a) * r * .8], r * .2, r * .12)
  }
  for (const s of [-1, 1]) p.add(brass(), new T.TorusGeometry(r * .32, r * .08, 8, 18, Math.PI * 1.3).rotateZ(s > 0 ? -.65 * Math.PI : .35 * Math.PI), [x + s * r * 1.02, y + r * 1.28, z])
  const ash = y + r * 1.34
  p.turned(flat('#b4ada0', 1), [[r * .82, 0], [r * .5, r * .12], [0, r * .18]], [x, ash - r * .02, z])
  for (let i = 0; i < sticks; i++) {
    const dx = (rand() - .5) * r, dz = (rand() - .5) * r * .8, long = .11 + rand() * .15
    const tip: XYZ = [x + dx * 2.3, ash + long, z + dz * 2]
    const mid: XYZ = [x + dx * 1.45, ash + long * .34, z + dz * 1.35]
    p.bar(flat('#a3262c'), [x + dx, ash, z + dz], mid, .0018, .0018, 4)
    p.bar(flat('#96784a'), mid, tip, .0022, .0022, 4)
    p.ball(rand() < .6 ? ember() : flat('#8e8a82'), [.006, .009, .006], tip, 6)
  }
}
export function flowers(p: Parts, [x, y, z]: XYZ, rand: () => number) {
  p.turned(porcelain(), [[0, 0], [.03, 0], [.052, .05], [.048, .09], [.02, .13], [.018, .16], [.028, .18], [.022, .18]], [x, y, z])
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, spread = .02 + rand() * .06, head: XYZ = [x + Math.cos(a) * spread, y + .24 + rand() * .11, z + Math.sin(a) * spread * .6]
    p.cord(flat('#476a2c'), [[x, y + .15, z], [(x + head[0]) / 2, y + .22, (z + head[2]) / 2], head], .0025)
    const petal = flat(i % 3 ? '#efe3b4' : '#e2a72a')
    for (let k = 0; k < 10; k++) {
      const b = k * .628
      p.ball(petal, [.022, .007, .009], [head[0] + Math.cos(b) * .011, head[1] + (k % 2) * .004, head[2] + Math.sin(b) * .011], 6)
    }
    if (i % 2) p.ball(flat('#3f6228'), [.045, .006, .02], [(x + head[0]) / 2 + .015, y + .21, (z + head[2]) / 2], 8)
  }
}
// A banded stack of yellow joss paper with its square of foil.
export function joss(p: Parts, [x, y, z]: XYZ, rand: () => number) {
  for (let i = 0; i < 7; i++) p.box(flat(i % 3 ? '#d3b25e' : '#c49c4c'), [.13, .007, .09], [x + (rand() - .5) * .008, y + .0035 + i * .007, z + (rand() - .5) * .008], .001)
  p.box(flat('#b9bcb4', .3, .6), [.05, .002, .045], [x, y + .0505, z], .0005)
  p.box(red(), [.016, .054, .094], [x + .036, y + .026, z], .002)
}
