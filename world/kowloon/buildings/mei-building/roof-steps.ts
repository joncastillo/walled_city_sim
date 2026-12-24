import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { inner, stair } from './plan'

// The stair up to the roof is carpentry the tenants put up themselves: cut strings, set-back riser boards, a boarded
// half landing and posts for the rail. The treads are plankSteps (roof-tenements.ts). Inferred; no photo shows it.
// y is the floor the two flights start from, rise one step. Metres. All of it is outside the baked light.
export function roofStepTimber(g: T.Group, y: number, rise: number) {
  const from = g.children.length, t = stair.tread, r = random(1010), iron = aged('#4a342a')
  const half = y + rise * 8
  const flights = [
    { foot: stair.entry, way: -1, base: y, sides: [inner.north + .065, stair.mid - .25] },
    { foot: stair.turn, way: 1, base: half, sides: [stair.mid + .125, stair.south - .055] },
  ]
  for (const { foot, way, base, sides: [near, far] } of flights) {
    // A board string cut to the steps, its underside following the slope.
    const slope = rise / t, deep = .17
    const shape = new T.Shape()
    shape.moveTo(0, 0)
    for (let i = 0; i < 8; i++) {
      shape.lineTo(i * t, (i + 1) * rise - .002)
      shape.lineTo((i + 1) * t, (i + 1) * rise - .002)
    }
    shape.lineTo(8 * t, 8 * rise - deep)
    shape.lineTo(deep / slope, 0)
    for (const [k, z] of [near, far].entries()) {
      const geometry = new T.ExtrudeGeometry(shape, { depth: .045, bevelEnabled: false }).translate(0, 0, -.0225)
      const string = new T.Mesh(geometry, reclaimed(3 - k * 2))
      string.position.set(foot, base, z)
      string.scale.x = way
      if (way < 0) string.material = mirrored(3 - k * 2)
      g.add(string)
    }
    const width = far - near - .047
    for (let i = 0; i < 8; i++) {
      const x = foot + way * (i * t + .026), low = base + i * rise + .03 + r() * .012, high = base + (i + 1) * rise - .002
      box(g, [x, (low + high) / 2, (near + far) / 2], [.016, high - low, width], reclaimed(i + 1))
      for (const z of [near + .045, far - .045])
        rod(g, [x - way * .0085, high - .03, z], [x - way * .012, high - .03, z], .006, iron, 6)
    }
  }
  // Feet have scoured the varnish grey down the middle of each tread and tracked roof grit on to it.
  const scuffed = new T.MeshStandardMaterial({ map: scuffs(), transparent: true, depthWrite: false, roughness: .95,
    polygonOffset: true, polygonOffsetFactor: -2 })
  const patch = new T.PlaneGeometry(t - .03, .52).rotateX(-Math.PI / 2)
  for (const [k, { foot, way, base, sides }] of flights.entries())
    for (let i = 0; i < 8; i++) {
      const wear = new T.Mesh(patch, scuffed)
      wear.position.set(foot + way * (i + .5) * t, base + (i + 1) * rise + .0192, (sides[0] + sides[1]) / 2 + (r() - .5) * .14)
      wear.rotation.y = (i + k) % 2 ? Math.PI : 0
      g.add(wear)
    }
  // Boards across the half landing on two bearers.
  const wide = stair.turn - stair.west - .004, deep = stair.south - inner.north - .006, z = (inner.north + stair.south) / 2
  for (let i = 0; i < 5; i++) {
    const x = stair.west + .002 + (i + .5) * wide / 5
    box(g, [x, half - .016, z], [wide / 5 - .006, .03, deep - (i % 2) * .008], reclaimed(i))
    for (const at of [inner.north + .1, stair.south - .1]) rod(g, [x, half - .001, at], [x, half + .002, at], .008, iron, 6)
  }
  for (const x of [stair.west + .06, stair.turn - .06]) box(g, [x, half - .082, z], [.075, .1, deep - .012], reclaimed(3))
  // Posts carry the rail, each cleated back to the inner string.
  const [first, second] = flights
  for (const [{ foot, way, base }, z, string] of [[first, stair.mid - .09, first.sides[1]], [second, stair.mid + .09, second.sides[0]]] as const)
    for (const i of [1, 4]) {
      const x = foot + way * (i + .5) * t, step = base + (i + 1) * rise
      const rail = base + .9 + (i + .5) * rise - .025
      box(g, [x, (step - .14 + rail) / 2, z], [.045, rail - step + .14, .045], reclaimed(i))
      const gap = z - string
      box(g, [x, step - .07, string + gap / 2], [.035, .05, Math.abs(gap) - .03], reclaimed(2))
    }
  for (const part of g.children.slice(from)) part.traverse(o => { o.userData.excludeFromBake = true })
}

// A string mirrored by its scale shows its faces inside out unless both sides are drawn.
const flipped = new Map<number, T.MeshStandardMaterial>()
function mirrored(variant: number) {
  let made = flipped.get(variant % 4)
  if (!made) {
    made = reclaimed(variant).clone()
    made.side = T.DoubleSide
    flipped.set(variant % 4, made)
  }
  return made
}

let worn: T.CanvasTexture | undefined
function scuffs() {
  if (worn) return worn
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const c = canvas.getContext('2d')!, r = random(77)
  for (let i = 0; i < 1500; i++) {
    // Thickest toward the nosing and the middle.
    const x = 64 + (r() * 2 - 1) * 60, y = 128 + (r() + r() - 1) * 120, long = 2 + r() * 12
    const fade = Math.max(0, 1 - Math.hypot((x - 64) / 64, (y - 128) / 128))
    c.strokeStyle = i % 3 ? `rgba(150,132,104,${fade * .13})` : `rgba(32,24,16,${fade * .45})`
    c.lineWidth = .6 + r() * 2
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + long, y + (r() - .5) * 3)
    c.stroke()
  }
  worn = new T.CanvasTexture(canvas)
  worn.colorSpace = T.SRGBColorSpace
  return worn
}
