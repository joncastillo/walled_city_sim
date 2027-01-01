import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Point = [number, number]
type Footprint = [number, number, number, number]

// Dimensions and pad centres in metres. The finish is provisional, not a circuit schematic.
export function laminate(w: number, d: number, thick: number, lift: number, holes: Point[], pads: Point[],
  terminals: Point[], parts: Footprint[], wear: Point[]) {
  const a = w / 2, b = d / 2
  const outline = new T.Shape()
  outline.moveTo(-a, -b)
  outline.lineTo(a, -b)
  outline.lineTo(a, b)
  outline.lineTo(-a, b)
  outline.closePath()
  for (const [x, z] of holes) {
    const hole = new T.Path()
    hole.absarc(x, -z, .0018, 0, 2 * Math.PI, true)
    outline.holes.push(hole)
  }
  const board = new T.ExtrudeGeometry(outline, { depth: thick, bevelEnabled: false, curveSegments: 12 })
  board.rotateX(-Math.PI / 2).translate(0, lift, 0)
  const { uv, position, normal } = board.attributes
  for (let i = 0; i < uv.count; i++) {
    const u = position.getX(i) / w + .5, v = .5 - position.getZ(i) / d
    // Cut faces sample the exposed brown strip along the edge.
    uv.setXY(i, Math.abs(normal.getY(i)) > .5 ? u : .002, v)
  }
  const map = canvasMap(1020, 720, c => {
    const r = random(731)
    c.scale(1020 / w, 720 / d)
    c.translate(a, b)
    c.fillStyle = '#946738'
    c.fillRect(-a, -b, w, d)
    c.fillStyle = '#386043'
    c.fillRect(-a + .00085, -b + .00085, w - .0017, d - .0017)
    function spot(x: number, z: number, rx: number, rz: number, color: string) {
      c.save()
      c.translate(x, z)
      c.scale(rx, rz)
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, color)
      fade.addColorStop(1, 'transparent')
      c.fillStyle = fade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (let i = 0; i < 260; i++) {
      spot((r() - .5) * w, (r() - .5) * d, .004 + r() * .017, .012, i % 3 ? '#b398451e' : '#231e1640')
    }
    for (const [x, z] of wear) spot(x, z, .009, .005, '#5c331998')
    // Short masked runs between adjacent terminals in each bank.
    c.lineCap = c.lineJoin = 'round'
    c.strokeStyle = '#89a35e'
    c.lineWidth = .0011
    for (const [i, [x, z]] of pads.entries()) {
      const next = pads.find(([px, pz]) => Math.abs(px - x) < .0001 && pz > z && pz - z < .011)
      if (!next || i % 4 === 1) continue
      const side = i % 2 ? .002 : -.002
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(x + side, z + .002)
      c.lineTo(x + side, next[1] - .002)
      c.lineTo(...next)
      c.stroke()
    }
    // Fan the battery pair and the cut leads out under the fitted parts.
    const ends: Point[] = [[-.074, .04], pads[8], pads[9], pads[17], [.063, .036]]
    for (const [i, [x, z]] of terminals.entries()) {
      const [end, target] = ends[i]
      const level = z - [.004, .01, .008, .01, .004][i]
      const step = Math.sign(end - x) * .004
      c.lineWidth = i < 2 ? .00175 : .00115
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(x, level + .004)
      c.lineTo(x + step, level)
      c.lineTo(end - step, level)
      c.lineTo(end, level - .004)
      c.lineTo(end, target)
      c.stroke()
    }
    for (const [x, z, width, depth] of parts) {
      if (width < .06) spot(x, z, width * .74, depth * .84, '#110e09ba')
    }
    function pad([x, z]: Point, radius: number, color: string) {
      spot(x, z, radius * 2.4, radius * 2.4, '#502009bc')
      c.fillStyle = color
      c.beginPath()
      c.arc(x, z, radius, 0, Math.PI * 2)
      c.fill()
    }
    for (const p of holes) pad(p, .00325, '#a97a49')
    for (const p of pads) pad(p, .00165, '#b08b4a')
    for (const p of terminals) pad(p, .00235, '#c19051')
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 2 ? '#e4cc8e26' : '#27170932'
      c.fillRect((r() - .5) * w, (r() - .5) * d, .00012 + r() * .00032, .00018)
    }
  })
  return new T.Mesh(board, new T.MeshStandardMaterial({ map, roughness: .58, bumpMap: map, bumpScale: .09 }))
}
