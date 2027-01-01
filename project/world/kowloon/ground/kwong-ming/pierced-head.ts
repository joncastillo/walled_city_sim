import * as T from 'three'
import { lightGraphics } from '../../../../../engine/quality'

// The pierced head of a folding gate leaf (P10): five pressed squares, each cut through with a round eye,
// eight petals and a small triangle at each corner. The layout is drawn once, in a panel 128 wide and
// 640 high with y up; the steel is cut from it and the leaf paint is rubbed round the same holes.
export const headWide = 128, headHigh = 640, headCells = 5
const cell = headHigh / headCells

type Hole = (path: T.Path | CanvasRenderingContext2D) => void

function holes() {
  const all: Hole[] = []
  const oval = (x: number, y: number, rx: number, ry: number, a: number): Hole => path => {
    if (path instanceof T.Path) path.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, a)
    else path.ellipse(x, y, rx, ry, a, 0, Math.PI * 2)
  }
  for (let k = 0; k < headCells; k++) {
    const x = headWide / 2, y = cell * (k + .5)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4
      all.push(oval(x + Math.cos(a) * 31, y + Math.sin(a) * 33, i % 2 ? 11 : 15, 6.5, a))
    }
    all.push(oval(x, y, 11, 11, 0))
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) all.push(path => {
      path.moveTo(x + sx * 38, y + sy * 50)
      path.lineTo(x + sx * 49, y + sy * 52)
      path.lineTo(x + sx * 47, y + sy * 39)
      path.closePath()
    })
  }
  return all
}

// The cut plate, `thick` metres deep, in pixel units across and up so a caller can lay it on its leaf.
export function piercedPlate(thick: number) {
  const plate = new T.Shape()
  plate.moveTo(0, 0); plate.lineTo(headWide, 0); plate.lineTo(headWide, headHigh); plate.lineTo(0, headHigh); plate.closePath()
  for (const cut of holes()) {
    const hole = new T.Path()
    cut(hole)
    plate.holes.push(hole)
  }
  // Join the punched face to a slightly smaller opening at the back. The first
  // millimetre rolls into the cut, leaving a bright lip above the straight bore.
  const segments = lightGraphics ? 3 : 6
  const face = new T.ShapeGeometry(plate, segments)
  face.userData.rimStart = face.attributes.position.count
  const positions = Array.from(face.attributes.position.array)
  const indices = Array.from(face.index!.array)
  for (let i = 2; i < positions.length; i += 3) positions[i] = thick

  for (const path of plate.holes) {
    const loop = path.getPoints(segments)
    if (loop[0].distanceToSquared(loop[loop.length - 1]) < 1e-10) loop.pop()
    if (T.ShapeUtils.isClockWise(loop)) loop.reverse()
    const centre = new T.Box2().setFromPoints(loop).getCenter(new T.Vector2())
    const ring = (scale: number, depth: number) => {
      const start = positions.length / 3
      for (const point of loop) {
        const p = centre.clone().lerp(point, scale)
        positions.push(p.x, p.y, depth)
      }
      return start
    }
    const join = (outer: number, inner: number) => {
      for (let i = 0; i < loop.length; i++) {
        const j = (i + 1) % loop.length
        indices.push(outer + i, outer + j, inner + i, inner + i, outer + j, inner + j)
      }
    }
    join(ring(1, thick), ring(.81, thick - .0011))
    join(ring(.81, thick - .0011), ring(.81, 0))
  }
  // The caller maps UVs and computes normals after fitting the sheet to the fold.
  face.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  face.setAttribute('uv', new T.BufferAttribute(new Float32Array(positions.length / 3 * 2), 2))
  face.deleteAttribute('normal')
  face.setIndex(indices)
  return face
}

// The raised moulding round each square: a narrow frame standing just proud of the plate and clear of the cuts.
export function piercedBeads() {
  const frames = Array.from({ length: headCells }, (_, k) => {
    const rect = <P extends T.Path>(path: P, x: number, y: number, to: number, up: number) => {
      path.moveTo(x, y); path.lineTo(to, y); path.lineTo(to, up); path.lineTo(x, up); path.closePath()
      return path
    }
    const low = cell * k
    const frame = rect(new T.Shape(), 7, low + 5, headWide - 7, low + cell - 5)
    frame.holes.push(rect(new T.Path(), 12.5, low + 10.5, headWide - 12.5, low + cell - 10.5))
    return frame
  })
  return new T.ExtrudeGeometry(frames, {
    depth: .001, bevelThickness: .0006, bevelSize: 1.2, bevelSegments: 1,
  }).translate(0, 0, .0006)
}

// The pressed square round each star, and the paint rubbed thin and rusted at the lips of the cuts. The
// context is scaled by the caller to the panel's own units (the pattern is the same either way up).
export function headPaint(c: CanvasRenderingContext2D, r: () => number) {
  for (let k = 0; k < headCells; k++) {
    const top = cell * k
    c.lineWidth = 3.5
    c.strokeStyle = 'rgba(8,9,12,.7)'; c.strokeRect(8, top + 6, headWide - 16, cell - 12)
    c.strokeStyle = 'rgba(188,192,196,.3)'; c.strokeRect(11.5, top + 9, headWide - 23, cell - 18)
  }
  // Broken dashes, so the rubbed lip never rings a whole cut; rust only gathers here and there.
  c.lineWidth = 3
  for (const cut of holes()) {
    c.setLineDash([3 + r() * 16, 3 + r() * 14, 2 + r() * 8, 6 + r() * 18])
    c.lineDashOffset = r() * 60
    c.strokeStyle = r() < .22 ? 'rgba(104,60,34,.7)' : 'rgba(176,180,180,' + (.1 + r() * .26) + ')'
    c.beginPath(); cut(c); c.stroke()
  }
  c.setLineDash([])
}
