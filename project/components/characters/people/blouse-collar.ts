import * as T from 'three'
import type { Panel } from './shirt-panel'

// One side of the folded collar from the opening to the centre back.
// Both edges bend over the shoulder before meeting at the nape.
function curve(values: number[][]) {
  return new T.CatmullRomCurve3(values.map(([x, y, z]) => new T.Vector3(x, y, z)))
}

const roll = curve([
  [4,1276,-25], [30,1315,0], [47,1347,25], [49,1361,64], [32,1367,98], [0,1369,107],
])
const edge = curve([
  [61,1237,-61], [89,1292,-22], [96,1329,26], [84,1340,74], [48,1330,112], [0,1323,126],
])

export function collar(panel: Panel, top: number[]) {
  for (const side of [-1, 1]) {
    let previous = top.slice(0, 41).reverse()
    if (side > 0) previous = top.slice(40)
    for (const [distance, tone] of [[-.5,.64], [0,1.23], [.08,1.14], [.3,1.05], [.58,1], [.87,.96],
      [.94,.7], [.965,1.1], [1,.98], [1.012,.69], [.94,.44]]) {
      const next = previous.map((_, j) => {
        const u = j / 40, start = roll.getPoint(u)
        const out = new T.Vector3(Math.sin(Math.PI * u), .3, -Math.cos(Math.PI * u))
        const p = start.lerp(edge.getPoint(u), Math.max(0, distance))
        p.addScaledVector(out, 9.6 * Math.sin(Math.PI * distance) + (distance < 0 ? 6 : 0))
        p.x *= side
        if (distance < 0) p.lerp(panel.at(previous[j]), .57)
        if (distance === .94 && tone < .5) p.addScaledVector(out.setX(out.x * side), -3.2)
        return panel.point(p, u * 218, distance * 54, tone)
      })
      panel.join(previous, next, side < 0)
      previous = next
    }
  }
}

// Recess the centres of the small pearl buttons. They share the placket's
// weights and breathing fold so the thread stays against the front.
export function fasten(panel: Panel, rows: number[][]) {
  for (const r of [7, 12, 16, 20, 24, 29]) {
    const centre = panel.at(rows[r][40]), down = centre.clone().sub(panel.at(rows[r - 1][40])).normalize()
    const normal = new T.Vector3(0, down.z, -down.y)
    let previous: number[] = []
    for (const [radius, height, tone] of [[4,-1,.3], [5,1,.55], [5,2.4,1], [4,3.2,1.3], [3,2.1,.78], [0,2,.45]]) {
      const ring = Array.from({ length: 13 }, (_, i) => {
        const a = i * Math.PI / 6
        const p = centre.clone().addScaledVector(down, radius * Math.cos(a)).addScaledVector(normal, height)
        p.x += radius * Math.sin(a)
        return panel.point(p, i, height, tone, 0, 0, true)
      })
      if (previous.length) panel.join(previous, ring)
      previous = ring
    }
  }
}

// The grey pullover in P36 has a ribbed neck. Start at the matching
// shoulder ring, then roll the edge in towards the throat.
export function crewBand(panel: Panel, top: number[]) {
  let last = top
  const profile = [
    [0, 3, .65], [2, 5, .84], [5, 6, 1], [10, 6, 1], [14, 5, 1.12],
    [15, 4, 1.04], [15, 2, .77], [13, 0, .61], [5, -2, .48],
  ]
  for (const [rise, ease, tone] of profile) {
    const line = top.map((i, j) => {
      const a = Math.PI * (2 * j / (top.length - 1) - 1)
      const rib = Math.cos(37 * a)
      const start = panel.at(i)
      const radius = ease + rib * .64
      start.x += radius * Math.sin(a)
      start.z -= radius * Math.cos(a)
      start.y += rise + .53 * Math.sin(5 * a)
      return panel.point(start, a * 72, rise, tone + .097 * rib)
    })
    panel.join(last, line)
    last = line
  }
}
