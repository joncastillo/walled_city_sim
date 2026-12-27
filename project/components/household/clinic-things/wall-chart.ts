// The clinic's framed chart as it hangs: on a cord from a nail, the foot of the frame against the wall and the head
// tipped a little forward, with a blank slip tucked in one corner. Back to the wall at z 0, floor at y 0.
// The frame and printed sheet are the Blender part (tools-project/blender/b1/bodychart.py), whose sizes are repeated
// here. The cord, nail, slip and lean are inferred.
import * as T from 'three'
import { b1Part } from '../../architecture/b1-parts'
import { flat, material, Parts, texture, type XYZ } from '../../props/parts'

const wide = .444, tall = .868, middle = 1.55, edge = .0125, deep = .022
const top = middle + tall / 2 + edge, foot = middle - tall / 2 - edge
const nailAt: XYZ = [0, top + .078, .011]

// A plain frame and blank paper where the Blender part is not loaded, as in the walking check.
function standIn() {
  const p = new Parts(), silver = flat('#b7aa88', .3, .6), w = wide + edge * 2
  for (const s of [-1, 1]) {
    p.box(silver, [w, edge, deep], [0, middle + s * (tall + edge) / 2, deep / 2], .002)
    p.box(silver, [edge, tall, deep], [s * (wide + edge) / 2, middle, deep / 2], .002)
  }
  p.add(flat('#d9caa2', .6), new T.PlaneGeometry(wide, tall), [0, middle, .009])
  return p.group()
}

// A thin memo slip, ruled and yellowed, with nothing legible on it.
const memo = () => material('clinic-chart-slip', () => new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide,
  map: texture(64, 96, 23, (c, r, w, h) => {
    c.fillStyle = '#ddd0ab'; c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(120,70,60,.35)'
    for (let y = 18; y < h - 6; y += 11) c.fillRect(5, y, w - 10, 1)
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(110,75,35,${r() * .2})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r()) }
  }) }))

// The slip's foot is caught under the lower moulding; one upper corner has curled away from the sheet.
function slip() {
  const w = .042, h = .058, shape = new T.PlaneGeometry(w, h, 6, 8), at = shape.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w + .5, v = at.getY(i) / h + .5
    at.setZ(i, v * v * (.002 + u * u * u * .011))
  }
  shape.rotateZ(-.09)
  shape.computeVertexNormals()
  const mesh = new T.Mesh(shape, memo())
  mesh.position.set(.168, middle - tall / 2 + h / 2 - .005, .0112)
  return mesh
}

// Soft shade on the wall round the frame, deepest just under it where dust has settled.
const shade = () => material('clinic-chart-shade', () => new T.MeshStandardMaterial({ color: '#171008', roughness: 1,
  transparent: true, depthWrite: false, opacity: .7, polygonOffset: true, polygonOffsetFactor: -2,
  map: texture(128, 192, 29, (c, _, w, h) => {
    c.fillStyle = 'rgba(255,255,255,.085)'
    for (let i = 0; i < 12; i++) c.fillRect(i, i, w - i * 2, h - i * 2)
  }) }))

export function wallChart() {
  const g = new T.Group(), hung = new T.Group()
  if (!b1Part(hung, 'bodychart')) hung.add(standIn())
  hung.add(slip())
  // It leans out from its foot and hangs a shade out of true.
  const lean = new T.Euler(.019, 0, .006), pivot = new T.Vector3(0, foot, 0)
  hung.rotation.copy(lean)
  hung.position.copy(pivot).sub(pivot.clone().applyEuler(lean))
  const onFrame = (x: number, y: number, z: number): XYZ => new T.Vector3(x, y, z).applyEuler(lean).add(hung.position).toArray()

  const p = new Parts(), cord = flat('#6b2a20', .92), iron = flat('#3d3a34', .45, .7), brass = flat('#8d7443', .4, .7)
  for (const s of [-1, 1]) {
    const eye = onFrame(s * .15, top + .004, .007)
    p.add(brass, new T.TorusGeometry(.0045, .0012, 5, 12), eye)
    p.bar(cord, eye, nailAt, .0015, .0015, 6)
    p.ball(cord, [.006, .005, .005], eye, 8)
  }
  // The spare end of the knot falls over the moulding.
  p.cord(cord, [onFrame(.15, top + .006, .008), onFrame(.158, top + .004, deep), onFrame(.163, top - .012, deep + .0025), onFrame(.161, top - .034, deep + .0015)], .0011)
  p.bar(iron, [0, nailAt[1] - .002, 0], [0, nailAt[1], .014], .0022, .0022, 8)
  p.ball(iron, [.009, .009, .004], [0, nailAt[1], .015], 10)
  const hanging = p.group()

  const wall = new T.Mesh(new T.PlaneGeometry(wide + .085, tall + .095), shade())
  wall.position.set(.006, middle - .016, .0012)
  wall.renderOrder = 1
  g.add(wall, hung, hanging)
  g.traverse(o => { if (o instanceof T.Mesh && o !== wall) o.castShadow = o.receiveShadow = true })
  return g
}
