import * as T from 'three'

// The raised work cast on the pillar box's door, as real relief: the words, the frame that holds the collection
// plate, the crown and the cypher. They are drawn solid once on the door's own page, and the outline of that
// drawing is then traced into a thin slab standing out of the iron, so letters have true edges that catch the light.
// The lettering is a plain bold roman from memory of the type, not copied from a casting: provisional.
type Ctx = CanvasRenderingContext2D

// The door's page: 384 wide and TALL high, and where the plate frame is on it (x, y, w, h).
export const TALL = 788, WIDE = 384, FRAME = [92, 112, 200, 100]

// St Edward's crown, simply drawn.
export function crown(c: Ctx, x: number, y: number, s: number) {
  c.beginPath()
  c.moveTo(x - s, y + s * .55); c.lineTo(x + s, y + s * .55); c.lineTo(x + s * .92, y + s * .25); c.lineTo(x - s * .92, y + s * .25); c.closePath()
  c.moveTo(x - s * .9, y + s * .2)
  c.bezierCurveTo(x - s * 1.25, y - s * .7, x - s * .25, y - s * .8, x - s * .08, y - s * .3)
  c.lineTo(x + s * .08, y - s * .3)
  c.bezierCurveTo(x + s * .25, y - s * .8, x + s * 1.25, y - s * .7, x + s * .9, y + s * .2)
  c.closePath()
  c.fill()
  c.beginPath(); c.arc(x, y - s * .55, s * .14, 0, 7); c.fill()
  c.fillRect(x - s * .04, y - s * .98, s * .08, s * .34); c.fillRect(x - s * .16, y - s * .88, s * .32, s * .08)
}

// Everything cast on the door, drawn solid in the current fill and stroke colour on the door's page: the royal
// cypher of the present Queen (E II R under the crown, as on boxes cast after 1952) and the words above.
export function castMarks(c: Ctx) {
  const roman = 'px Georgia, "Times New Roman", serif'
  c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = '900 40' + roman; c.fillText('POST  OFFICE', 192, 44)
  c.lineWidth = 7; c.strokeRect(FRAME[0], FRAME[1], FRAME[2], FRAME[3])
  crown(c, 192, 356, 46)
  c.font = '900 70' + roman; c.fillText('E', 104, 462); c.fillText('R', 282, 462)
  c.font = '900 44' + roman; c.fillText('II', 192, 464)
}

// The relief, bent to the door: `radius` is the door's face, which runs from `foot` to `top` and round `arc`
// radians about the front (+z). Returns the faces of the castings and their edges as two shapes; their texture
// coordinates are the place on the door's page (0 to 1), for the caller to put on its own paint.
export function castings(radius: number, foot: number, top: number, arc: number, proud = .003) {
  // The drawing at half size: one pixel is about 2.3 mm, and its soft edge says where the outline crosses.
  const STEP = 2, w = WIDE / STEP, h = TALL / STEP, canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.scale(1 / STEP, 1 / STEP); c.fillStyle = c.strokeStyle = '#ffffff'
  castMarks(c)
  const data = c.getImageData(0, 0, w, h).data, solid = (x: number, y: number) => data[(y * w + x) * 4 + 3] / 255
  const faces: number[] = [], faceUV: number[] = [], edges: number[] = [], edgeUV: number[] = []
  // A point of the page (in half-size pixels) on the door, at the casting's face or down at its root.
  const put = (list: number[], uv: number[], [px, py]: number[], up: boolean) => {
    const u = (px + .5) / w, v = (py + .5) / h, a = (u - .5) * arc, r = radius + (up ? proud : -.0006)
    list.push(Math.sin(a) * r, top - v * (top - foot), Math.cos(a) * r); uv.push(u, v)
  }
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const corner = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], full = corner.map(([cx, cy]) => solid(cx, cy))
    if (full.every(f => f < .5)) continue
    // Walk round the cell: the solid corners, and where the outline crosses each side.
    const ring: { at: number[], crossing: boolean }[] = []
    for (let i = 0; i < 4; i++) {
      const a = full[i], b = full[(i + 1) % 4], p = corner[i], q = corner[(i + 1) % 4]
      if (a >= .5) ring.push({ at: p, crossing: false })
      if ((a >= .5) !== (b >= .5)) { const t = (.5 - a) / (b - a); ring.push({ at: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], crossing: true }) }
    }
    for (let k = 1; k < ring.length - 1; k++) for (const point of [ring[0], ring[k + 1], ring[k]]) put(faces, faceUV, point.at, true)
    // Between two crossings in a row the outline runs through the cell: an edge down to the door.
    ring.forEach((from, k) => {
      const to = ring[(k + 1) % ring.length]
      if (!from.crossing || !to.crossing) return
      for (const [point, up] of [[from, true], [to, true], [to, false], [from, true], [to, false], [from, false]] as const) put(edges, edgeUV, point.at, up)
    })
  }
  const shape = (at: number[], uv: number[]) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(at, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    return geo
  }
  // The faces look straight out of the barrel: one smooth skin, not a facet a cell.
  const face = shape(faces, faceUV), normal = face.attributes.normal, at = face.attributes.position
  for (let i = 0; i < at.count; i++) { const long = Math.hypot(at.getX(i), at.getZ(i)); normal.setXYZ(i, at.getX(i) / long, 0, at.getZ(i) / long) }
  return { faces: face, edges: shape(edges, edgeUV) }
}
