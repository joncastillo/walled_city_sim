// The finished faces of a small flat: painted walls, a floor covering and a limewashed slab, each painted as one
// picture so that the wear sits where it would: grime at the foot, smoke under the ceiling, grease behind a stove.
// Everything is in the room's own metres. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export type Point = [number, number]
export type Hole = { u: [number, number], h: [number, number] }
// A patch of wear at u along the wall and h up it, w wide and t tall.
export type Mark = { kind: 'grease' | 'damp' | 'seep' | 'rub' | 'hands' | 'soot', u: number, h: number, w: number, t: number }
export type Face = {
  // Left and right ends of the face as seen by someone looking at it.
  from: Point, to: Point, holes?: Hole[], marks?: Mark[], seed: number,
}
export type Scheme = {
  // The paint above and on the dado, the dado's height, the older coat and the render under it.
  upper: string, dado: string, rail: number, old: string, render: string,
}

export const height = 2.52
const ppm = 300
export const hex = (colour: string, alpha: number) => colour + Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')

type Draw = CanvasRenderingContext2D
export function blob(c: Draw, x: number, y: number, rx: number, ry: number, colour: string, alpha: number) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, hex(colour, alpha))
  g.addColorStop(.6, hex(colour, alpha * .55))
  g.addColorStop(1, hex(colour, 0))
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
// An irregular outline, the shape a flake or a spill leaves.
export function ragged(r: () => number, x: number, y: number, rx: number, ry: number) {
  const path = new Path2D(), n = 38
  let wander = 1
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2
    wander = Math.max(.4, Math.min(1.45, wander + (r() - .5) * .55))
    const k = wander * (.86 + r() * .28)
    if (i) path.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k)
    else path.moveTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k)
  }
  path.closePath()
  return path
}
// Sand in the paint and plaster.
let speckle: HTMLCanvasElement | undefined
export function grain(c: Draw, w: number, h: number, alpha: number) {
  if (!speckle) {
    speckle = document.createElement('canvas')
    speckle.width = speckle.height = 256
    const s = speckle.getContext('2d')!, image = s.createImageData(256, 256), r = random(7)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = r() < .5 ? 0 : 255
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v
      image.data[i + 3] = r() ** 3 * 255
    }
    s.putImageData(image, 0, 0)
  }
  c.save()
  c.globalAlpha = alpha
  c.fillStyle = c.createPattern(speckle, 'repeat')!
  c.fillRect(0, 0, w, h)
  c.restore()
}
export function crack(c: Draw, r: () => number, x: number, y: number, long: number, colour: string, wide: number) {
  let a = r() * Math.PI * 2
  c.strokeStyle = colour
  c.lineWidth = wide
  c.beginPath()
  c.moveTo(x, y)
  for (let i = 0; i < long / 7; i++) {
    a += (r() - .5) * 1.1
    x += Math.cos(a) * 7
    y += Math.sin(a) * 7
    c.lineTo(x, y)
  }
  c.stroke()
}

// A surface lit by the room's own lamp, with a little of its picture given back so corners never go black.
export function skin(map: T.Texture, bump: T.Texture | null, roughness: number) {
  const m = new T.MeshStandardMaterial({ map, roughness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 })
  if (bump) { m.bumpMap = bump; m.bumpScale = 1.6 }
  return m
}
export function relief(w: number, h: number, draw: (c: Draw) => void) {
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, w, h)
    draw(c)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

export function still(mesh: T.Mesh) {
  mesh.userData.excludeFromBake = true
  mesh.receiveShadow = true
  return mesh
}

function paintFace(face: Face, scheme: Scheme, length: number) {
  const w = Math.round(length * ppm), h = Math.round(height * ppm), r = random(face.seed)
  const X = (u: number) => u * ppm, Y = (up: number) => h - up * ppm
  // Where paint has lifted: most of it low down and near the ends, a little at the top under the roof.
  const flakes = Array.from({ length: Math.round(length * 4) }, (_, i) => {
    const u = i % 5 === 0 ? (r() < .5 ? .08 : length - .08) + (r() - .5) * .12 : r() * length
    const up = i % 4 === 0 ? 2.2 + r() * .3 : r() ** 1.7 * 1.5
    const rx = (.018 + r() ** 3 * .13) * ppm
    return { path: ragged(r, X(u), Y(up), rx, rx * (.5 + r() * .7)), deep: r() < .3, x: X(u), y: Y(up), rx }
  })
  const map = canvasMap(w, h, c => {
    c.fillStyle = scheme.upper
    c.fillRect(0, 0, w, h)
    c.fillStyle = scheme.dado
    c.fillRect(0, Y(scheme.rail), w, scheme.rail * ppm)
    // Uneven tone, brush drag and old touching up.
    for (let i = 0; i < length * 46; i++) blob(c, r() * w, r() * h, 20 + r() * 110, 20 + r() * 90, r() < .5 ? '#000000' : '#ffffff', .025 + r() * .05)
    for (let i = 0; i < length * 170; i++) {
      c.fillStyle = r() < .5 ? '#00000009' : '#ffffff0a'
      c.fillRect(r() * w, r() * h, 2 + r() * 5, 30 + r() * 150)
    }
    // The brushed line at the top of the dado, not quite level.
    c.strokeStyle = hex('#2a2018', .55)
    c.lineWidth = 4
    c.beginPath()
    for (let x = 0; x <= w; x += 30) c.lineTo(x, Y(scheme.rail) + Math.sin(x * .013 + face.seed) * 2 + (r() - .5) * 2)
    c.stroke()
    for (const flake of flakes) {
      c.save()
      // A shadow under the lifted edge, then what lies beneath.
      c.translate(0, 2.5)
      c.fillStyle = '#1b130c70'
      c.fill(flake.path)
      c.translate(0, -2.5)
      c.fillStyle = flake.deep ? scheme.render : scheme.old
      c.fill(flake.path)
      c.clip(flake.path)
      for (let i = 0; i < 6; i++) blob(c, flake.x + (r() - .5) * flake.rx * 2, flake.y + (r() - .5) * flake.rx, flake.rx * .5, flake.rx * .4, r() < .5 ? '#000000' : '#ffffff', .14)
      c.restore()
      c.strokeStyle = '#efe6d055'
      c.lineWidth = 1.2
      c.save()
      c.translate(0, -1)
      c.stroke(flake.path)
      c.restore()
    }
    for (let i = 0; i < length * 2.2; i++) crack(c, r, r() * w, r() * h * .8, 30 + r() * 150, '#2a1f1666', .8 + r())
    // Old nail holes, tape squares and pencil marks.
    for (let i = 0; i < length * 16; i++) {
      const x = r() * w, y = Y(1 + r() * 1.2)
      c.fillStyle = '#1a120c'
      c.beginPath(); c.arc(x, y, 1 + r() * 1.8, 0, 7); c.fill()
      if (i % 5 === 0) blob(c, x, y + 16, 5, 22, '#5b3315', .4)
    }
    for (let i = 0; i < length; i++) {
      c.fillStyle = '#c9a86a33'
      c.fillRect(r() * w, Y(1.3 + r() * .7), 26 + r() * 18, 9 + r() * 5)
    }
    // Smoke under the roof and dirt along the floor.
    const smoke = c.createLinearGradient(0, 0, 0, .75 * ppm)
    smoke.addColorStop(0, '#2b1d0ca8'); smoke.addColorStop(.3, '#3a2a1450'); smoke.addColorStop(1, '#3a2a1400')
    c.fillStyle = smoke
    c.fillRect(0, 0, w, .75 * ppm)
    const foot = c.createLinearGradient(0, h, 0, Y(.42))
    foot.addColorStop(0, '#120c07b4'); foot.addColorStop(.25, '#1e160d62'); foot.addColorStop(1, '#1e160d00')
    c.fillStyle = foot
    c.fillRect(0, Y(.42), w, .42 * ppm)
    for (let i = 0; i < length * 130; i++) {
      c.fillStyle = hex(r() < .6 ? '#150f09' : '#5a4a32', .25 + r() * .45)
      c.beginPath(); c.arc(r() * w, Y(r() ** 3 * .35), .8 + r() * 2.4, 0, 7); c.fill()
    }
    for (const x of [0, w]) {
      const nook = c.createLinearGradient(x, 0, x ? x - 90 : 90, 0)
      nook.addColorStop(0, '#140e0880'); nook.addColorStop(1, '#140e0800')
      c.fillStyle = nook
      c.fillRect(x ? x - 90 : 0, 0, 90, h)
    }
    // Runs from the slab above.
    for (let i = 0; i < length * 1.6; i++) {
      const x = r() * w, long = 40 + r() ** 2 * 380
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, '#4a2c0e70'); run.addColorStop(1, '#4a2c0e00')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 8, long)
    }
    // Years of cooking and breath have yellowed the whole face, unevenly.
    c.globalCompositeOperation = 'multiply'
    c.fillStyle = '#e9ddc0'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < length * 26; i++) blob(c, r() * w, r() ** 1.5 * h, 40 + r() * 130, 30 + r() * 110, '#8a7348', .16 + r() * .2)
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < length * 420; i++) {
      c.fillStyle = hex('#22170d', .15 + r() * .4)
      c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * r() * 6)
    }
    for (const mark of face.marks ?? []) wear(c, r, mark, X(mark.u), Y(mark.h), mark.w * ppm / 2, mark.t * ppm / 2)
    // Round each opening: hands and draughts darken the edges.
    for (const hole of face.holes ?? []) for (const side of hole.u) for (let i = 0; i < 9; i++)
      blob(c, X(side) + (r() - .5) * 40, Y(.8 + r() * .7), 24, 60, '#24170c', .13)
    grain(c, w, h, .13)
  })
  const bump = relief(w, h, c => {
    for (const flake of flakes) {
      c.fillStyle = flake.deep ? '#2e2e2e' : '#585858'
      c.fill(flake.path)
      c.strokeStyle = '#b4b4b4'
      c.lineWidth = 2.5
      c.stroke(flake.path)
    }
    const again = random(face.seed + 5)
    for (let i = 0; i < length * 3; i++) crack(c, again, again() * w, again() * h, 40 + again() * 100, '#3c3c3c', 1.5)
    for (let i = 0; i < length * 60; i++) blob(c, again() * w, again() * h, 4 + again() * 26, 4 + again() * 26, again() < .5 ? '#000000' : '#ffffff', .2)
    grain(c, w, h, .35)
  })
  return skin(map, bump, .86)
}

function wear(c: Draw, r: () => number, mark: Mark, x: number, y: number, rx: number, ry: number) {
  if (mark.kind === 'damp') {
    // Brown tide rings round a dark middle, with salt fur along the edge.
    for (let k = 0; k < 3; k++) {
      const path = ragged(r, x, y + k * ry * .1, rx * (1 - k * .24), ry * (1 - k * .24))
      c.fillStyle = '#54401f30'
      c.fill(path)
      c.strokeStyle = '#4a2e1070'
      c.lineWidth = 3
      c.stroke(path)
    }
    for (let i = 0; i < 160; i++) {
      const a = r() * 7, d = .75 + r() * .3
      c.fillStyle = hex(r() < .5 ? '#e8e2d0' : '#1d2410', .3 + r() * .3)
      c.beginPath(); c.arc(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, .7 + r() * 2.2, 0, 7); c.fill()
    }
    return
  }
  if (mark.kind === 'seep') {
    // A soft brown bloom with a broken tide line along its upper edge, for damp that has crept rather than pooled.
    for (let i = 0; i < 40; i++) blob(c, x + (r() - .5) * rx * 1.5, y + (r() - .5) * ry * 1.2, rx * (.15 + r() * .35), ry * (.15 + r() * .35), r() < .7 ? '#4a3414' : '#1f2414', .13)
    for (let i = 0; i < 420; i++) {
      const u = r() * 2 - 1, edge = y - ry * (.75 * Math.sqrt(1 - u * u) + Math.sin(u * 9 + mark.u * 7) * .09)
      c.fillStyle = hex(r() < .08 ? '#cfc6ae' : '#3c2a10', .12 + r() * .3)
      c.beginPath(); c.arc(x + u * rx, edge + (r() - .5) ** 3 * 34, .7 + r() * 2.4, 0, 7); c.fill()
    }
    return
  }
  const colour = mark.kind === 'grease' ? '#4a2a08' : mark.kind === 'soot' ? '#0d0a07' : mark.kind === 'hands' ? '#2b1c0e' : '#33251a'
  for (let i = 0; i < 26; i++) blob(c, x + (r() - .5) * rx * 1.4, y + (r() - .5) * ry * 1.4, rx * (.2 + r() * .4), ry * (.2 + r() * .4), colour, mark.kind === 'rub' ? .14 : .2)
  if (mark.kind === 'grease') for (let i = 0; i < 180; i++) {
    c.fillStyle = hex('#6a3c08', .2 + r() * .5)
    c.beginPath(); c.arc(x + (r() - .5) * rx * 2.2, y + (r() - .5) * ry * 2.2, .6 + r() * 2.6, 0, 7); c.fill()
  }
  if (mark.kind === 'rub') for (let i = 0; i < 60; i++) {
    c.strokeStyle = hex(r() < .5 ? '#d8d0bc' : '#2a1e12', .22)
    c.lineWidth = 1 + r()
    const at = x + (r() - .5) * rx * 2, up = y + (r() - .5) * ry * 2
    c.beginPath(); c.moveTo(at, up); c.lineTo(at + 10 + r() * 50, up + (r() - .5) * 8); c.stroke()
  }
}

// The turn that faces a flat piece into the room from a face running from 'from' to 'to'.
export function frameOf({ from, to }: { from: Point, to: Point }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length]
  const out: Point = [-along[1], along[0]]
  return { length, along, out, yaw: Math.atan2(out[0], out[1]) }
}

// One wall face, cut round its openings.
export function wallFace(g: T.Object3D, face: Face, scheme: Scheme) {
  const { length, along, out, yaw } = frameOf(face), finish = paintFace(face, scheme, length)
  const piece = (a: number, b: number, low: number, top: number) => {
    if (b - a < .002 || top - low < .002) return
    const shape = new T.PlaneGeometry(b - a, top - low), uv = shape.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + uv.getX(i) * (b - a)) / length, (low + uv.getY(i) * (top - low)) / height)
    const mesh = still(new T.Mesh(shape, finish)), u = (a + b) / 2
    mesh.position.set(face.from[0] + along[0] * u + out[0] * .004, (low + top) / 2, face.from[1] + along[1] * u + out[1] * .004)
    mesh.rotation.y = yaw
    g.add(mesh)
  }
  let at = 0
  for (const { u: [a, b], h: [low, top] } of [...face.holes ?? []].sort((p, q) => p.u[0] - q.u[0])) {
    piece(at, a, 0, height)
    piece(a, b, 0, low)
    piece(a, b, top, height)
    at = b
  }
  piece(at, length, 0, height)
}

// Rectangles [west, east, north, south] covering the floor or ceiling, textured as one picture over 'size'.
export type Area = { size: Point, rects: [number, number, number, number][] }
export function level(g: T.Object3D, area: Area, y: number, up: boolean, finish: T.Material) {
  const [wide, deep] = area.size
  for (const [a, b, c, d] of area.rects) {
    const shape = new T.PlaneGeometry(b - a, d - c).rotateX(up ? -Math.PI / 2 : Math.PI / 2)
    const at = shape.attributes.position, uv = shape.attributes.uv, mx = (a + b) / 2, mz = (c + d) / 2
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) + mx) / wide, 1 - (at.getZ(i) + mz) / deep)
    const mesh = still(new T.Mesh(shape, finish))
    mesh.position.set(mx, y, mz)
    g.add(mesh)
  }
}

export type Floor = {
  kind: 'lino' | 'tiles', seed: number, colours: [string, string],
  // The line walked, and patches of wet or spilt stuff as [x, z, radius, colour].
  path: Point[], spills?: [number, number, number, string][],
  // How many places the covering has broken away; six if not said.
  broken?: number,
}
export function floorCovering(g: T.Object3D, area: Area, floor: Floor) {
  const [wide, deep] = area.size, w = Math.round(wide * ppm * .9), h = Math.round(deep * ppm * .9), s = w / wide
  const r = random(floor.seed), size = floor.kind === 'lino' ? .3 : .229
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
      for (let v = 0; v < (across ? h : w); v += step) c.fillRect(across ? 0 : v - 1.5, across ? v - 1.5 : 0, across ? long : 3, across ? 3 : long)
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
      c.fillStyle = '#6f6a5e'
      c.fill(hole)
      c.save()
      c.clip(hole)
      for (let n = 0; n < 60; n++) blob(c, x + (r() - .5) * rx * 2, y + (r() - .5) * rx * 1.4, 2 + r() * 9, 2 + r() * 9, r() < .5 ? '#1e1a14' : '#b8b0a0', .5)
      c.restore()
      c.strokeStyle = '#17100a'
      c.lineWidth = 2
      c.stroke(hole)
    }
    for (let i = 0; i < wide * deep * 500; i++) {
      c.fillStyle = hex(r() < .7 ? '#140e08' : '#cbbf9f', .15 + r() * .4)
      c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2)
    }
    for (let i = 0; i < wide * deep * 3; i++) blob(c, r() * w, r() * h, 20 + r() * 80, 20 + r() * 60, '#1d130a', .08 + r() * .14)
    // Grime banked along every wall, where no broom reaches.
    for (const [a, b, c0, d] of area.rects) for (const [x0, y0, x1, y1] of [[a, c0, b, c0], [a, d, b, d], [a, c0, a, d], [b, c0, b, d]]) {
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
    grain(c, w, h, .12)
  })
  const bump = relief(w, h, c => {
    if (floor.kind === 'tiles') {
      c.fillStyle = '#404040'
      for (let v = 0; v < w; v += size * s) c.fillRect(v - 1.5, 0, 3, h)
      for (let v = 0; v < h; v += size * s) c.fillRect(0, v - 1.5, w, 3)
    }
    for (const hole of holes) { c.fillStyle = '#4a4a4a'; c.fill(hole) }
    const again = random(floor.seed + 3)
    for (let i = 0; i < wide * deep * 40; i++) blob(c, again() * w, again() * h, 5 + again() * 20, 5 + again() * 20, again() < .5 ? '#000000' : '#ffffff', .2)
    grain(c, w, h, .2)
  })
  level(g, area, .003, true, skin(map, bump, .62))
}

// The roof slab from below: limewash over the marks of the formwork boards, leaks and a sooty corner.
// 'over' paints a room's own marks on the finished picture, at s pixels to the metre.
export function slabCeiling(g: T.Object3D, area: Area, seed: number, leaks: [number, number, number][], soot: [number, number, number][],
  over?: (c: Draw, s: number) => void) {
  const [wide, deep] = area.size, s = 200, w = Math.round(wide * s), h = Math.round(deep * s), r = random(seed)
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#9f957c'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += .18 * s) {
      c.fillStyle = hex(r() < .5 ? '#000000' : '#ffffff', r() * .09)
      c.fillRect(0, y, w, .18 * s)
      c.fillStyle = '#3a32246b'
      c.fillRect(0, y, w, 1.5)
      for (let x = r() * w; x < w; x += w) c.fillRect(x, y, 1.5, .18 * s)
    }
    for (let i = 0; i < wide * deep * 30; i++) blob(c, r() * w, r() * h, 8 + r() * 60, 8 + r() * 60, r() < .5 ? '#3d3420' : '#efe9d6', .1)
    for (const [x, z, radius] of leaks) for (let k = 0; k < 4; k++) {
      const path = ragged(r, x * s, z * s, radius * s * (1 - k * .2), radius * s * .75 * (1 - k * .2))
      c.fillStyle = '#6a4a1c2e'
      c.fill(path)
      c.strokeStyle = '#54330e80'
      c.lineWidth = 2
      c.stroke(path)
    }
    // Limewash fallen off the worst places.
    for (let i = 0; i < 12; i++) {
      const path = ragged(r, r() * w, r() * h, 4 + r() * 22, 3 + r() * 14)
      c.fillStyle = '#77705f'
      c.fill(path)
      c.strokeStyle = '#2f291f88'
      c.stroke(path)
    }
    for (let i = 0; i < 9; i++) crack(c, r, r() * w, r() * h, 60 + r() * 200, '#3a322477', 1)
    // Smoke gathers in the angle with the walls.
    for (const [x0, y0, x1, y1] of [[0, 0, w, 0], [0, h, w, h], [0, 0, 0, h], [w, 0, w, h]]) for (let v = 0; v <= 1; v += .05)
      blob(c, x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, 40 + r() * 45, 40 + r() * 45, '#2a1c0a', .26)
    for (let i = 0; i < wide * deep * 120; i++) { c.fillStyle = hex('#241a0c', .2 + r() * .4); c.beginPath(); c.arc(r() * w, r() * h, .7 + r() * 1.8, 0, 7); c.fill() }
    for (const [x, z, radius] of soot) for (let k = 0; k < 9; k++)
      blob(c, (x + (r() - .5) * radius * .6) * s, (z + (r() - .5) * radius * .6) * s, radius * s * (.5 + r() * .5), radius * s * (.4 + r() * .5), '#1c1308', .24)
    over?.(c, s)
    grain(c, w, h, .14)
  })
  level(g, area, height - .004, false, skin(map, null, .94))
}
