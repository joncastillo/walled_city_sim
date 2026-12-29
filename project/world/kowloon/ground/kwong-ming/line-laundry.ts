import * as T from 'three'
import { cottonFace, subdivide } from '../../../../components/household/rooftop-washing/cloth'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { vec } from './roof-kit'

type Line = (x: number) => number
type Trim = { points: [number, number][], wide: number }

// A garment hung from the line: an outline (metres, top at y = 0) cut from ribbed knit, sewn with bound
// edges, folding as it hangs and following the dip of the line at its top.
function garment(all: T.Group, lineY: Line, cordZ: number,
  x: number, shape: T.Shape, tone: string, binding: string, seed: number, seams: Trim[] = []) {
  const box = new T.Box2().setFromPoints(shape.getPoints(32))
  const wide = box.max.x - box.min.x, tall = box.max.y - box.min.y
  const map = canvasMap(512, 512, c => {
    const r = random(seed)
    const px = (v: number) => (v - box.min.x) / wide * 512, py = (v: number) => (box.max.y - v) / tall * 512
    c.fillStyle = tone; c.fillRect(0, 0, 512, 512)
    // The fine rib of the knit, then years of boiling: yellowed patches and a mark or two.
    for (let i = 0; i < 512; i += 5) {
      c.fillStyle = '#00000012'; c.fillRect(i, 0, 2, 512)
      c.fillStyle = '#ffffff14'; c.fillRect(i + 2, 0, 1, 512)
    }
    for (let i = 0; i < 26; i++) {
      const cx = r() * 512, cy = r() * 512, rad = 20 + r() * 70, g = c.createRadialGradient(cx, cy, 0, cx, cy, rad)
      g.addColorStop(0, i % 3 ? 'rgba(150,118,60,.14)' : 'rgba(70,66,60,.14)'); g.addColorStop(1, 'rgba(150,118,60,0)')
      c.fillStyle = g; c.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#0000001a' : '#ffffff20'; c.fillRect(r() * 512, r() * 512, 2, 2) }
    // Still damp toward the hem.
    const damp = c.createLinearGradient(0, 300, 0, 512)
    damp.addColorStop(0, 'rgba(60,60,70,0)'); damp.addColorStop(1, 'rgba(60,60,70,.22)')
    c.fillStyle = damp; c.fillRect(0, 300, 512, 212)
    for (const seam of seams) for (const [offset, tone, thick] of [
      [0, binding, seam.wide],
      [-seam.wide * .3, '#00000050', .003], [seam.wide * .3, '#00000050', .003],
    ] as const) {
      c.strokeStyle = tone; c.lineWidth = thick / tall * 512
      c.beginPath()
      seam.points.forEach(([sx, sy], i) => i ? c.lineTo(px(sx), py(sy + offset)) : c.moveTo(px(sx), py(sy + offset)))
      c.stroke()
    }
  })
  const geo = subdivide(new T.ShapeGeometry(shape, 24))
  const p = geo.attributes.position, uv = geo.attributes.uv
  const colours: number[] = []
  const hang = (px: number, py: number) => {
    const depth = -py / tall
    // Keep the binding against the near side of the cord until it clears the jaws.
    const free = T.MathUtils.smoothstep(-py, .015, tall * .65)
    const across = px * (1 - .05 * Math.sin(depth * Math.PI))
    const wave = Math.sin(px * 39 + py * 6 + seed) + .6 * Math.sin(px * 19 - py * 12 + seed * 2)
    const hem = depth ** 3 * (.011 * Math.sin(px * 21 + seed) - .018 * (px / wide) ** 2)
    const y = T.MathUtils.lerp(lineY(x + px), lineY(x), free) + py + hem
    const z = cordZ + .0075 + free * (.021 * wave + .025 * depth)
    const shade = .94 - .06 * Math.abs(wave) * free - .13 * Math.max(0, 1 + py / .028)
    return { at: vec(x + across, y, z), shade }
  }
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), { at, shade } = hang(px, py)
    uv.setXY(i, (px - box.min.x) / wide, (py - box.min.y) / tall)
    p.setXYZ(i, at.x, at.y, at.z)
    colours.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.computeVertexNormals()
  all.add(new T.Mesh(geo, cottonFace(map)))
  // Follow the same eight subdivisions as the cloth on long straight edges.
  const contour = shape.getPoints(24)
  const edge = contour.slice(1).flatMap((end, i) => {
    const start = contour[i]
    const count = start.distanceTo(end) > .035 ? 8 : 1
    return Array.from({ length: count }, (_, j) => {
      const q = start.clone().lerp(end, j / count)
      return hang(q.x, q.y).at
    })
  })
  const path = new T.CatmullRomCurve3(edge, true, 'centripetal')
  const trim = new T.MeshStandardMaterial({ color: binding, roughness: .92 })
  all.add(new T.Mesh(new T.TubeGeometry(path, 260, .0016, 6, true), trim))
}

type Step = [number, number] | [number, number, number, number]
const outline = (start: [number, number], steps: Step[]) => {
  const s = new T.Shape()
  s.moveTo(...start)
  for (const [x, y, cx, cy] of steps) cx === undefined ? s.lineTo(x, y) : s.quadraticCurveTo(cx, cy!, x, y)
  return s
}

export function laundry(built: T.Group, lineY: Line, cordZ: number) {
  // The singlet: two straps, a scooped neck, deep armholes and a slightly flared hem.
  const singlet = outline([-.2, 0], [
    [-.125, 0], [0, -.19, -.11, -.19], [.125, 0, .11, -.19], [.2, 0],
    [.29, -.3, .17, -.24], [.3, -.76, .25, -.5], [-.3, -.74, 0, -.8], [-.29, -.3, -.25, -.5], [-.2, 0, -.17, -.24],
  ])
  garment(built, lineY, cordZ, -.55, singlet, '#d8d2c2', '#b0a894', 31, [{ points: [[-.3, -.71], [0, -.74], [.3, -.73]], wide: .016 }])
  // Briefs: ribbed waistband, a stitched pouch and bound leg openings.
  const briefs = outline([-.215, 0], [
    [.215, 0, 0, -.012], [.21, -.13], [.065, -.33, .08, -.19], [-.065, -.33, 0, -.352],
    [-.21, -.13, -.08, -.19], [-.215, 0],
  ])
  const seams: Trim[] = [
    { points: [[-.215, -.032], [0, -.042], [.215, -.032]], wide: .044 },
    { points: [[-.11, -.055], [-.075, -.2], [0, -.3], [.075, -.2], [.11, -.055]], wide: .008 },
  ]
  garment(built, lineY, cordZ, .08, briefs, '#b98434', '#e4d8bc', 32, seams)
  garment(built, lineY, cordZ, .62, briefs, '#c6c4be', '#e8e6de', 33, seams)
}
