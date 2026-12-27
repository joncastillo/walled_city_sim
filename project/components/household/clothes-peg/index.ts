import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'

// A two-leg spring clothes peg, 76 mm long, wooden or faded plastic. Metres. The origin is where the line passes
// through the jaws; the line runs along local x, the jaws point down and the tails up.
const woods = ['#a88a62', '#94774f', '#b09670', '#85745c']
const plastics = ['#a4483d', '#4f7d66', '#4a688c', '#b59a4a']
const width = .01, notch = .0056

// One leg seen from the end of the line, as [z, y] on the +z side.
function profile(): [number, number][] {
  const points: [number, number][] = [[.0007, -.029], [.0054, -.029], [.0102, -.006], [.0108, .006], [.0092, .011],
    [.0092, .017], [.0112, .02], [.0118, .047], [.0072, .048], [.0022, .018], [.0016, .0085]]
  for (let a = 68; a >= -68; a -= 17) points.push([notch * Math.cos(a * Math.PI / 180), notch * Math.sin(a * Math.PI / 180)])
  points.push([.0008, -.008])
  return points
}

function paint(geometry: T.BufferGeometry, colour: T.Color, shade: (y: number) => number) {
  const at = geometry.attributes.position
  const colours = new Float32Array(at.count * 3)
  const tint = new T.Color()
  for (let i = 0; i < at.count; i++) tint.copy(colour).multiplyScalar(shade(at.getY(i))).toArray(colours, i * 3)
  geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
  geometry.deleteAttribute('uv')
  return geometry
}

function leg(side: number) {
  const shape = new T.Shape(profile().map(([z, y]) => new T.Vector2(side * z, y)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: width - .0012, bevelEnabled: true, bevelSize: .0004,
    bevelThickness: .0006, bevelOffset: -.0004, bevelSegments: 1 })
  geometry.rotateY(-Math.PI / 2)
  geometry.translate(width / 2 - .0006, 0, 0)
  return geometry
}

// The coil round the pivot and the two arms that hook into the grooves of the legs.
function spring() {
  const points: T.Vector3[] = [new T.Vector3(-.0058, .0185, .0098), new T.Vector3(-.0058, .0135, .006)]
  for (let i = 0; i <= 30; i++) {
    const t = i / 30, a = t * Math.PI * 6
    points.push(new T.Vector3(-.0058 + t * .0116, .0135 + .0036 * Math.sin(a), .0036 * Math.cos(a)))
  }
  points.push(new T.Vector3(.0058, .0135, -.006), new T.Vector3(.0058, .0185, -.0098))
  const geometry = new T.TubeGeometry(new T.CatmullRomCurve3(points), 64, .00085, 5).toNonIndexed()
  return paint(geometry, new T.Color('#6f6a60'), y => .9 + Math.sin(y * 900) * .15)
}

const cache = new Map<number, T.BufferGeometry>()
function shape(variant: number) {
  let geometry = cache.get(variant)
  if (!geometry) {
    const plastic = variant >= woods.length
    const colour = new T.Color(plastic ? plastics[variant - woods.length] : woods[variant])
    // Wet jaws darken the wood; sun bleaches the plastic tails.
    const shade = plastic ? (y: number) => y > .025 ? 1.12 : 1 : (y: number) => y < -.012 ? .68 : y > .03 ? 1.05 : .9
    const parts = [paint(leg(1), colour, shade), paint(leg(-1), colour, shade), spring()]
    geometry = mergeGeometries(parts)!
    parts.forEach(part => part.dispose())
    cache.set(variant, geometry)
  }
  return geometry
}

let finish: T.MeshStandardMaterial | undefined

export function clothesPeg(seed: number) {
  const r = random(Math.abs(Math.round(seed * 977)) + 3)
  // Roughly two wooden pegs to one plastic.
  const variant = r() < .66 ? Math.floor(r() * woods.length) : woods.length + Math.floor(r() * plastics.length)
  finish ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 })
  const peg = new T.Mesh(shape(variant), finish)
  peg.rotation.order = 'ZXY'
  return peg
}

// A peg dropped or set down flat: its side rests on the surface at y, turned to the heading.
export function loosePeg(seed: number, x: number, y: number, z: number, heading: number) {
  const peg = clothesPeg(seed)
  peg.position.set(x, y + width / 2 + .0006, z)
  peg.rotation.set(0, heading, Math.PI / 2, 'YXZ')
  return peg
}
