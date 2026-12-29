import * as T from 'three'
import { paperSeal, screwCap } from './closure'
import { canvasMap } from '../../../materials/canvas-map'
import { bakedMap } from '../../../materials/pbr/maps'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { glossy } from '../../../materials/shop-reflection'

// Sauce bottles filled into the neck: dark liquid with a meniscus, a paler air gap, a thick glass heel, dust on
// the shoulders, one worn front label from its own picture, a knurled screw cap on its tamper ring, sometimes a
// paper seal or a run down the side, and the shade where it stands. Each kind has its own outline: two soy
// bottles, a squat wide-mouthed oyster sauce and a small sesame oil. .06 to .075 across and .25 to .28 high.
// Base at the origin, label toward +Z. Keep the base .0004 clear of the shelf, and scale evenly in x and z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export const sauceKinds = ['light-soy', 'dark-soy', 'oyster', 'sesame'] as const
export type SauceKind = typeof sauceKinds[number]

type Point = [number, number]
type Look = {
  // Liquid, the empty glass above it, cap, and the height it is filled to.
  liquid: string, air: string, cap: string, fill: number
  // Punt to the foot of the neck; then the neck's radius, the lip's, the cap's and the height to the cap's top.
  body: Point[], neck: number, lip: number, crown: number, top: number
  // Height of the label's middle and of the label, and of the dusty part of the shoulder.
  labelAt: number, labelHigh: number, shoulder: number
}
const looks: Record<SauceKind, Look> = {
  'light-soy': { liquid: '#2c1006', air: '#7a4a28', cap: '#a8321f', fill: .236, neck: .0125, lip: .0145, crown: .0156, top: .282,
    body: [[0, .006], [.022, .003], [.03, 0], [.0335, .004], [.0345, .012], [.0345, .09], [.0345, .17],
      [.0338, .18], [.031, .19], [.025, .2], [.0185, .209], [.0145, .218], [.0128, .226]],
    labelAt: .093, labelHigh: .123, shoulder: .197 },
  'dark-soy': { liquid: '#0c0503', air: '#56341e', cap: '#c39a3b', fill: .24, neck: .0125, lip: .0145, crown: .0156, top: .282,
    body: [[0, .006], [.021, .003], [.029, 0], [.0325, .004], [.0335, .012], [.0335, .085], [.0335, .152],
      [.0327, .166], [.03, .18], [.0245, .196], [.018, .21], [.0142, .221], [.0128, .23]],
    labelAt: .088, labelHigh: .12, shoulder: .188 },
  oyster: { liquid: '#2a1507', air: '#806040', cap: '#2d4b38', fill: .224, neck: .0165, lip: .0182, crown: .0196, top: .268,
    body: [[0, .006], [.024, .003], [.032, 0], [.036, .004], [.037, .012], [.037, .09], [.037, .164],
      [.0362, .175], [.033, .187], [.027, .196], [.021, .203], [.0176, .209], [.0168, .215]],
    labelAt: .089, labelHigh: .13, shoulder: .191 },
  sesame: { liquid: '#8a4508', air: '#b89058', cap: '#d8cfae', fill: .208, neck: .0108, lip: .0128, crown: .0139, top: .248,
    body: [[0, .005], [.018, .002], [.025, 0], [.028, .004], [.029, .011], [.029, .07], [.029, .132],
      [.0282, .145], [.0255, .157], [.0205, .169], [.015, .18], [.0119, .19], [.011, .197]],
    labelAt: .073, labelHigh: .103, shoulder: .163 },
}

const points = (list: Point[]) => list.map(([x, y]) => new T.Vector2(x, y))
const radius = (look: Look) => Math.max(...look.body.map(point => point[0]))

function profile({ body, neck, lip, fill, top }: Look): Point[] {
  // Round the bearing edge into the side, with a shallow moulding above it.
  const [foot] = body[2], [side, rise] = body[4]
  return [...body.slice(0, 3), [foot + .0018, .0006], body[3], [side - .0002, .007],
    [side, rise], [side - .00035, rise + .001], [side, rise + .002], ...body.slice(5), [neck, fill - .0045], [neck, fill - .0036], [neck, fill - .0006], [neck, fill + .0006],
    [neck - .0002, top - .03], [lip, top - .027], [lip, top - .022], [neck, top - .019], [neck, top - .01]]
}

function tint(geometry: T.BufferGeometry, colour: (x: number, y: number, z: number, out: T.Color) => void) {
  const at = geometry.attributes.position, shade = new Float32Array(at.count * 3), tone = new T.Color()
  for (let i = 0; i < at.count; i++) {
    colour(at.getX(i), at.getY(i), at.getZ(i), tone)
    tone.toArray(shade, i * 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(shade, 3))
  return geometry
}

const bodies = new Map<SauceKind, T.BufferGeometry>()

function body(kind: SauceKind) {
  let geometry = bodies.get(kind)
  if (geometry) return geometry
  const look = looks[kind], { fill, shoulder } = look
  const wet = new T.Color(look.liquid), dry = new T.Color(look.air), dust = new T.Color('#6a5c48')
  // Where the liquid creeps up the glass it shows as a thin bright ring; the heel passes a little light too.
  const ring = wet.clone().lerp(dry, .8).lerp(new T.Color('#d0a878'), .3), heel = wet.clone().lerp(dry, .45)
  geometry = tint(new T.LatheGeometry(points(profile(look)), tier === 'low' ? 20 : 40), (x, y, z, tone) => {
    tone.copy(y > fill ? dry : y > fill - .004 ? ring : wet)
    if (y < .012) tone.lerp(heel, y < .003 ? .35 : .8)
    if (y < .001) tone.multiplyScalar(.55)
    // Dust lies on the shoulders, thicker on the side away from the hands.
    const a = Math.atan2(x, z)
    const deposit = .28 - .1 * Math.cos(a) + .06 * Math.sin(7 * a + 290 * y) + .04 * Math.sin(13 * a)
    tone.lerp(dust, Math.max(0, 1 - Math.abs(y - shoulder) / .022) * deposit)
  })
  bodies.set(kind, geometry)
  return geometry
}

const caps = new Map<SauceKind, T.BufferGeometry>()

// A knurled skirt, a rounded crown with a sunk dusty panel, and the tamper ring left on the neck.
function cap(kind: SauceKind) {
  let geometry = caps.get(kind)
  if (geometry) return geometry
  const { crown, lip, top, cap: colour } = looks[kind]
  const merged = screwCap(crown, lip, top)
  const clean = new T.Color(colour), dust = new T.Color('#8a7a62'), rubbed = clean.clone().lerp(new T.Color('#d8d0c0'), .35)
  geometry = tint(merged, (x, y, z, tone) => {
    const out = Math.hypot(x, z) / crown
    tone.copy(clean)
    if (Math.abs(y - (top - .0201)) < .0007) tone.multiplyScalar(.42)
    if (y > top - .018 && y < top - .004 && out > .99) tone.lerp(rubbed, .26)
    if (y > top - .0015) tone.lerp(out > .78 ? rubbed : dust, out > .78 ? .8 : .42)
  })
  caps.set(kind, geometry)
  return geometry
}

const seals = new Map<SauceKind, T.BufferGeometry>()
const sheets = new Map<string, T.BufferGeometry>()

// Glued paper that has been on the shelf a while: browned at the edges, splashed low down, greasy in spots,
// and on some a corner that has let go of the glass.
function sheet(kind: SauceKind, variant: number) {
  const key = kind + variant
  let geometry = sheets.get(key)
  if (geometry) return geometry
  const look = looks[kind], r = random(variant * 71 + sauceKinds.indexOf(kind) * 13 + 5)
  const round = radius(look) + .0008, high = look.labelHigh
  geometry = new T.CylinderGeometry(round, round, high, 28, 12, true, -1.45, 2.9)
  const spots = [0, 1, 2].map(() => ({ a: (r() - .5) * 2.6, v: r() * .7, size: .08 + r() * .14 }))
  const corner = variant % 2 ? (variant === 1 ? 1 : -1) : 0, at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getX(i), at.getZ(i)), v = at.getY(i) / high + .5
    const lift = Math.max(0, (a * corner - 1.05) / .4) * Math.max(0, (v - .7) / .3) * .0014
    at.setXYZ(i, Math.sin(a) * (round + lift), at.getY(i), Math.cos(a) * (round + lift))
  }
  const stain = new T.Color('#9a7444'), grease = new T.Color('#b08c50')
  tint(geometry, (x, y, z, tone) => {
    const a = Math.atan2(x, z), v = y / high + .5
    tone.set('#ffffff')
    const edge = Math.max(0, (Math.abs(a) - 1.2) / .25, (Math.abs(v - .5) - .4) / .1)
    tone.lerp(stain, Math.min(1, edge) * .6 + Math.max(0, .3 - v) * .9)
    for (const spot of spots) tone.lerp(grease, Math.max(0, 1 - Math.hypot((a - spot.a) / 2.4, v - spot.v) / spot.size) * .7)
  })
  geometry.computeVertexNormals()
  sheets.set(key, geometry)
  return geometry
}

let glass: T.Material | undefined, metal: T.Material | undefined, seal: T.Material | undefined
let drip: T.Material | undefined, shade: T.Material | undefined
const labels = new Map<string, T.Material>(), discs = new Map<SauceKind, T.BufferGeometry>()

export function sauceBottle(kind: SauceKind, seed = 1) {
  const g = new T.Group(), r = random(seed * 263 + 31), look = looks[kind]
  if (!glass) {
    const made = glossy({ color: '#ffffff', shininess: 140, specular: '#8c857c' }, .2).clone() as T.MeshPhongMaterial
    made.vertexColors = true
    glass = made
  }
  const vessel = new T.Mesh(body(kind), glass)
  // Turned any way round, so the facets do not line up from bottle to bottle.
  vessel.rotation.y = r() * 6.3
  g.add(vessel)
  // Some labels have yellowed more than others.
  const faded = r() < .4, key = kind + faded
  let paper = labels.get(key)
  if (!paper) labels.set(key, paper = new T.MeshLambertMaterial({ map: bakedMap(maps, kind, true),
    color: faded ? '#cdb78e' : '#ffffff', vertexColors: true, side: T.DoubleSide }))
  const front = new T.Mesh(sheet(kind, Math.floor(r() * 4)), paper)
  front.position.y = look.labelAt + (r() - .5) * .005
  front.rotation.y = (r() - .5) * .14
  g.add(front)
  metal ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .45, flatShading: true })
  const lid = new T.Mesh(cap(kind), metal)
  lid.rotation.y = r() * 6.3
  g.add(lid)
  const { neck, lip, crown, top } = look
  if (r() < .3) {
    // A strip of red paper pasted over the cap and down both sides of the neck.
    seal ??= new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    let strip = seals.get(kind)
    if (!strip) {
      strip = paperSeal(crown, lip, neck, top)
      const worn = new T.Color('#da9566')
      tint(strip, (x, y, z, tone) => {
        tone.set('#b02a1e')
        if (Math.abs(x) > .004 || y < top - .037) tone.lerp(worn, .32 + .14 * Math.sin(z * 830 + y * 1140))
      })
      seals.set(kind, strip)
    }
    g.add(new T.Mesh(strip, seal))
  }
  if (r() < .22) {
    drip ??= new T.MeshPhongMaterial({ color: '#4a2408', shininess: 90, transparent: true, opacity: .62, depthWrite: false })
    // From under the lip down the neck and onto the shoulder, following the glass.
    const path = profile(look).filter(([, y]) => y >= look.shoulder && y <= top - .026)
    const trail = new T.LatheGeometry(points(path.map(([x, y]) => [x + .0004, y] as Point)), 4, -.09, .18)
    // Thin on the way down, gathered into a bead where it stopped.
    const at = trail.attributes.position, low = path[0][1], long = path[path.length - 1][1] - low
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), t = (at.getY(i) - low) / long, out = Math.hypot(x, z)
      const a = Math.atan2(x, z) * (t < .02 ? .25 : .22 + .7 * Math.max(0, 1 - t * 4) + .5 * t ** 6)
      at.setXYZ(i, Math.sin(a) * out, at.getY(i), Math.cos(a) * out)
    }
    const run = new T.Mesh(trail, drip)
    const angle = (r() - .5) * 2.4
    // Keep the run beside the paper, even at the narrowest part of the neck.
    run.rotation.y = Math.abs(angle) < .55 ? (angle < 0 ? -.55 : .55) : angle
    g.add(run)
  }
  // Shade and a sticky ring where it stands, narrow enough not to reach a neighbour's.
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    fade.addColorStop(0, 'rgba(10,5,0,.85)'); fade.addColorStop(.8, 'rgba(10,5,0,.7)'); fade.addColorStop(1, 'rgba(10,5,0,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 64, 64)
  }) })
  let disc = discs.get(kind)
  if (!disc) discs.set(kind, disc = new T.CircleGeometry(radius(look) + .0025, 24).rotateX(-Math.PI / 2).translate(0, .0002, 0))
  const under = new T.Mesh(disc, shade)
  under.position.y = -.0004
  g.add(under)
  return g
}
