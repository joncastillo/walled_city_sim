import * as T from 'three'
import { fitDial } from './inset-dial'

// Close-up parts for a dial set that is seen from arm's length: a clear finger wheel, a hooked finger stop,
// a waisted handset and forked cradle rests. Same outer size as the plain parts.

let clear: T.Material, rim: T.Material
function acrylic() {
  clear ??= new T.MeshStandardMaterial({ color: '#e4e6dc', roughness: .05, metalness: .1, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 1.6 })
  // Cut edges gather light and show more than the faces; years of fingers have yellowed them.
  rim ??= new T.MeshStandardMaterial({ color: '#cfcab2', roughness: .18, metalness: .15, transparent: true, opacity: .62, depthWrite: false })
  return { clear, rim }
}

const spot = (i: number) => {
  const a = .35 + i * .5
  return [-Math.cos(a) * .049, Math.sin(a) * .049] as const
}

// Built in the dial's own frame: the number card lies at y .0068, the caller stands towards -z.
export function clearDial(face: T.Group, card: T.Material, chrome: T.Material, body: T.Material, inset = false) {
  const { clear, rim } = acrylic()
  const add = (geometry: T.BufferGeometry, material: T.Material | T.Material[], y = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.y = y
    face.add(mesh)
    return mesh
  }
  const ring = (radius: number, tube: number, y: number, material: T.Material, x = 0, z = 0) =>
    add(new T.TorusGeometry(radius, tube, 8, radius > .03 ? 56 : 24).rotateX(Math.PI / 2), material, y).position.set(x, y, z)
  const edge = inset ? fitDial(face, card, chrome, body, clear) : null
  if (!edge) {
    add(new T.CylinderGeometry(.07, .071, .006, 56), body, .003)
    add(new T.CircleGeometry(.067, 56).rotateX(-Math.PI / 2), card, .0068)
    ring(.0685, .0022, .0068, chrome)
  }
  const wheel = new T.Shape().absarc(0, 0, .064, 0, Math.PI * 2, false)
  wheel.holes.push(new T.Path().absarc(0, 0, .033, 0, Math.PI * 2, true))
  for (let i = 0; i < 10; i++) {
    const [x, z] = spot(i)
    // The shape's y turns into -z when it is laid flat.
    wheel.holes.push(new T.Path().absarc(x, -z, .0105, 0, Math.PI * 2, true))
    if (!edge) ring(.0106, .0008, .0147, rim, x, z)
  }
  const plate = new T.ExtrudeGeometry(wheel, {
    depth: .004, bevelEnabled: true, bevelSize: .001, bevelThickness: .0012, bevelOffset: -.001, curveSegments: 32,
  }).rotateX(-Math.PI / 2)
  // ExtrudeGeometry groups the faces separately from the cut walls and their polished bevels.
  add(plate, edge ? [clear, edge] : clear, .0095)
  if (!edge) {
    ring(.0636, .0009, .0142, rim)
    // The number label sits in its own chrome ring under a shallow clear button.
    ring(.0322, .0014, .0105, chrome)
    add(new T.SphereGeometry(.09, 40, 6, 0, Math.PI * 2, 0, Math.asin(.031 / .09)), clear, .0125 - Math.sqrt(.09 ** 2 - .031 ** 2))
  }
  // A folded steel stop. Its lower tab turns in towards the bezel, clear of the rotating wheel.
  const strip = new T.Shape()
  strip.moveTo(.0708, .003)
  strip.lineTo(.0735, .003)
  strip.quadraticCurveTo(.076, .003, .076, .0055)
  strip.lineTo(.076, .017)
  strip.quadraticCurveTo(.076, .022, .071, .022)
  strip.lineTo(.046, .021)
  strip.quadraticCurveTo(.042, .021, .042, .017)
  strip.lineTo(.0435, .017)
  strip.quadraticCurveTo(.0435, .0195, .046, .0195)
  strip.lineTo(.071, .0205)
  strip.quadraticCurveTo(.0745, .0205, .0745, .017)
  strip.lineTo(.0745, .0055)
  strip.quadraticCurveTo(.0745, .0045, .0735, .0045)
  strip.lineTo(.0708, .0045)
  strip.closePath()
  const stop = new T.ExtrudeGeometry(strip, {
    depth: .007, bevelSize: .0003, bevelOffset: -.0003, bevelThickness: .0003, bevelSegments: 2, curveSegments: 5,
  })
  add(stop.translate(0, 0, -.0035).rotateY(5 * Math.PI / 6), chrome)
}

// A handle waisted in the middle that swells into the two cups, a little broader than it is deep.
export function handsetGrip() {
  const path = new T.CatmullRomCurve3([[-.101, .128], [-.095, .148], [-.068, .158], [0, .1625], [.068, .158], [.095, .148], [.101, .128]]
    .map(([x, y]) => new T.Vector3(x, y, .066)))
  const along = 64, around = 24, geometry = new T.TubeGeometry(path, along, 1, around)
  const at = geometry.attributes.position, normal = geometry.attributes.normal
  for (let i = 0; i <= along; i++) {
    const u = i / along, mid = path.getPointAt(u)
    const radius = .0152 + .0062 * T.MathUtils.smoothstep(Math.abs(u - .5) * 2, .4, .92)
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j
      at.setXYZ(k, mid.x + normal.getX(k) * radius, mid.y + normal.getY(k) * radius, mid.z + normal.getZ(k) * radius * 1.12)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}

// One forked rest, centred on x 0 and z 0: the handle lies in the notch at y .1435.
export function cradleFork() {
  const s = new T.Shape()
  s.moveTo(-.025, .108)
  s.lineTo(-.027, .151)
  s.quadraticCurveTo(-.027, .16, -.0225, .16)
  s.quadraticCurveTo(-.0185, .16, -.0182, .153)
  s.quadraticCurveTo(-.017, .1435, 0, .1435)
  s.quadraticCurveTo(.017, .1435, .0182, .153)
  s.quadraticCurveTo(.0185, .16, .0225, .16)
  s.quadraticCurveTo(.027, .16, .027, .151)
  s.lineTo(.025, .108)
  const geometry = new T.ExtrudeGeometry(s, { depth: .011, bevelEnabled: true, bevelSize: .0025, bevelThickness: .0025, bevelOffset: -.0025, bevelSegments: 3, curveSegments: 10 })
  // Extrusions map one metre to one tile; bring the plastic's specks to the scale they have on the body.
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 5)
  return geometry
    .translate(0, 0, -.0055).rotateY(Math.PI / 2)
}
