// A screwed-down brass angle on the front edge of a step: ribbed top, rolled arris and a short lip over the riser,
// rubbed bright where feet fall and browned elsewhere. Make and wear are inferred. Metres. In its own frame it runs
// along X about the origin, the front face at z = 0 facing +Z, its flat top at y = 0.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

export type Nosing = {
  long: number
  seed: number
  // Where feet land, along X from the middle.
  trod?: number
  // How far the flat top stands above the step it is screwed to.
  seat?: number
}

const deep = .044, thick = .003, drop = .02, round = .005, rib = .0013
// The section as [z, y, ribbed], running up the face, back over the top and returning underneath.
const section: [number, number, boolean?][] = [[0, -drop]]
for (let i = 0; i <= 3; i++) {
  const a = i / 3 * Math.PI / 2
  section.push([-round + round * Math.cos(a), -round + round * Math.sin(a)])
}
// Two ribs in front of the screws and two behind.
for (const z of [-.007, -.0115, -.031, -.036]) section.push([z, 0], [z - .0006, rib, true], [z - .0019, rib, true], [z - .0025, 0])
section.push([-deep, 0], [-deep, -thick], [-thick, -thick], [-thick, -drop])

const bright = new T.Color('#d2ae62'), dull = new T.Color('#80632f'), tarnish = new T.Color('#3d2f1b'),
  green = new T.Color('#4d6450'), black = new T.Color('#17130d')

let finishes: { brass: T.Material, dirt: T.Material } | undefined
function materials() {
  if (finishes) return finishes
  // Fine scratches, mostly running the way soles drag, and pits.
  const map = canvasMap(1024, 64, c => {
    const r = random(4127)
    c.fillStyle = '#e8e4dc'
    c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 700; i++) {
      const x = r() * 1024, y = r() * 64
      c.strokeStyle = r() < .5 ? '#fffdf299' : '#5c4a3077'
      c.lineWidth = .5 + r() * .8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 8, y + 3 + r() * 16); c.stroke()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = '#37291888'
      c.fillRect(r() * 1024, r() * 64, 1 + r() * 2, 1 + r())
    }
  })
  return finishes = {
    brass: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .25, vertexColors: true, roughness: .4, metalness: .55 }),
    dirt: new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }),
  }
}

// Gives a shape one colour, so that it merges with the rest.
function tinted(shape: T.BufferGeometry, colour: T.Color) {
  const flat = shape.index ? shape.toNonIndexed() : shape
  const values = new Float32Array(flat.attributes.position.count * 3)
  for (let i = 0; i < values.length; i += 3) colour.toArray(values, i)
  flat.setAttribute('color', new T.BufferAttribute(values, 3))
  return flat
}

function strip({ long, seed, trod = 0, seat = .0015 }: Nosing) {
  const r = random(seed), brass: T.BufferGeometry[] = [], dirt: T.BufferGeometry[] = []
  const stations = Math.ceil(long / (tier === 'low' ? .03 : .012)), half = long / 2
  const phase = r() * 40, liftedEnd = r() < .5 ? -1 : 1, lift = r() < .4 ? .0012 + r() * .0012 : 0
  const dentAt = trod + (r() - .5) * .3
  const feet = (x: number) => Math.exp(-(((x - trod) / .2) ** 2))
  const blot = (x: number, k: number) => .5 + .25 * Math.sin(x * 31 + phase + k) + .25 * Math.sin(x * 83 + phase * 3 + k * 2.3)
  // Height of the metal at x: one end has sprung on some steps, and a knock has dented the arris.
  const bend = (x: number, z: number) => lift * Math.max(0, (x * liftedEnd / half - .6) / .4) ** 2
    - (z > -.008 ? .0016 * Math.max(0, 1 - Math.abs(x - dentAt) / .022) : 0)
  const at = (i: number, j: number) => {
    const x = -half + long * i / stations, [z, y, ribbed] = section[j]
    return [x, y + bend(x, z) - (ribbed ? rib * .75 * feet(x) : 0), z]
  }
  const colour = (x: number, j: number) => {
    const [z, y, ribbed] = section[j], walked = feet(x), end = Math.abs(x) / half
    const c = dull.clone().lerp(tarnish, T.MathUtils.smoothstep(blot(x, z * 200), .45, .8))
    // Soles polish the arris and the crowns of the ribs; the grooves between stay dark.
    if (ribbed || (z > -round - .001 && y > -round - .001)) c.lerp(bright, Math.min(1, walked * 1.1 + blot(x, 5) * .2))
    else if (y > -thick && z < -round) c.lerp(black, .25 + .2 * blot(x, 9)).lerp(dull, walked * .4)
    if (end > .8) c.lerp(green, (end - .8) * 3 * T.MathUtils.smoothstep(blot(x, 17), .4, .75))
    if (y < -round) c.lerp(black, T.MathUtils.smoothstep(blot(x * 2.3, 2), .5, .85) * .6)
    return c
  }
  // Each face of the section has its own vertices, so the grooves keep hard edges.
  for (let j = 0; j < section.length; j++) {
    const next = (j + 1) % section.length
    const position: number[] = [], colours: number[] = [], uv: number[] = []
    for (let i = 0; i < stations; i++) {
      for (const [di, k] of [[0, j], [1, j], [0, next], [1, j], [1, next], [0, next]]) {
        const p = at(i + di, k)
        position.push(...p)
        colours.push(...colour(p[0], k).toArray())
        uv.push((i + di) / stations * long / .9 + phase, k / section.length)
      }
    }
    const face = new T.BufferGeometry()
    face.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    face.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    face.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    face.computeVertexNormals()
    brass.push(face)
  }
  // The two sawn ends.
  const outline = section.map(([z, y]) => new T.Vector2(z, y))
  const triangles = T.ShapeUtils.triangulateShape(outline, [])
  for (const [i, way] of [[0, -1], [stations, 1]]) {
    const position: number[] = []
    for (const triangle of triangles) {
      const [a, b, c] = triangle.map(j => new T.Vector3(...at(i, j)))
      const out = b.clone().sub(a).cross(c.clone().sub(a)).x * way > 0
      for (const p of out ? [a, b, c] : [a, c, b]) position.push(p.x, p.y, p.z)
    }
    const cap = new T.BufferGeometry()
    cap.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    cap.computeVertexNormals()
    cap.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(position.length / 3 * 2), 2))
    brass.push(tinted(cap, tarnish))
  }
  // Countersunk screws along the flat between the ribs. One has now and then worked out and left its hole.
  const spaces = Math.max(2, Math.round((long - .05) / .27))
  for (let k = 0; k <= spaces; k++) {
    const x = -half + .025 + (long - .05) * k / spaces + (r() - .5) * .012, z = -.0225 + (r() - .5) * .002
    const y = bend(x, z), gone = r() < .07
    const ring = new T.CircleGeometry(.0068, 14).rotateX(-Math.PI / 2).translate(x, y + .00015, z)
    brass.push(tinted(ring, tarnish.clone().lerp(green, r() * .6)))
    if (gone) {
      dirt.push(tinted(new T.CircleGeometry(.0028, 10).rotateX(-Math.PI / 2).translate(x, y + .0003, z), black))
      continue
    }
    const head = new T.CylinderGeometry(.0042, .0048, .0011, 14).translate(x, y + .0006, z)
    brass.push(tinted(head, dull.clone().lerp(bright, feet(x) * r())))
    const slot = new T.BoxGeometry(.0074, .00025, .0011).rotateY(r() * Math.PI).translate(x, y + .00122, z)
    dirt.push(tinted(slot, black))
  }
  // Black dirt packed against the back edge, thickest where no sole reaches.
  const crust: number[] = [], y = .0003 - seat
  for (let x = -half; x < half - .001; x += .018) {
    const to = Math.min(half, x + .018), back = -deep - .002 - r() * .008 * (1 - feet(x) * .8)
    crust.push(x, y, -deep + .001, to, y, -deep + .001, x, y, back, to, y, -deep + .001, to, y, back, x, y, back)
  }
  const line = new T.BufferGeometry()
  line.setAttribute('position', new T.Float32BufferAttribute(crust, 3))
  line.computeVertexNormals()
  line.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(crust.length / 3 * 2), 2))
  dirt.push(tinted(line, new T.Color('#221d14')))
  return { brass, dirt }
}

/** One mesh of brass and one of dirt for a whole set of steps. Each nosing is placed by its front middle and yaw. */
export function brassNosings(steps: (Nosing & { at: [number, number, number], yaw: number })[]) {
  const brass: T.BufferGeometry[] = [], dirt: T.BufferGeometry[] = []
  for (const step of steps) {
    const made = strip(step), place = new T.Matrix4().makeRotationY(step.yaw).setPosition(...step.at)
    for (const shape of made.brass) brass.push(shape.applyMatrix4(place))
    for (const shape of made.dirt) dirt.push(shape.applyMatrix4(place))
  }
  const finish = materials(), group = new T.Group()
  for (const [shapes, material] of [[brass, finish.brass], [dirt, finish.dirt]] as const) {
    // Only the brass is mapped, and both lists merge without an index.
    const mesh = new T.Mesh(mergeGeometries(shapes.map(s => {
      if (s.index) s = s.toNonIndexed()
      if (!s.attributes.uv) s.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(s.attributes.position.count * 2), 2))
      return s
    })), material)
    mesh.receiveShadow = true
    mesh.userData.excludeFromBake = true
    group.add(mesh)
  }
  return group
}
