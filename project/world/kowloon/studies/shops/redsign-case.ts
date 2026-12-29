import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, place, canvasMap, random } from './kit'
import { glossy } from '../../../../materials/shop-reflection'

// Construction inferred for the two glass counters in the study-1 store.
// The front left corner is at x = z = 0. Dimensions in metres.
const post = .011
const gap = .0004

function glazing() {
  // Dust collects at the seals. Keep the middle clear enough to read the stock.
  const dust = canvasMap(256, 512, c => {
    const r = random(2876)
    c.fillStyle = '#626262'
    c.fillRect(0, 0, 256, 512)
    for (const [x, y, dx, dy] of [[0, 0, 10, 0], [256, 0, -10, 0], [0, 0, 0, 14], [0, 512, 0, -18]]) {
      const edge = c.createLinearGradient(x, y, x + dx, y + dy)
      edge.addColorStop(0, '#ffffff')
      edge.addColorStop(1, '#ffffff00')
      c.fillStyle = edge
      c.fillRect(0, 0, 256, 512)
    }
    for (let i = 0; i < 400; i++) {
      c.strokeStyle = i % 3 ? '#ffffff24' : '#18181828'
      c.beginPath()
      c.arc(256 * r(), 512 * r(), 12 + r() * 70, 0, r() * 1.3)
      c.stroke()
    }
  })
  return glossy({ color: '#c4dbd2', transparent: true, opacity: .37, alphaMap: dust,
    depthWrite: false, shininess: 115 }, .42)
}

export function frameCase(g: T.Object3D, width: number, depth: number, foot: number, top: number,
  posts: number[], shelves: number[], metal: T.Material) {
  const pane = glazing(), edge = glossy({ color: '#78978a' }, .32)
  const seal = glossy({ color: '#403f37' }, .08)
  const xs = [post / 2, ...posts, width - post / 2], zs = [-post / 2, -depth + post / 2]
  const height = top - foot, middle = foot + height / 2
  function trim(x: number, y: number, z: number, w: number, h: number, d: number) {
    place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 1, .001), metal), x, y, z)
  }

  for (const x of xs) for (const z of zs) trim(x, middle, z, post, height - 2 * gap, post)
  for (let i = 1; i < xs.length; i++) {
    const x = (xs[i - 1] + xs[i]) / 2, span = xs[i] - xs[i - 1] - post - 2 * gap
    for (const z of zs) for (const y of [foot + .005, top - .005]) trim(x, y, z, span, .009, .009)
    for (const y of shelves) trim(x, y - .003, -.0105, span, .006, .004)
    // Separate panes stop at each upright. A narrow dark gasket sits on the inside of each rail.
    for (const y of [foot + .011, top - .011]) box(g, [x, y, -.0055], [span, .002, .005], seal)
    box(g, [x, middle, -.0055], [span, height - .024 - 2 * gap, .003], pane)
  }
  const side = depth - 2 * (post + gap)
  for (const x of [xs[0], xs[xs.length - 1]]) {
    for (const y of [foot + .005, top - .005]) trim(x, y, -depth / 2, .009, .009, side)
    box(g, [x, middle, -depth / 2], [.003, height - .02, side], pane)
    const ledge = x < width / 2 ? .014 : width - .014
    trim(ledge, top - .008, -depth / 2, .007, .005, side)
  }

  const span = width - 2 * (post + gap)
  box(g, [width / 2, top - .0025, -depth / 2 - .001], [span, .005, side - .002], pane)
  box(g, [width / 2, top - .0025, -post - .0012], [span, .005, .0016], edge)
  for (const y of shelves) {
    // Side channels carry the shelf. Leave room behind the front lip for the low dish.
    for (const x of [.012, width - .012]) trim(x, y - .008, -depth / 2, .009, .005, side - .004)
    box(g, [width / 2, y - .0028, -depth / 2], [width - .016, .005, depth - .026], pane)
  }
}

export function counterBase(g: T.Object3D, width: number, depth: number, foot: number) {
  const map = canvasMap(512, 128, c => {
    const r = random(2817)
    c.fillStyle = '#28231e'
    c.fillRect(0, 0, 512, 128)
    // Short horizontal scuffs cluster just above the kick strip.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? '#100f0d44' : '#b89b7338'
      c.fillRect(r() * 512, 128 * (1 - r() ** 3), 1 + r() ** 5 * 38, .5 + r())
    }
  })
  const paint = glossy({ map, bumpMap: map, bumpScale: .08, shininess: 18 }, .09)
  box(g, [width / 2, .012, -depth / 2], [width, .023, depth - .008], '#15120f')
  box(g, [width / 2, (.024 + foot) / 2, -depth / 2], [width - .012, foot - .024, depth - .012], paint)
}

// Turned pull, with a narrow neck and a rounded rim on the hand side.
export function counterPull(g: T.Object3D, width: number) {
  const brass = glossy({ color: '#c3ac78', shininess: 95 }, .48)
  const profile = [[0, 0], [.005, 0], [.005, .002], [.003, .003], [.003, .009],
    [.008, .011], [.009, .013], [.008, .015], [.005, .016], [0, .016]]
  const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 20)
  place(g, new T.Mesh(shape, brass), width - post / 2, .5, gap).rotation.x = Math.PI / 2
}
