import * as T from 'three'
import { brass } from '../../../materials/brass'

// Cast brass tap fittings, in metres. Preview: ?area=lane, the washstand and the standpipe.
type XYZ = [number, number, number]

function piece(p: T.Object3D, geometry: T.BufferGeometry, at: XYZ) {
  const m = new T.Mesh(geometry, brass())
  m.position.set(...at)
  p.add(m)
  return m
}
// A turned part: [radius, height] pairs from the bottom up.
export function turned(p: T.Object3D, at: XYZ, profile: [number, number][], sides = 28) {
  return piece(p, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides), at)
}
// A six sided union nut with its corners knocked off.
export function nut(p: T.Object3D, at: XYZ, radius: number, height: number) {
  const h = height / 2
  return turned(p, at, [[0, -h], [radius * .86, -h], [radius, -h * .66], [radius, h * .66], [radius * .86, h], [0, h]], 6)
}
function tube(p: T.Object3D, points: XYZ[], radius: number) {
  const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)), false, 'centripetal')
  return piece(p, new T.TubeGeometry(path, 48, radius, 20), [0, 0, 0])
}

// A deck mounted swan neck over a basin. The mouth is 0.226 m toward -x from the pillar and 0.089 m above the deck.
export function swanTap(p: T.Object3D, [x, y, z]: XYZ) {
  turned(p, [x, y, z], [[0, 0], [.046, 0], [.047, .006], [.042, .013], [.031, .018], [.028, .03], [0, .03]])
  nut(p, [x, y + .041, z], .033, .024)
  turned(p, [x, y, z], [[.022, .05], [.022, .1], [.026, .104], [.022, .11], [.022, .13]])
  turned(p, [x, y, z], [[.022, .128], [.031, .136], [.031, .158], [.022, .168], [.015, .172], [.015, .19], [0, .19]])
  nut(p, [x, y + .112, z], .027, .016)
  tube(p, [[x - .012, y + .12, z], [x - .048, y + .151, z], [x - .13, y + .158, z],
    [x - .2, y + .137, z], [x - .226, y + .104, z]], .0135)
  turned(p, [x - .226, y + .089, z], [[.0125, 0], [.019, 0], [.02, .004], [.016, .007], [.018, .02], [.0135, .024]], 24)
}

let scale: T.MeshStandardMaterial | undefined, hemp: T.MeshStandardMaterial | undefined, verdigris: T.MeshStandardMaterial | undefined
let weathered: T.MeshStandardMaterial | undefined

// A screw-down brass bib cock on a pipe end. [x, y, z] is the body under the spindle; the pipe arrives from +z, the
// nose turns down 0.07 toward -z with its mouth 0.085 below, and the spindle stands 0.075 above for crossHead() at +0.089.
export function bibCock(p: T.Object3D, [x, y, z]: XYZ) {
  scale ??= new T.MeshStandardMaterial({ color: '#b9b4a2', roughness: .95 })
  hemp ??= new T.MeshStandardMaterial({ color: '#6f6046', roughness: 1 })
  verdigris ??= new T.MeshStandardMaterial({ color: '#46604c', roughness: .85, metalness: .15 })
  // Out of doors the body is dull and browned; only the handle, gripped daily, stays bright.
  if (!weathered) { weathered = brass().clone(); weathered.color.set('#b7a58c'); weathered.roughness = .52 }
  const from = p.children.length
  const along = (mesh: T.Mesh) => { mesh.rotation.x = -Math.PI / 2; return mesh }
  const ring = (at: XYZ, radius: number, thick: number, material: T.Material, flat = true) => {
    const m = new T.Mesh(new T.TorusGeometry(radius, thick, 8, 28), material)
    m.position.set(...at)
    if (flat) m.rotation.x = Math.PI / 2
    p.add(m)
    return m
  }
  // The body swells round the valve seat, between the threaded tail and the nose.
  along(turned(p, [x, y, z], [[0, -.052], [.017, -.052], [.017, -.034], [.02, -.03], [.02, -.022], [.026, -.012],
    [.029, .002], [.026, .016], [.019, .024], [.0165, .03], [0, .03]]))
  along(nut(p, [x, y, z + .037], .027, .014))
  // Hemp left showing where the tail was wound into the socket.
  for (let i = 0; i < 4; i++) ring([x, y, z + .046 + i * .0028], .0172, .0016, hemp, false).rotation.z = i
  tube(p, [[x, y, z - .022], [x, y - .002, z - .043], [x, y - .018, z - .062], [x, y - .044, z - .07], [x, y - .074, z - .07]], .0145)
  // The mouth: a reeded lip with lime crusted round its edge.
  turned(p, [x, y - .085, z - .07], [[.0105, 0], [.0172, 0], [.018, .003], [.0162, .005], [.0178, .008], [.0145, .013]], 28)
  ring([x, y - .0845, z - .07], .0135, .0022, scale)
  // Bonnet, gland nut and spindle. Green salts creep from under the gland where it weeps.
  turned(p, [x, y, z], [[0, .018], [.02, .018], [.022, .027], [.017, .032], [.0145, .045], [0, .045]])
  nut(p, [x, y + .03, z], .0235, .012)
  nut(p, [x, y + .052, z], .0165, .015)
  ring([x, y + .0455, z], .0135, .0022, verdigris)
  ring([x, y + .0245, z], .0208, .0018, verdigris)
  turned(p, [x, y, z], [[.0068, .058], [.0068, .068], [.0092, .07], [.0092, .074], [.0075, .076]], 16)
  for (const part of p.children.slice(from)) if (part instanceof T.Mesh && part.material === brass()) part.material = weathered
}

// The cross head: four turned spokes on a domed boss, spanning about 0.11 m.
export function crossHead(p: T.Object3D) {
  turned(p, [0, 0, 0], [[0, -.016], [.009, -.016], [.009, -.007], [.017, -.006], [.018, .004], [.012, .011], [.006, .013], [0, .014]], 24)
  for (let i = 0; i < 4; i++) {
    const spoke = new T.Group()
    spoke.rotation.y = i * Math.PI / 2
    p.add(spoke)
    const arm = turned(spoke, [0, 0, 0], [[.0075, .012], [.0052, .026], [.0062, .038], [.0105, .045], [.0115, .051], [.0085, .056], [0, .058]], 16)
    arm.rotation.z = -Math.PI / 2
  }
}
