import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'

// The airliner's flying surfaces (airliner.ts): wings, tailplane, flaps and fin, lofted as aerofoils, and their skins.

// Places along the chord and heights of an aerofoil: over the top from nose to tail, then back underneath. The tail
// point is given twice, so that each face has a sharp edge and its own half of the skin sheet.
const over = [[0, 0], [.02, .42], [.1, .8], [.3, 1], [.6, .72], [1, .03]]
const under = [[1, .03], [.6, -.3], [.3, -.42], [.1, -.38], [.02, -.25], [0, 0]]
const wingRing = [...over, ...under]
const finRing = [[0, 0], [.03, .5], [.12, .85], [.35, 1], [.65, .7], [1, .05], [1, -.05], [.65, -.7], [.35, -1], [.12, -.85], [.03, -.5], [0, 0]]

// A skin stretched over rows of points. The first and last point of a row meet at the nose and are shaded as one.
function loft(rows: number, ring: number, place: (row: number, i: number) => number[]) {
  const geo = new T.PlaneGeometry(1, 1, ring - 1, rows - 1), p = geo.attributes.position, uv = geo.attributes.uv
  for (let j = 0; j < rows; j++) for (let i = 0; i < ring; i++) {
    const at = j * ring + i, [x, y, z, u, v] = place(j, i)
    p.setXYZ(at, x, y, z)
    uv.setXY(at, u, v)
  }
  geo.computeVertexNormals()
  const n = geo.attributes.normal, a = new T.Vector3(), b = new T.Vector3()
  for (let j = 0; j < rows; j++) {
    const first = j * ring, last = first + ring - 1
    a.fromBufferAttribute(n, first).add(b.fromBufferAttribute(n, last)).normalize()
    n.setXYZ(first, a.x, a.y, a.z)
    n.setXYZ(last, a.x, a.y, a.z)
  }
  return geo
}

// The flat face that closes a lofted end.
function end(points: number[][], u: number, v: number) {
  const geo = new T.ShapeGeometry(new T.Shape(points.map(([a, b]) => new T.Vector2(a, b))))
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v)
  return geo
}

// A wing through sections [leading edge x, y, z, chord, thickness], on one side of the hull, with both ends closed.
// Its material must be double sided.
export function foil(sections: number[][], side: number) {
  const skin = loft(sections.length, wingRing.length, (j, i) => {
    const [x, y, z, chord, thick] = sections[j], [u, t] = wingRing[i]
    return [x + u * chord, y + t * thick / 2, z * side, z / 32, (i < over.length ? .5 : 0) + u / 2]
  })
  const caps = [sections[0], sections[sections.length - 1]].map(([x, y, z, chord, thick]) =>
    end([...over, ...under.slice(1, -1)].map(([u, t]) => [x + u * chord, y + t * thick / 2]), z / 32, .75).translate(0, 0, z * side))
  return [skin, ...caps]
}

// The fin through sections [height, leading edge x, chord, thickness], with its tip closed.
export function upright(sections: number[][]) {
  const skin = loft(sections.length, finRing.length, (j, i) => {
    const [y, x, chord, thick] = sections[j], [u, t] = finRing[i]
    return [x + u * chord, y, t * thick / 2, 0, 0]
  })
  const [y, x, chord, thick] = sections[sections.length - 1]
  const cap = end(finRing.slice(0, -1).map(([u, t]) => [x + u * chord, t * thick / 2]), 0, 0).rotateX(Math.PI / 2).translate(0, y, 0)
  return [skin, cap]
}

// The wing's sheet: the top face in the upper half, the underside in the lower. Across is 32 m of span.
export function wingSkin() {
  return canvasMap(1024, 1024, c => {
    const r = random(538)
    const lines = (from: number, to: number, rows: number[]) => {
      c.strokeStyle = 'rgba(52,60,62,.45)'; c.lineWidth = 1.5
      for (let x = 0; x < 1024; x += 43) { c.beginPath(); c.moveTo(x, from); c.lineTo(x, to); c.stroke() }
      for (const y of rows) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke() }
    }
    c.fillStyle = '#a9aeb0'; c.fillRect(0, 0, 1024, 512)
    c.fillStyle = '#b6babc'; c.fillRect(0, 512, 1024, 512)
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(236,240,240,.1)' : 'rgba(60,62,60,.08)'; c.fillRect(r() * 1024, r() * 1024, 10 + r() * 50, 4 + r() * 26) }
    // Top face: trailing edge at row 0, leading edge at row 512.
    lines(0, 512, [60, 180, 320, 410])
    c.fillStyle = '#d8dcdc'; c.fillRect(0, 478, 1024, 34)
    c.strokeStyle = '#3c4446'; c.lineWidth = 3; c.strokeRect(660, 4, 280, 88)
    // Underside: trailing edge at row 512, leading edge at row 1024.
    lines(512, 1024, [600, 700, 800, 910])
    c.fillStyle = '#d4d8da'; c.fillRect(0, 992, 1024, 32)
    c.strokeRect(660, 516, 280, 88)
    // The row of oval tank access panels, each with its ring of screws.
    for (let x = 150; x < 880; x += 43) {
      c.fillStyle = '#a2a7a9'; c.strokeStyle = 'rgba(40,46,48,.75)'; c.lineWidth = 2
      c.beginPath(); c.ellipse(x + 21, 850, 10, 21, 0, 0, Math.PI * 2); c.fill(); c.stroke()
      c.fillStyle = '#4a5254'
      for (let k = 0; k < 12; k++) c.fillRect(x + 20 + Math.cos(k / 12 * Math.PI * 2) * 7, 849 + Math.sin(k / 12 * Math.PI * 2) * 17, 2, 2)
    }
    // Soot behind each engine, and oily weeps from the joints, running aft.
    for (let i = 0; i < 420; i++) {
      const engine = i < 260, x = engine ? (i % 2 ? 11.6 : 20.8) * 32 + (r() - .5) * 60 : r() * 1024
      const long = 20 + r() * (engine ? 220 : 70), from = 540 + r() * 330
      const run = c.createLinearGradient(0, from + long, 0, from)
      run.addColorStop(0, 'rgba(54,46,36,' + (engine ? .2 : .26) + ')'); run.addColorStop(1, 'rgba(54,46,36,0)')
      c.fillStyle = run; c.fillRect(x, from, 1 + r() * 4, long)
    }
  })
}

// Plainer sheet for tailplane, flaps and slats: ribs, a hinge line and dirt.
export function flapSkin() {
  return canvasMap(512, 256, c => {
    const r = random(539)
    c.fillStyle = '#aeb3b5'; c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 220; i++) { c.fillStyle = i % 2 ? 'rgba(236,240,240,.14)' : 'rgba(62,56,46,.13)'; c.fillRect(r() * 512, r() * 256, 4 + r() * 26, 6 + r() * 40) }
    c.strokeStyle = 'rgba(52,60,62,.55)'; c.lineWidth = 1.5
    for (let x = 0; x < 512; x += 19) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke() }
    for (const y of [36, 92, 164, 220]) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
  })
}
