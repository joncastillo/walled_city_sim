import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { weave } from '../cloth'

// A printed cotton curtain on a slack wire, drawn to one side and tied with a cord, as a screen for a bed.
// The wire runs along X at the given height, the cloth hangs about z = 0 and the tie pulls toward +X. Its free end
// rests on a short bamboo upright lashed to the bed frame, so nothing crosses the wall above the bed.

const top = 1.93, hem = .34, waist = 1.02, wireAt = 1.962, left = -.54, span = 1.07, rings = 9
const tie = { x: .33, width: .15, rx: .087, rz: .052, radius: .0065 }

// The whole drop painted once: the print, a band above a turned hem, sun fading, splashes and a patch.
const print = (c: CanvasRenderingContext2D) => {
  const r = random(907)
  c.fillStyle = '#8b3d35'
  c.fillRect(0, 0, 512, 768)
  const bloom = (x: number, y: number, size: number, petal: string) => {
    c.strokeStyle = '#4d5a3c'
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + size * 2, y + size * .6, x + size * 1.5, y + size * 2.4)
    c.stroke()
    c.fillStyle = '#56663f'
    c.beginPath()
    c.ellipse(x + size * 1.5, y + size * 1.1, size * .8, size * .34, .9, 0, 7)
    c.fill()
    c.fillStyle = petal
    const turn = r() * 6
    for (let k = 0; k < 5; k++) {
      const a = turn + k * 1.2566
      c.beginPath()
      c.ellipse(x + Math.cos(a) * size * .62, y + Math.sin(a) * size * .62, size * .62, size * .42, a, 0, 7)
      c.fill()
    }
    c.fillStyle = '#d3a23c'
    c.beginPath()
    c.arc(x, y, size * .3, 0, 7)
    c.fill()
  }
  // A half-drop repeat, as a printed bolt has.
  for (let row = 0; row < 11; row++) for (let col = 0; col < 7; col++) {
    const x = col * 80 + (row % 2) * 40 + (r() - .5) * 8, y = row * 68 + 24 + (r() - .5) * 8
    bloom(x, y, 12, (row + col) % 3 ? '#d5a184' : '#e2d5b0')
    c.fillStyle = 'rgba(226,213,176,.55)'
    for (let i = 0; i < 4; i++) c.fillRect(x + 36 + (i % 2) * 7, y + 26 + (i >> 1) * 7, 3, 3)
  }
  // The border and the turned hem with its two rows of stitching.
  c.fillStyle = '#5f2822'
  c.fillRect(0, 662, 512, 26)
  c.fillStyle = '#d8c49a'
  for (let x = 4; x < 512; x += 22) c.fillRect(x, 672, 11, 6)
  c.fillStyle = 'rgba(40,14,8,.25)'
  c.fillRect(0, 728, 512, 40)
  c.strokeStyle = 'rgba(232,210,170,.6)'
  c.setLineDash([7, 5])
  for (const y of [733, 757]) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(512, y)
    c.stroke()
  }
  c.setLineDash([])
  // A darned square from another cloth.
  c.fillStyle = '#7d5a44'
  c.fillRect(92, 560, 54, 46)
  c.strokeStyle = '#d8c49a99'
  c.setLineDash([4, 4])
  c.strokeRect(96, 564, 46, 38)
  c.setLineDash([])
  // Sun has faded the window side; floor mops and feet have dirtied the foot.
  const sun = c.createLinearGradient(0, 0, 210, 0)
  sun.addColorStop(0, 'rgba(226,196,160,.3)')
  sun.addColorStop(1, 'rgba(226,196,160,0)')
  c.fillStyle = sun
  c.fillRect(0, 0, 210, 768)
  const dirt = c.createLinearGradient(0, 600, 0, 768)
  dirt.addColorStop(0, 'rgba(34,24,14,0)')
  dirt.addColorStop(1, 'rgba(34,24,14,.55)')
  c.fillStyle = dirt
  c.fillRect(0, 600, 512, 168)
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = i % 2 ? 'rgba(36,18,10,.16)' : 'rgba(240,222,190,.09)'
    c.fillRect(r() * 512, r() * 768, 1, 1 + r() * 4)
  }
}

let cotton: T.MeshStandardMaterial | undefined
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Where the point u across the cloth, at height y, ends up. Pleats keep their place in the cloth, so they close
// up toward the tie and open again below it.
function place(u: number, y: number): XYZ {
  const flat = left + u * span, tied = tie.x + (u - .5) * tie.width
  const above = y >= waist
  // Keep the bundle inside the sloping cord. The outer pleats flatten at the narrow ends of the oval.
  const distance = Math.abs(y - waist)
  const open = smooth(.03, .13, distance)
  const reach = above ? top - waist : waist - hem
  const spread = Math.max(0, distance - .026) / (reach - .026)
  const s = above ? 1 - spread : spread
  const x = above ? flat + (tied - flat) * s ** 1.7 : tied + (tie.x - .05 + (u - .5) * .56 - tied) * s ** .8
  const pull = above ? s ** 1.7 : 1 - s ** .8
  // The far side of the cloth sags in a swag on its way to the cord.
  const swag = above ? -.11 * (1 - u) ** 1.3 * Math.sin(Math.PI * Math.min(1, s)) * s : -.035 * (1 - u) * s
  const scallop = -.02 * Math.abs(Math.sin(u * (rings - 1) * Math.PI)) * smooth(top - .2, top, y)
  const phase = u * Math.PI * 2 * 9 + 1.7 * Math.sin(u * 9) + .6 * Math.sin(u * 23 + 1)
  const depth = (.022 + .016 * pull + .01 * (above ? 0 : s)) * (.75 + .25 * Math.sin(u * 17 + y * 2))
  const edge = (tied - tie.x) / (tie.rx - tie.radius - .002)
  const room = (tie.rz - tie.radius - .002) * Math.sqrt(1 - edge * edge)
  const fold = Math.sin(phase + .5 * Math.sin(y * 3 + u * 5)) * depth + .004 * Math.sin(y * 23 + u * 31) * pull
  const z = fold * T.MathUtils.lerp(room / .043, 1, open)
  return [x, y + swag * open + scallop, z]
}

// The upright stands at x, behind the cloth at z = back, and its foot is at the given height on the frame.
export type Stay = { x: number, back: number, foot: number }

function upright(g: T.Group, { x, back, foot }: Stay) {
  const bamboo = '#8f7440', node = '#5e4a28', twine = '#4c3c24', head = wireAt + .004
  rod(g, [x, foot, back], [x, head + .024, back], .0115, bamboo, 10)
  // The arm out over the bunk's edge to the wire, and the slat that braces it.
  rod(g, [x, head - .006, back - .022], [x, head - .006, .012], .0085, bamboo, 8)
  rod(g, [x, head - .11, back + .006], [x, head - .012, back + .074], .0045, bamboo, 6)
  const ring = (y: number, radius: number, gauge: number, color: string, dx = 0, wide = 1) => {
    const loop: XYZ[] = Array.from({ length: 13 }, (_, i) => {
      const a = i / 12 * Math.PI * 2
      return [x + dx + Math.cos(a) * radius * wide, y + Math.sin(a * 2) * gauge, back + Math.sin(a) * radius]
    })
    wire(g, loop, gauge, color)
  }
  for (const y of [foot + .17, foot + .42]) ring(y, .0118, .0022, node)
  // Lashed side by side to the frame member just inside it, two turns at each place.
  for (const y of [foot + .035, foot + .14]) for (const lift of [0, .007]) ring(y + lift, .0165, .0026, twine, -.012, 1.7)
  for (const lift of [-.022, -.009]) ring(head + lift, .0132, .0024, twine)
}

// Both panels end on the same row of pleats and use the full curtain's print coordinates.
function panel(high: number, low: number, rows: number) {
  const geometry = new T.PlaneGeometry(1, 1, 144, rows)
  const { position, uv } = geometry.attributes
  const colour = []
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), y = T.MathUtils.lerp(low, high, uv.getY(i))
    const [x, py, z] = place(u, y)
    position.setXYZ(i, x, py, z)
    uv.setY(i, (y - hem) / (top - hem))
    // Less light reaches the compressed cotton and the valleys between folds.
    const gather = 1 - smooth(.01, .15, Math.abs(y - waist))
    const shade = T.MathUtils.clamp(.87 + z * 5 - .24 * gather, .42, 1)
    colour.push(shade, shade, shade)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function tiedCurtain(stay: Stay) {
  const g = new T.Group()
  cotton ??= weave(new T.MeshStandardMaterial({
    map: canvasMap(512, 768, print), vertexColors: true, side: T.DoubleSide
  }), span * 1.3, top - hem)
  const steel = new T.MeshStandardMaterial({ color: '#8b8c84', roughness: .4, metalness: .6 })
  // The cord is tethered to the frame. Only the skirt below the tie and its tassels can swing freely.
  g.add(new T.Mesh(panel(top, waist, 38), cotton))
  const fall = new T.Mesh(panel(waist, hem, 26), cotton)
  g.add(fall)
  suspend(fall, .56, waist - hem, .18, .003, 1.5)

  // The wire sags a little between a wall eye at the left and the upright at the right.
  wire(g, [[-.63, wireAt + .004, 0], [-.2, wireAt - .006, 0], [.25, wireAt - .006, 0], [stay.x, wireAt + .004, 0]], .0045, steel)
  box(g, [-.632, wireAt + .004, 0], [.008, .045, .032], '#4c4438')
  upright(g, stay)
  for (let i = 0; i < rings; i++) {
    const [x, y] = place(i / (rings - 1), top)
    const ring = new T.Mesh(new T.TorusGeometry(.013, .0027, 6, 14), steel)
    ring.rotation.y = Math.PI / 2
    ring.position.set(x, wireAt - .012, 0)
    g.add(ring)
    rod(g, [x, wireAt - .024, 0], [x, y - .004, 0], .0016, '#c9bea0', 5)
  }

  // The cord round the bundle, its tail back to the bed frame, and its tassel.
  const { rx, rz } = tie
  const loop: XYZ[] = Array.from({ length: 17 }, (_, i) => {
    const a = i / 16 * Math.PI * 2
    return [tie.x + Math.cos(a) * rx, waist + Math.sin(a) * .006 + Math.cos(a) * .014, Math.sin(a) * rz]
  })
  wire(g, loop, tie.radius, '#c49a3e')
  wire(g, [[tie.x + rx, waist + .014, 0], [tie.x + rx + .05, waist + .03, -.05], [.5, waist + .07, -.13]], .0045, '#c49a3e')
  const knot: XYZ = [tie.x + .03, waist, rz + .004]
  const ball = new T.Mesh(new T.SphereGeometry(.012, 10, 8), new T.MeshLambertMaterial({ color: '#b48a32' }))
  ball.position.set(...knot)
  g.add(ball)
  for (const [dx, long] of [[-.018, .12], [.02, .085]]) {
    const end: XYZ = [knot[0] + dx, waist - long, rz + .012]
    wire(g, [knot, [knot[0] + dx * .5, waist - long * .5, rz + .014], end], .0028, '#c49a3e')
    for (let i = 0; i < 9; i++) wire(g, [end, [end[0] + (i - 4) * .0028, end[1] - .045, end[2] + Math.sin(i * 2.4) * .006]], .0012, '#c9a24a')
  }
  return g
}
