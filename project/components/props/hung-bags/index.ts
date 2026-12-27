import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// A wad of new plastic carrier bags of the vest kind, pushed by their handle ends onto a nail, as a shopkeeper
// keeps them to hand. The origin is on the wall face under the nail's head; the wall is behind (-Z) and the bags
// hang down to about -0.44 m, 0.28 m wide and 5 cm proud. The bag's cut and size are inferred: no photograph
// of this wad is on record.

const HALF_HEM = .132, HALF_ARM = .104, ARMPIT = .66, TOP = .014
const step = (from: number, to: number, x: number) => T.MathUtils.smoothstep(x, from, to)

type Layer = { long: number, wide: number, slide: number, turn: number, front: number, phase: number }

// Every layer lies on this one surface, so that no bag cuts through the one behind: pleats that fan out from the
// nail, small cross creases, and a belly where the film falls slack.
function surface(x: number, y: number) {
  const out = Math.hypot(x, y), angle = Math.atan2(x, .03 - y)
  const pleat = Math.sin(angle * 15 + .7) * .0055 + Math.sin(angle * 34 + 2.3 + y * 9) * .002
  const crease = Math.sin(y * 83 + x * 37) * Math.sin(x * 61 - y * 29 + 1.4) * .0015
  return .014 + (pleat + crease) * step(.03, .15, out) + .006 * step(.08, .32, out)
}

// One bag as a single sheet: the body to the armpits, then the two handles parting round the U of the neck.
// The rows share their vertices, so the light runs on across the whole bag.
function bagGeometry(layer: number, bag: Layer) {
  const half = tier === 'low' ? 10 : 18, cols = half * 2
  const bodyRows = tier === 'low' ? 14 : 28, handleRows = tier === 'low' ? 10 : 20
  const position: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  const armpit = -(1 - ARMPIT) * bag.long, sin = Math.sin(bag.turn), cos = Math.cos(bag.turn)

  // `side` is which handle a vertex belongs to; `rise` runs from the armpit (0) to the handle's end (1).
  const vertex = (px: number, py: number, u: number, v: number, side: number, rise: number, edge: number) => {
    const x = px * cos - py * sin + bag.slide * step(0, .12, -py), y = px * sin + py * cos
    // The handle ends press together on the nail; one handle of each bag lies over the other there.
    const gap = T.MathUtils.lerp(.0031, .002, rise)
    let z = surface(x, y) + layer * gap + Math.max(0, side) * step(.3, .8, rise) * .001
    // The front bag's loose corner has curled away from the rest.
    z += bag.front * .014 * step(.2, 1, u) * (1 - step(0, .26, v)) ** 2
    position.push(x, y, z)
    uv.push((u + 1) / 2, v)
    // Layers differ a little in shade, and thin film shows paler at a cut edge.
    const tone = .9 + .05 * ((layer * 7) % 3), pale = .22 * edge
    colour.push(tone + pale, tone + pale * 1.6, tone + pale * 1.4)
  }

  // Body, hem row first.
  for (let j = 0; j <= bodyRows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / half - 1, t = j / bodyRows, v = t * ARMPIT
    const width = T.MathUtils.lerp(HALF_HEM, HALF_ARM, t ** 1.6) * bag.wide
    const hang = T.MathUtils.lerp(-bag.long, armpit, t)
    // The hem is pressed straight but hangs a little unevenly, and the neck dips between the handles.
    const wave = (1 - t) ** 3 * (Math.sin(u * 4 + bag.phase) * .0045 + Math.abs(u) ** 3 * .007)
    const dip = t ** 6 * .012 * Math.max(0, 1 - (u / .4) ** 2)
    vertex(u * width, hang + wave - dip, u, v, 0, 0, Math.max(step(.88, 1, Math.abs(u)), step(.012, 0, v)))
  }
  const row = cols + 1
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, d, a, d, c)
  for (let j = 0; j < bodyRows; j++) for (let i = 0; i < cols; i++) {
    const a = j * row + i
    quad(a, a + 1, a + row, a + row + 1)
  }

  const shoulders = bodyRows * row
  for (const side of [-1, 1]) {
    // The handle's columns of the armpit row, then its own rows up to the end.
    const first = side < 0 ? 0 : half, base = position.length / 3
    for (let j = 1; j <= handleRows; j++) {
      const rise = (j / handleRows) ** 1.5
      // Outer edge draws in to the nail; the inner one opens into the neck and closes again above it.
      const outer = HALF_ARM * bag.wide * (1 - rise) ** .9 + .017 * rise ** .6
      const inner = .052 * Math.sqrt(1 - (1 - rise) ** 2) * (1 - step(.3, .97, rise)) - .006 * step(.7, 1, rise)
      for (let i = 0; i <= half; i++) {
        const across = side < 0 ? 1 - i / half : i / half
        const px = side * T.MathUtils.lerp(inner, outer, across)
        const py = T.MathUtils.lerp(armpit, TOP, rise) - (1 - rise) ** 6 * .012 * Math.max(0, 1 - (px / (HALF_ARM * .4)) ** 2)
          // Rounded corners on the welded end.
          - step(.85, 1, rise) * (across * 2 - 1) ** 4 * .006
        // The strap is a narrow tuck of film: it rounds over toward both edges.
        const u = (i + first) / half - 1
        vertex(px, py, u, ARMPIT + rise * (1 - ARMPIT), side, rise, step(.8, 1, Math.abs(across * 2 - 1)) * step(.08, .25, rise))
      }
    }
    for (let j = 0; j < handleRows; j++) for (let i = 0; i < half; i++) {
      const under = j ? base + (j - 1) * (half + 1) + i : shoulders + first + i
      const over = base + j * (half + 1) + i
      quad(under, under + 1, over, over + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

let film: T.MeshStandardMaterial | undefined, rust: T.MeshStandardMaterial | undefined

function filmMaterial() {
  if (film) return film
  const r = random(4177), w = 512, h = 768
  // Canvas rows run down from the handle ends; `at` is the height up the bag, 0 at the hem.
  const at = (v: number) => (1 - v) * h
  const band = (c: CanvasRenderingContext2D, ink: string, x: number, v: number, wide: number, high: number) => {
    c.fillStyle = ink
    c.fillRect(x, at(v) - high / 2, wide, high)
  }
  // The side gussets are folded in, so the film is four deep there, and the hem and handle ends are welded shut.
  const colour = canvasMap(w, h, c => {
    c.fillStyle = '#ece8e8'
    c.fillRect(0, 0, w, h)
    for (const x of [0, w * .84]) band(c, 'rgba(50,0,0,.17)', x, ARMPIT / 2, w * .16, h * ARMPIT)
    for (const x of [w * .16, w * .84 - 3]) band(c, 'rgba(255,255,255,.75)', x, ARMPIT / 2, 3, h * ARMPIT)
    band(c, 'rgba(40,0,0,.2)', 0, .035, w, 7)
    band(c, 'rgba(255,255,255,.6)', 0, .025, w, 2)
    band(c, 'rgba(40,0,0,.3)', 0, .975, w, 9)
  })
  // Thin film crinkles into small flat facets with soft edges, not into scratches. The pack was pressed folded.
  const relief = canvasMap(w, h, c => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, w, h)
    c.filter = 'blur(1.6px)'
    for (let i = 0; i < 1100; i++) {
      const x = r() * w, y = r() * h, size = 7 + r() ** 2 * 34, turn = r() * 6
      c.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)'
      c.beginPath()
      for (let k = 0; k < 3; k++) {
        const a = turn + k * 2.1 + r() * .8
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * size * .6, y + Math.sin(a) * size * 1.7)
      }
      c.fill()
    }
    // Each pressed fold is a ridge with its hollow below, wandering a little where the film has since slackened.
    for (const v of [.23, .46]) for (const [ink, drop] of [['rgba(255,255,255,.4)', 0], ['rgba(0,0,0,.3)', 5]] as const) {
      c.strokeStyle = ink
      c.lineWidth = 4
      c.beginPath()
      for (let x = 0; x <= w; x += 32) c.lineTo(x, at(v) + drop + Math.sin(x * .021 + v * 19) * 5 + Math.sin(x * .09 + v * 7) * 2)
      c.stroke()
    }
    // Slack wrinkles run down from the neck and the shoulders.
    c.lineCap = 'round'
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = at(ARMPIT) + r() * h * .45, lean = (x / w - .5) * 70 + (r() - .5) * 30, long = 40 + r() * 130
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.22)'
      c.lineWidth = 3 + r() * 7
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + lean * .3, y + long * .5, x + lean, y + long)
      c.stroke()
    }
    for (const x of [w * .16, w * .84]) band(c, '#e0e0e0', x, ARMPIT / 2, 4, h * ARMPIT)
    for (const v of [.035, .975]) band(c, '#484848', 0, v, w, 6)
  })
  relief.colorSpace = T.NoColorSpace
  film = new T.MeshStandardMaterial({
    color: '#b4221a', map: colour, emissive: '#ad2119', emissiveIntensity: .03, roughness: .38, bumpMap: relief, bumpScale: 2.6,
    side: T.DoubleSide, vertexColors: true,
  })
  return film
}

// A wire nail, browned with rust, its flat head holding the wad on.
function nail() {
  if (!rust) {
    const r = random(907)
    rust = new T.MeshStandardMaterial({
      metalness: .55, roughness: .55, map: canvasMap(64, 64, c => {
        c.fillStyle = '#8b8378'
        c.fillRect(0, 0, 64, 64)
        for (let i = 0; i < 220; i++) {
          c.fillStyle = ['#6e3f22', '#8a5530', '#4a3527', '#a09a90'][i % 4]
          c.fillRect(r() * 64, r() * 64, 1 + r() * 4, 1 + r() * 3)
        }
      }),
    })
  }
  const from = new T.Vector3(0, -.002, -.008), to = new T.Vector3(0, .004, .056)
  const along = to.clone().sub(from), up = new T.Vector3(0, 1, 0)
  const turn = new T.Quaternion().setFromUnitVectors(up, along.clone().normalize())
  const shaft = new T.CylinderGeometry(.0021, .0021, along.length(), 10)
  shaft.applyQuaternion(turn).translate(...from.clone().add(to).multiplyScalar(.5).toArray())
  const head = new T.CylinderGeometry(.0055, .0048, .0018, 18)
  head.applyQuaternion(turn).translate(...to.toArray())
  return new T.Mesh(mergeGeometries([shaft, head]), rust)
}

let cast: T.MeshBasicMaterial | undefined

// The soft shade the wad casts on the wall, a little below and beside it.
function shade(long: number) {
  cast ??= new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: canvasMap(128, 192, c => {
      c.filter = 'blur(9px)'
      c.fillStyle = 'rgba(0,0,0,.5)'
      c.beginPath()
      c.moveTo(60, 20)
      c.lineTo(68, 20)
      c.quadraticCurveTo(80, 58, 100, 70)
      c.lineTo(108, 170)
      c.lineTo(20, 170)
      c.lineTo(28, 70)
      c.quadraticCurveTo(48, 58, 60, 20)
      c.fill()
    }),
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(.36, long + .1), cast)
  sheet.position.set(.012, -long / 2 - .024, .001)
  return sheet
}

export function hungBags({ count = 9, seed = 37, long = .42 } = {}) {
  const g = new T.Group(), r = random(seed)
  const layers = Array.from({ length: count }, (_, i) => bagGeometry(i, {
    long: long * (.95 + r() * .09),
    wide: .95 + r() * .09,
    slide: (r() - .5) * .016,
    // Each has swung a little on the nail. The front one was last handled and sits most askew.
    turn: i === count - 1 ? -.055 : (r() - .5) * .09,
    front: i === count - 1 ? 1 : 0,
    phase: r() * 6,
  }))
  g.add(new T.Mesh(mergeGeometries(layers), filmMaterial()), nail(), shade(long))
  return g
}
