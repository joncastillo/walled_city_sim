// The floor covering of a small flat: a printed lino or small tiles, each painted as one picture so that the wear sits
// where feet and spills put it. Metres in the room's own plan. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { blob, grain, hex, level, ppm, ragged, relief, skin, type Area, type Draw, type Point } from './flat-shell'
import { floorDetail, wallsOf } from './floor-wear'

// The side of one square tile, in metres.
export const quarry = .229

// A room's own marks, painted over the shared wear. Each draws on one of the floor's pictures at s pixels to the metre.
type Layer = (c: Draw, s: number) => void

export type Floor = {
  kind: 'lino' | 'tiles', seed: number, colours: [string, string],
  // The line walked, and patches of wet or spilt stuff as [x, z, radius, colour].
  path: Point[], spills?: [number, number, number, string][],
  // How many places the covering has broken away; six if not said.
  broken?: number,
  // The width of the joints between tiles in pixels of the picture; three if not said.
  joint?: number,
  over?: { colour?: Layer, gloss?: Layer, bump?: Layer },
}
export function floorCovering(g: T.Object3D, area: Area, floor: Floor) {
  const [wide, deep] = area.size, w = Math.round(wide * ppm * .9), h = Math.round(deep * ppm * .9), s = w / wide
  const r = random(floor.seed), size = floor.kind === 'lino' ? .3 : quarry, joint = floor.joint ?? 3
  const broken = Array.from({ length: floor.broken ?? 6 }, () => [r() * w, r() * h, (.06 + r() * .11) * s] as const)
  const holes = broken.map(([x, y, rx]) => ragged(r, x, y, rx, rx * .7))
  const map = canvasMap(w, h, c => {
    const t = size * s
    for (let j = 0; j * t < h; j++) for (let i = 0; i * t < w; i++) {
      c.fillStyle = floor.colours[(i + j) % 2]
      c.fillRect(i * t, j * t, t + 1, t + 1)
      blob(c, i * t + r() * t, j * t + r() * t, t * .8, t * .8, r() < .5 ? '#000000' : '#ffffff', .1)
      if (floor.kind === 'lino') {
        // A printed border and sprig in each square.
        c.strokeStyle = '#5a2e1e55'
        c.lineWidth = 2
        c.strokeRect(i * t + 6, j * t + 6, t - 12, t - 12)
        c.fillStyle = (i + j) % 2 ? '#d8c59a60' : '#6e382660'
        for (let k = 0; k < 4; k++) {
          c.beginPath()
          c.ellipse(i * t + t / 2 + Math.cos(k * 1.57) * t * .13, j * t + t / 2 + Math.sin(k * 1.57) * t * .13, t * .09, t * .045, k * 1.57, 0, 7)
          c.fill()
        }
      } else for (let k = 0; k < 46; k++) {
        c.fillStyle = hex(r() < .5 ? '#e9e4d2' : '#2c241a', .3)
        c.fillRect(i * t + r() * t, j * t + r() * t, 1 + r() * 4, 1 + r() * 2)
      }
    }
    if (floor.kind === 'tiles') for (const [step, long, across] of [[t, h, false], [t, w, true]] as const) {
      c.fillStyle = '#1c150ecc'
      for (let v = 0; v < (across ? h : w); v += step) c.fillRect(across ? 0 : v - joint / 2, across ? v - joint / 2 : 0, across ? long : joint, across ? joint : long)
    }
    // Where feet go the print is worn off to the pale backing, and dirt collects either side.
    for (let p = 1; p < floor.path.length; p++) {
      const [a, b] = [floor.path[p - 1], floor.path[p]]
      for (let k = 0; k <= 16; k++) {
        const x = (a[0] + (b[0] - a[0]) * k / 16) * s, y = (a[1] + (b[1] - a[1]) * k / 16) * s
        blob(c, x + (r() - .5) * 40, y + (r() - .5) * 40, .24 * s, .24 * s, '#b9ac90', .09)
        for (let n = 0; n < 5; n++) {
          c.strokeStyle = hex(r() < .5 ? '#1c130b' : '#e2d6b8', .2)
          c.lineWidth = .8
          const at = x + (r() - .5) * .5 * s, up = y + (r() - .5) * .5 * s
          c.beginPath(); c.moveTo(at, up); c.lineTo(at + (r() - .5) * 34, up + (r() - .5) * 34); c.stroke()
        }
      }
    }
    for (const [i, hole] of holes.entries()) {
      const [x, y, rx] = broken[i]
      c.fillStyle = '#857d6c'
      c.fill(hole)
      c.save()
      c.clip(hole)
      for (let n = 0; n < 60; n++) blob(c, x + (r() - .5) * rx * 2, y + (r() - .5) * rx * 1.4, 2 + r() * 9, 2 + r() * 9, r() < .5 ? '#1e1a14' : '#b8b0a0', .5)
      // The broken edge: shade under the near lip, pale torn stock along the far one.
      for (const [off, colour, width] of [[3, '#0f0a06a0', 5], [-1.5, '#b7a88c80', 1.6]] as const) {
        c.save()
        c.translate(0, off)
        c.strokeStyle = colour
        c.lineWidth = width
        c.stroke(hole)
        c.restore()
      }
      c.restore()
    }
    for (let i = 0; i < wide * deep * 500; i++) {
      c.fillStyle = hex(r() < .7 ? '#140e08' : '#cbbf9f', .15 + r() * .4)
      c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2)
    }
    for (let i = 0; i < wide * deep * 3; i++) blob(c, r() * w, r() * h, 20 + r() * 80, 20 + r() * 60, '#1d130a', .08 + r() * .14)
    // Grime banked along every wall, where no broom reaches.
    for (const [x0, y0, x1, y1] of wallsOf(area)) {
      const long = Math.hypot(x1 - x0, y1 - y0)
      for (let v = 0; v < long; v += .09) blob(c, (x0 + (x1 - x0) * v / long) * s, (y0 + (y1 - y0) * v / long) * s, (.07 + r() * .07) * s, (.07 + r() * .07) * s, '#130d07', .34)
    }
    c.globalCompositeOperation = 'multiply'
    c.fillStyle = '#b9ab90'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < wide * deep * 9; i++) blob(c, r() * w, r() * h, 30 + r() * 110, 30 + r() * 90, '#7a684a', .2 + r() * .22)
    c.globalCompositeOperation = 'source-over'
    for (const [x, z, radius, colour] of floor.spills ?? []) for (let n = 0; n < 14; n++)
      blob(c, (x + (r() - .5) * radius) * s, (z + (r() - .5) * radius) * s, radius * s * (.25 + r() * .5), radius * s * (.2 + r() * .4), colour, .22)
    floor.over?.colour?.(c, s)
    grain(c, w, h, .12)
  })
  const bump = relief(w, h, c => {
    if (floor.kind === 'tiles') {
      // No two tiles were bedded at quite the same height.
      const lay = random(floor.seed + 9)
      for (let j = 0; j * size * s < h; j++) for (let i = 0; i * size * s < w; i++) {
        const v = 112 + Math.round(lay() * 34)
        c.fillStyle = `rgb(${v},${v},${v})`
        c.fillRect(i * size * s, j * size * s, size * s + 1, size * s + 1)
      }
      c.fillStyle = '#404040'
      for (let v = 0; v < w; v += size * s) c.fillRect(v - joint / 2, 0, joint, h)
      for (let v = 0; v < h; v += size * s) c.fillRect(0, v - joint / 2, w, joint)
    }
    for (const hole of holes) { c.fillStyle = '#4a4a4a'; c.fill(hole) }
    const again = random(floor.seed + 3)
    for (let i = 0; i < wide * deep * 40; i++) blob(c, again() * w, again() * h, 5 + again() * 20, 5 + again() * 20, again() < .5 ? '#000000' : '#ffffff', .2)
    floor.over?.bump?.(c, s)
    grain(c, w, h, .2)
  })
  const finish = skin(map, bump, 1)
  finish.roughnessMap = gloss(floor, area, w, h, s, holes)
  level(g, area, .003, true, finish)
  floorDetail(g, area, floor)
}

// How each part of the floor shines: polished where nothing treads hard, dull where feet go, wet where spilt.
function gloss(floor: Floor, area: Area, w: number, h: number, s: number, holes: Path2D[]) {
  const r = random(floor.seed + 21), base = floor.kind === 'lino' ? '#7a7a7a' : '#8c8c8c'
  return relief(w, h, c => {
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w * h / 5000; i++) blob(c, r() * w, r() * h, 15 + r() * 90, 15 + r() * 70, r() < .5 ? '#3c3c3c' : '#d0d0d0', .22)
    for (let p = 1; p < floor.path.length; p++) {
      const [a, b] = [floor.path[p - 1], floor.path[p]]
      for (let k = 0; k <= 12; k++) blob(c, (a[0] + (b[0] - a[0]) * k / 12) * s, (a[1] + (b[1] - a[1]) * k / 12) * s, .25 * s, .25 * s, '#cccccc', .2)
    }
    for (const [x0, y0, x1, y1] of wallsOf(area)) for (let v = 0; v <= 1; v += .05)
      blob(c, (x0 + (x1 - x0) * v) * s, (y0 + (y1 - y0) * v) * s, .1 * s, .1 * s, '#f0f0f0', .4)
    for (const hole of holes) { c.fillStyle = '#e8e8e8'; c.fill(hole) }
    for (const [x, z, radius] of floor.spills ?? []) for (let n = 0; n < 9; n++)
      blob(c, (x + (r() - .5) * radius * .8) * s, (z + (r() - .5) * radius * .8) * s, radius * s * .45, radius * s * .35, '#202020', .4)
    floor.over?.gloss?.(c, s)
  })
}
