import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A pasted notice that stands on something: a painted tin sheet screwed across two window rails, the paper taped
// to it, cockled by damp, with its torn corner cut from the outline and curling away. It faces +z, centred on
// its own origin, and its back face is at z = 0.
const tapeSpots = [[30, 22, -.7], [418, 26, .65], [34, 298, .6]]
const tilt = .012

// Old tape, gone brown and lifting. Drawn in the paper's 448 x 320 frame, on the paper and again on the tin, so
// each strip carries on past the edge of the sheet.
export function tapes(c: CanvasRenderingContext2D) {
  for (const [x, y, turn] of tapeSpots) {
    c.save(); c.translate(x, y); c.rotate(turn)
    c.fillStyle = 'rgba(148,104,38,.55)'; c.fillRect(-46, -13, 92, 26)
    c.fillStyle = 'rgba(255,236,180,.28)'; c.fillRect(-46, -9, 92, 5)
    c.restore()
  }
}

// The tear across the bottom right corner, left to right, in the paper's frame.
export const tear = [[405, 320], [414, 296], [431, 290], [437, 271], [448, 262]]
const tearAt = (x: number) => {
  const i = tear.findIndex(([at]) => at >= x)
  if (i <= 0) return 320
  const [x0, y0] = tear[i - 1], [x1, y1] = tear[i]
  return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
}

function sheet(width: number, height: number, seed: number) {
  const r = random(seed)
  const geometry = new T.PlaneGeometry(width, height, 56, 40)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const u = uv.getX(i), down = 1 - uv.getY(i), px = u * 448
    const py = Math.min(down * 320, tearAt(px))
    let x = at.getX(i)
    const y = height * (.5 - py / 320)
    // Hand cut and handled: no edge runs quite straight.
    if (u === 0 || u === 1) x += (r() - .5) * .0012
    const edge = down === 0 || down === 1 ? (r() - .5) * .0012 : 0
    // Damp cockle, a ridge along each fold, and the untaped corner curling off the tin.
    const cockle = .00045 * (1 + Math.sin(x * 115 + y * 47) * Math.sin(y * 90 - x * 31))
    const fold = .0008 * Math.max(0, 1 - Math.abs(px - 226) / 16, 1 - Math.abs(py - 159) / 16)
    const curl = .009 * Math.max(0, 1 - Math.hypot((448 - px) * width / 448, (320 - py) * height / 320) / .1) ** 2
    at.setXYZ(i, x, y + edge, cockle + fold + curl)
    uv.setY(i, 1 - py / 320)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function postedNotice(paper: T.Material, width: number, height: number, tall: number, seed: number) {
  const group = new T.Group()
  const wide = width + .039, thick = .005, scale = 1600
  const w = Math.round(wide * scale), h = Math.round(tall * scale)
  // Screw heads, in from each corner of the tin.
  const screws = [-1, 1].flatMap(s => [-1, 1].map(t => [s * (wide / 2 - .009), t * (tall / 2 - .01)]))
  const map = canvasMap(w, h, c => {
    const q = random(seed + 1)
    c.fillStyle = '#77745f'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1500; i++) { c.fillStyle = i % 3 ? `rgba(48,42,26,${.08 + q() * .3})` : `rgba(178,176,150,${.08 + q() * .22})`; c.beginPath(); c.arc(q() * w, q() * h, q() * q() * 4, 0, 7); c.fill() }
    // Rust has crept in from the cut edges.
    for (let i = 0; i < 320; i++) {
      const along = q(), side = i % 4, x = side < 2 ? along * w : (side - 2) * w, y = side < 2 ? side * h : along * h
      c.fillStyle = `rgba(${i % 5 ? '92,48,22' : '46,24,12'},${.25 + q() * .5})`; c.beginPath(); c.arc(x, y, 1 + q() * q() * 9, 0, 7); c.fill()
    }
    // Each screw has bled into the paint and run down.
    for (const [x, y] of screws) {
      const px = (x + wide / 2) * scale, py = (tall / 2 - y) * scale
      const run = c.createLinearGradient(0, py, 0, py + 70)
      run.addColorStop(0, 'rgba(104,52,20,.8)'); run.addColorStop(1, 'rgba(104,52,20,0)')
      c.fillStyle = run; c.fillRect(px - 3, py, 6, 70)
      c.fillStyle = 'rgba(100,50,20,.65)'; c.beginPath(); c.arc(px, py, 12, 0, 7); c.fill()
    }
    // From here on in the paper's frame.
    c.translate((wide - width) / 2 * scale, (tall - height) / 2 * scale)
    c.scale(width * scale / 448, height * scale / 320)
    // The sheet hangs a touch out of true.
    c.translate(224, 160); c.rotate(tilt); c.translate(-224, -160)
    // Grime held in the shadow round the sheet, deepest under the curled corner.
    c.shadowColor = 'rgba(20,16,8,.75)'; c.shadowBlur = 14; c.shadowOffsetY = 5
    c.fillStyle = '#5c5844'
    c.beginPath()
    for (const [x, y] of [[1, 1], [447, 1], ...[...tear].reverse(), [1, 319]]) c.lineTo(x, y)
    c.fill()
    c.shadowColor = 'transparent'
    tapes(c)
  })
  const tin = new T.MeshStandardMaterial({ map, roughness: .6, metalness: .25, bumpMap: map, bumpScale: .5 })
  const backing = new T.Mesh(new T.BoxGeometry(wide, tall, thick), tin)
  backing.position.z = thick / 2
  group.add(backing)
  const face = new T.Mesh(sheet(width, height, seed), paper)
  face.position.z = thick + .0004
  face.rotation.z = -tilt
  group.add(face)
  const head = new T.MeshStandardMaterial({ color: '#5a2f16', roughness: .75, metalness: .35 })
  const slot = new T.MeshStandardMaterial({ color: '#1d140c', roughness: .9 })
  for (const [i, [x, y]] of screws.entries()) {
    const screw = new T.Mesh(new T.CylinderGeometry(.0048, .0055, .003, 12).rotateX(Math.PI / 2), head)
    screw.position.set(x, y, thick + .0015)
    const cut = new T.Mesh(new T.BoxGeometry(.0075, .0012, .0008), slot)
    cut.position.set(x, y, thick + .0031)
    cut.rotation.z = .4 + i * 1.3
    group.add(screw, cut)
  }
  return group
}
