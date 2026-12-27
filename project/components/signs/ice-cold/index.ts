import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { random } from '../../../../engine/objects'

// A small pressed enamel sign for bottled drinks: a steel sheet with a stamped bead and a rolled edge, screwed
// on through washers, chipped to rust, with its own contact shade. .368 by .208 over the roll; the origin is at
// the middle of the surface it is screwed to, its face toward +Z. Leave a hair of clearance behind it.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const WIDE = .36, HIGH = .2, CORNER = .014
const SCREWS = [[-.158, .078, .5], [.158, .078, -.9], [-.158, -.078, 1.9], [.158, -.078, .15]]

// Height of the pressed face above the mounting surface, `inset` in from where the edge starts to roll.
const height = (x: number, y: number, inset: number) =>
  .0042 + .0034 * (1 - (2 * x / WIDE) ** 4) * (1 - (2 * y / HIGH) ** 4) + .0012 * Math.exp(-(((inset - .009) / .0022) ** 2))

// A rounded rectangle, anticlockwise, with the same number of points at every size so that rows join up.
function outline(a: number, b: number, radius: number) {
  const r = Math.max(0, Math.min(radius, a, b)), points: [number, number][] = []
  const corners = [[a - r, b - r], [r - a, b - r], [r - a, r - b], [a - r, r - b]]
  for (let side = 0; side < 4; side++) {
    const [cx, cy] = corners[side], [nx, ny] = corners[(side + 1) % 4]
    for (let i = 0; i <= 6; i++) {
      const at = (side + i / 6) * Math.PI / 2
      points.push([cx + Math.cos(at) * r, cy + Math.sin(at) * r])
    }
    // The straight run on to the next corner.
    const out = (side + 1) * Math.PI / 2, many = side % 2 ? 9 : 16
    for (let i = 1; i < many; i++)
      points.push([cx + (nx - cx) * i / many + Math.cos(out) * r, cy + (ny - cy) * i / many + Math.sin(out) * r])
  }
  points.push(points[0])
  return points
}

// Join rows of points, given from the middle outward.
function loft(rows: [number, number, number][][], uv: (x: number, y: number, along: number, across: number) => [number, number]) {
  const position: number[] = [], coords: number[] = [], index: number[] = [], n = rows[0].length
  rows.forEach((row, j) => row.forEach((p, i) => {
    position.push(...p)
    coords.push(...uv(p[0], p[1], i / (n - 1), j / (rows.length - 1)))
  }))
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + n
    index.push(a, b, b + 1, a, b + 1, a + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function faceSheet() {
  const insets = [HIGH / 2, .075, .052, .032, .019, .014, .012, .0105, .009, .0075, .006, .003, 0]
  return loft(insets.map(d => outline(WIDE / 2 - d, HIGH / 2 - d, CORNER - d).map(([x, y]) => [x, y, height(x, y, d)])),
    (x, y) => [x / WIDE + .5, y / HIGH + .5])
}

// The edge turns over and back almost to the wall.
function rolledEdge() {
  const turn = [[0, 0], [.0018, .0005], [.0032, .0017], [.004, .0031], [.0037, .0042]]
  return loft(turn.map(([out, drop], j) => outline(WIDE / 2 + out, HIGH / 2 + out, CORNER + out)
    .map(([x, y]) => [x, y, j ? .0048 - drop : height(x, y, 0)])), (_x, _y, along, across) => [along, across])
}

// A ragged closed patch.
function blot(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, rx: number, ry: number, colour: string) {
  c.fillStyle = colour
  c.beginPath()
  let reach = 1
  const many = Math.round(Math.min(60, 14 + rx))
  for (let i = 0; i < many; i++) {
    // A slow wander for the outline, with a fine crumble on top of it.
    reach = Math.min(1.35, Math.max(.6, reach + (r() - .5) * .4))
    const a = i / many * Math.PI * 2, far = reach * (.82 + r() * .36)
    c.lineTo(x + Math.cos(a) * rx * far, y + Math.sin(a) * ry * far)
  }
  c.fill()
}

// What years have done to the face: chips to black ground coat and rust, runs below them, dust and scratches.
// The relief pass sinks the chips below the glassy enamel.
function damage(relief: boolean) {
  const map = canvasMap(1080, 600, c => {
    const r = random(4021)
    if (relief) { c.fillStyle = '#c0c0c0'; c.fillRect(0, 0, 1080, 600) }
    else {
      // Grime held behind the stamped bead, heaviest along the bottom, and dust settled on the top.
      for (const [from, to, tone] of [[0, 46, 'rgba(116,100,72,.42)'], [600, 500, 'rgba(58,40,20,.45)']] as const) {
        const band = c.createLinearGradient(0, from, 0, to)
        band.addColorStop(0, tone); band.addColorStop(1, 'rgba(80,60,36,0)')
        c.fillStyle = band
        c.fillRect(0, Math.min(from, to), 1080, Math.abs(to - from))
      }
      for (let i = 0; i < 260; i++) blot(c, r, r() * 1080, r() * 600, .6 + r() * 1.4, .6 + r() * 1.4, `rgba(40,28,16,${.2 + r() * .45})`)
      for (let i = 0; i < 70; i++) {
        const x = r() * 1080, y = 130 + r() * 470
        c.strokeStyle = i % 3 ? 'rgba(236,230,210,.22)' : 'rgba(50,36,22,.28)'
        c.lineWidth = .5 + r()
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 22); c.stroke()
      }
    }
    // Chips at the four screws first, then where bottles and crates have caught the edge.
    const screws = SCREWS.map(([x, y]) => [(x / WIDE + .5) * 1080, (.5 - y / HIGH) * 600, 31])
    const knocks = [[566, 594, 30], [602, 588, 15], [1068, 214, 24], [8, 330, 19], [398, 6, 13], [300, 560, 8], [884, 596, 20], [150, 10, 7]]
    for (const [x, y, size] of [...screws, ...knocks]) {
      if (!relief) {
        // Thin crooked runs of rust, each its own length.
        for (let k = 0; k < 4; k++) {
          let px = x + (r() - .5) * size * 1.3, py = y + size * .5
          const long = 25 + r() ** 2 * 150, wide = 1.5 + r() * 3.5
          for (let s = 0; s < 8; s++) {
            const nx = px + (r() - .5) * 4, ny = py + long / 8
            c.strokeStyle = `rgba(122,62,22,${.5 * (1 - s / 8)})`
            c.lineWidth = wide * (1 - s / 12)
            c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke()
            px = nx; py = ny
          }
        }
        // Rust creeping under the enamel fades out with no edge of its own.
        c.filter = 'blur(6px)'
        blot(c, r, x, y, size * 1.4, size * 1.2, 'rgba(132,74,28,.55)')
        c.filter = 'none'
        // The broken glass shows as a thin pale lip.
        blot(c, r, x, y, size * .98, size * .84, 'rgba(214,200,170,.7)')
      }
      blot(c, r, x, y, size * .84, size * .72, relief ? '#606060' : '#2b1c14')
      blot(c, r, x + size * .1, y + size * .08, size * .58, size * .48, relief ? '#4c4c4c' : '#6a371a')
      if (!relief) for (let i = 0; i < size * 5; i++) {
        const a = r() * 6.3, d = Math.sqrt(r()) * size * .7
        c.fillStyle = ['#8d4c20', '#3a2012', '#a8652c', '#54301a'][i % 4]
        c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * .85, .8 + r() * 2, .8 + r() * 2)
      }
    }
  }, false)
  if (relief) map.colorSpace = T.NoColorSpace
  return map
}

// The rolled edge takes the knocks: red enamel worn through to ground coat and rust along its crest.
function edgePaint() {
  return canvasMap(2048, 64, c => {
    const r = random(7753)
    c.fillStyle = '#8e2a1e'
    c.fillRect(0, 0, 2048, 64)
    for (let i = 0; i < 150; i++) {
      const x = r() * 2048, y = 22 + r() * 24, long = 2 + r() ** 3 * 34, deep = 5 + r() * 20
      blot(c, r, x, y, long * 1.5, deep * 1.2, 'rgba(120,62,26,.65)')
      blot(c, r, x, y, long * .8, deep * .8, '#2b1b12')
      if (i % 3 === 0) blot(c, r, x, y, long * .55, deep * .5, '#70401f')
    }
  }, false)
}

// Contact shade, deepest just under the lower edge since the light comes from above.
const DROP = .009, SPREAD = .03
function shadeMap() {
  const w = WIDE + SPREAD * 2, h = HIGH + SPREAD * 2, scale = 1024
  return canvasMap(Math.round(w * scale), Math.round(h * scale), c => {
    for (const [blur, grow, drop, alpha] of [[13, .004, DROP, .5], [4, .004, .003, .55]] as const) {
      c.filter = `blur(${blur}px)`
      c.fillStyle = `rgba(0,0,0,${alpha})`
      c.beginPath()
      // The plane itself hangs DROP low, so the plate's own middle sits that far above the canvas middle.
      c.roundRect((SPREAD - grow) * scale, (SPREAD - grow - DROP + drop) * scale, (WIDE + grow * 2) * scale, (HIGH + grow * 2) * scale, CORNER * scale)
      c.fill()
    }
  }, false)
}

type Parts = { face: T.Material, chips: T.Material, edge: T.Material, shade: T.Material, washer: T.Material, screw: T.Material, slot: T.Material }
let made: Parts | undefined
function materials(): Parts {
  if (made) return made
  const plate = bakedMap(maps, 'ice-cold-plate', true)
  return made = {
    face: glossy({ map: plate, emissive: '#ffffff', emissiveMap: plate, emissiveIntensity: .07, shininess: 90, specular: '#6a645a' }, .08),
    chips: new T.MeshPhongMaterial({ map: damage(false), bumpMap: damage(true), bumpScale: .9, shininess: 6, specular: '#141210',
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    edge: glossy({ map: edgePaint(), shininess: 60 }, .08),
    shade: new T.MeshBasicMaterial({ map: shadeMap(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    washer: new T.MeshPhongMaterial({ color: '#6c5636', shininess: 35, specular: '#6a5a40' }),
    screw: new T.MeshPhongMaterial({ color: '#77695a', shininess: 45, specular: '#8a8070' }),
    slot: new T.MeshLambertMaterial({ color: '#1d130b' }),
  }
}

export function iceColdSign() {
  const g = new T.Group(), m = materials()
  const add = (geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  add(new T.PlaneGeometry(WIDE + SPREAD * 2, HIGH + SPREAD * 2), m.shade, 0, -DROP, .0002)
  const sheet = faceSheet()
  add(sheet, m.face)
  add(sheet, m.chips, 0, 0, .0003)
  add(rolledEdge(), m.edge)
  // Each half of a screw head, so the slot between them is a real groove.
  const half = new T.Shape()
  half.absarc(0, 0, .0044, .12, Math.PI - .12, false)
  const head = new T.ExtrudeGeometry(half, { depth: .0007, bevelEnabled: true, bevelThickness: .0007, bevelSize: .0005, bevelOffset: -.0005, bevelSegments: 2, curveSegments: 8 })
  const washer = new T.CylinderGeometry(.0068, .0074, .0012, 24).rotateX(Math.PI / 2)
  const floor = new T.CircleGeometry(.0038, 12)
  for (const [x, y, turn] of SCREWS) {
    const z = height(x, y, Math.min(WIDE / 2 - Math.abs(x), HIGH / 2 - Math.abs(y)))
    add(washer, m.washer, x, y, z + .0007)
    add(floor, m.slot, x, y, z + .0015)
    for (const side of [0, Math.PI]) add(head, m.screw, x, y, z + .002).rotation.z = turn + side
  }
  return g
}
