import * as T from 'three'
import { box, rod } from '../../../engine/objects'

// A square mahjong table with a green cloth, its walls of tiles built and a few turned up, and four round stools.
export function mahjongTable(stools: [number, number][] = [[0, -.62], [0, .62], [-.62, 0], [.62, 0]]) {
  const g = new T.Group(), wood = '#5c3520', felt = '#2f5c42', ivory = '#d9d1b4', back = '#2e6a4c', steel = '#8a8880'
  const top = .72
  box(g, [0, top - .03, 0], [.8, .05, .8], wood)
  box(g, [0, top - .002, 0], [.72, .008, .72], felt)
  for (const s of [-1, 1]) {
    box(g, [s * .385, top + .008, 0], [.028, .022, .8], wood)
    box(g, [0, top + .008, s * .385], [.744, .022, .028], wood)
  }
  for (const x of [-.34, .34]) for (const z of [-.34, .34]) rod(g, [x * .92, 0, z * .92], [x, top - .05, z], .018, steel, 8)
  const tile = (x: number, z: number, y: number, along: boolean, up = false) => {
    const w = along ? .026 : .036, d = along ? .036 : .026
    box(g, [x, top + y, z], [w, .012, d], ivory)
    box(g, [x, top + y + (up ? .0065 : .009), z], [w * (up ? .6 : 1), up ? .001 : .006, d * (up ? .6 : 1)], up ? '#a8342a' : back)
  }
  // Four walls two high, each turned a little out of square.
  for (let side = 0; side < 4; side++) for (let i = 0; i < 13; i++) for (let level = 0; level < 2; level++) {
    if (level && (side * 7 + i) % 11 > 7) continue
    const t = (i - 6) * .028, a = side * Math.PI / 2 + .06
    tile(Math.cos(a) * .24 - Math.sin(a) * t, Math.sin(a) * .24 + Math.cos(a) * t, .009 + level * .019, side % 2 === 1)
  }
  for (let i = 0; i < 11; i++) tile(-.11 + (i % 4) * .068 + Math.sin(i * 7) * .012, -.08 + Math.floor(i / 4) * .072 + Math.cos(i * 5) * .012, .009, i % 3 === 0, true)
  for (const [x, z] of stools) {
    rod(g, [x, .4, z], [x, .435, z], .13, '#8a3a2a', 20)
    for (const dx of [-.07, .07]) for (const dz of [-.07, .07]) rod(g, [x + dx * 1.25, 0, z + dz * 1.25], [x + dx, .4, z + dz], .012, steel, 6)
  }
  return g
}
