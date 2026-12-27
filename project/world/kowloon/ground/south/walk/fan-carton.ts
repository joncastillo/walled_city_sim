import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { artMap } from '../../../../../materials/painted'
import { canvasMap } from '../../../../../materials/canvas-map'

const size = [.27, .3, .13] as const
// Where each face sits in the atlas, as left and right in u: +x, -x, +y, -y, +z, -z.
const faces = [[.5, .742], [.5, .742], [.75, 1], [.75, 1], [0, .5], [.75, 1]] as const

// A card box that has been knocked about: bellied faces, soft corners, one top corner crushed.
function cartonShape() {
  const [w, h, d] = size, r = random(316)
  const geometry = new T.BoxGeometry(w, h, d, 14, 16, 8), at = geometry.attributes.position, uv = geometry.attributes.uv
  geometry.groups.forEach((group, face) => {
    const [from, to] = faces[face], used = new Set<number>()
    for (let i = group.start; i < group.start + group.count; i++) used.add(geometry.index!.getX(i))
    for (const i of used) uv.setX(i, from + uv.getX(i) * (to - from))
  })
  const phase = [r() * 6, r() * 6, r() * 6]
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const u = x / (w / 2), v = y / (h / 2), s = z / (d / 2)
    const belly = (1 - v * v) * (1 - u * u)
    const corner = Math.exp(-((u - 1) ** 2 + (v - 1) ** 2 + (s - 1) ** 2) * 2.2)
    // Rounded arrises, so no edge is a razor line.
    const edge = 1 - .02 * ((u * u * v * v) ** 3 + (u * u * s * s) ** 3 + (v * v * s * s) ** 3)
    at.setXYZ(i,
      x * edge + .003 * Math.sin(y * 41 + phase[0]) * u * u - .016 * corner,
      y * edge - .02 * corner - .004 * (1 - u * u) * Math.max(0, v),
      z * edge + .009 * belly * s + .002 * Math.sin(x * 37 + y * 29 + phase[1]) * s - .012 * corner)
  }
  geometry.computeVertexNormals()
  return geometry
}

// The box an old wall fan came in, kept up on its own plank in case of a move. The origin is the middle of the box.
export function fanCarton() {
  const g = new T.Group(), [w, h, d] = size, r = random(61)
  const creases = canvasMap(256, 256, c => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 2 ? '#c8c8c860' : '#38383860'
      c.lineWidth = .6 + r() * 2
      const x = r() * 256, y = r() * 256
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 60 - 30, y + r() * 24 - 12); c.stroke()
    }
  })
  creases.colorSpace = T.NoColorSpace
  const card = new T.MeshStandardMaterial({ map: artMap('fancarton'), bumpMap: creases, bumpScale: 2, roughness: .88 })
  g.add(new T.Mesh(cartonShape(), card))
  // Brown gummed tape over the top seam and down the front, one end come unstuck.
  const tape = new T.MeshStandardMaterial({ color: '#7d5a2c', roughness: .42, side: T.DoubleSide })
  box(g, [-.008, h / 2 - .001, 0], [w * .93, .002, .045], tape)
  box(g, [-w / 2 + .002, h / 2 - .032, 0], [.002, .064, .045], tape)
  const loose = new T.Mesh(new T.PlaneGeometry(.045, .07, 1, 8), tape), at = loose.geometry.attributes.position
  for (let i = 0; i < at.count; i++) { const t = .5 - at.getY(i) / .07; at.setZ(i, .016 * t * t) }
  loose.geometry.computeVertexNormals()
  loose.position.set(w / 2 - .004, h / 2 - .036, 0)
  loose.rotation.y = Math.PI / 2
  g.add(loose)
  // Red plastic string round it once, knotted on top.
  const f = d / 2 + .011, t = h / 2 + .002, x = .062
  wire(g, [[x, t, 0], [x, t, f - .012], [x, t - .012, f - .004], [x, 0, f], [x, -t + .012, f - .006], [x, -t, f - .02], [x, -t, -f + .02]], .0022, '#9c2a22')
  for (const s of [-1, 1]) wire(g, [[x, t + .002, 0], [x + s * .018, t + .018, .008], [x + s * .034, t + .003, .024]], .0018, '#9c2a22')
  // Its plank on two iron brackets, dust thick where the box does not cover it.
  const plank = new T.MeshStandardMaterial({ color: '#4c3825', bumpMap: creases, bumpScale: 3, roughness: .8 })
  box(g, [0, -h / 2 - .014, .004], [w + .05, .022, d + .035], plank)
  const iron = new T.MeshStandardMaterial({ color: '#35291f', roughness: .6, metalness: .6 })
  for (const s of [-1, 1]) {
    const at = s * .1, under = -h / 2 - .029
    box(g, [at, under, -.005], [.018, .007, d], iron)
    box(g, [at, under - .06, -d / 2 - .006], [.018, .125, .006], iron)
    rod(g, [at, under - .11, -d / 2], [at, under, d / 2 - .03], .005, iron, 8)
  }
  return g
}
