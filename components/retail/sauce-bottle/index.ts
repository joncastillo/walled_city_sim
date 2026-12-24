import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { glossy } from '../../../materials/shop-reflection'

// A tall sauce bottle filled into the neck: dark liquid, a paler air gap, dust on the shoulders, one front label
// from its own picture, a knurled cap and sometimes a paper seal or a run down the side. About .07 across and
// .28 high. Base at the origin, label toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export const sauceKinds = ['light-soy', 'dark-soy', 'oyster', 'sesame'] as const
export type SauceKind = typeof sauceKinds[number]

// Liquid, the empty glass above it, cap, and the height it is filled to.
const looks: Record<SauceKind, { liquid: string, air: string, cap: string, fill: number }> = {
  'light-soy': { liquid: '#2c1006', air: '#7a4a28', cap: '#a8321f', fill: .236 },
  'dark-soy': { liquid: '#0c0503', air: '#56341e', cap: '#c39a3b', fill: .232 },
  oyster: { liquid: '#2a1507', air: '#806040', cap: '#2d4b38', fill: .222 },
  sesame: { liquid: '#8a4508', air: '#b89058', cap: '#d8cfae', fill: .24 },
}

const points = (list: [number, number][]) => list.map(([x, y]) => new T.Vector2(x, y))
const bodies = new Map<SauceKind, T.BufferGeometry>()

function body(kind: SauceKind) {
  let geometry = bodies.get(kind)
  if (geometry) return geometry
  const { liquid, air, fill } = looks[kind]
  // Punt, rounded heel, straight wall, shoulder, neck and the ringed lip. Two points at the fill line.
  const profile: [number, number][] = [[0, .006], [.022, .003], [.03, 0], [.0335, .004], [.0345, .012], [.0345, .09], [.0345, .17],
    [.0338, .18], [.031, .19], [.025, .2], [.0185, .209], [.0145, .218], [.0128, .228], [.0125, fill - .0006], [.0125, fill + .0006],
    [.0122, .252], [.0145, .255], [.0145, .261], [.0122, .264], [.0122, .272]]
  geometry = new T.LatheGeometry(points(profile), tier === 'low' ? 14 : 28)
  const at = geometry.attributes.position, shade = new Float32Array(at.count * 3)
  const wet = new T.Color(liquid), dry = new T.Color(air), dust = new T.Color('#6a5c48'), tone = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i)
    tone.copy(y < fill ? wet : dry)
    // Dust lies on the shoulders, where the slope holds it.
    tone.lerp(dust, Math.max(0, 1 - Math.abs(y - .197) / .02) * .32)
    tone.toArray(shade, i * 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(shade, 3))
  bodies.set(kind, geometry)
  return geometry
}

let glass: T.Material | undefined, seal: T.Material | undefined, drip: T.Material | undefined
const labels = new Map<string, T.Material>(), caps = new Map<SauceKind, T.Material>()
let label: T.BufferGeometry | undefined, skirt: T.BufferGeometry | undefined, top: T.BufferGeometry | undefined

export function sauceBottle(kind: SauceKind, seed = 1) {
  const g = new T.Group(), r = random(seed * 263 + 31)
  if (!glass) {
    const made = glossy({ color: '#ffffff', shininess: 90, specular: '#77706a' }, .16).clone() as T.MeshPhongMaterial
    made.vertexColors = true
    glass = made
  }
  g.add(new T.Mesh(body(kind), glass))
  // Some labels have yellowed more than others.
  const faded = r() < .4, key = kind + faded
  let paper = labels.get(key)
  if (!paper) labels.set(key, paper = new T.MeshLambertMaterial({ map: bakedMap(maps, kind, true), color: faded ? '#cdb78e' : '#ffffff' }))
  label ??= new T.CylinderGeometry(.0353, .0353, .126, 28, 1, true, -1.45, 2.9)
  const front = new T.Mesh(label, paper)
  front.position.y = .093 + (r() - .5) * .006
  front.rotation.z = (r() - .5) * .022
  g.add(front)
  let capSkin = caps.get(kind)
  if (!capSkin) caps.set(kind, capSkin = new T.MeshStandardMaterial({ color: looks[kind].cap, roughness: .42, metalness: .45, flatShading: true }))
  if (!skirt) {
    skirt = new T.CylinderGeometry(.0153, .0156, .02, 36, 1, true)
    // Knurling: every other edge stands proud.
    const at = skirt.attributes.position
    for (let i = 0; i < at.count; i++) if (i % 2) at.setXYZ(i, at.getX(i) * .93, at.getY(i), at.getZ(i) * .93)
    skirt.computeVertexNormals()
    top = new T.CircleGeometry(.0154, 36).rotateX(-Math.PI / 2)
  }
  const side = new T.Mesh(skirt, capSkin), lid = new T.Mesh(top, capSkin)
  side.position.y = .272
  lid.position.y = .282
  g.add(side, lid)
  if (r() < .3) {
    // A strip of red paper pasted over the cap and down both sides of the neck.
    seal ??= new T.MeshLambertMaterial({ color: '#b02a1e', side: T.DoubleSide })
    const strip = new T.Mesh(new T.LatheGeometry(points([[.0001, .2826], [.0159, .2826], [.016, .262], [.0149, .258], [.0128, .244]]), 4, -.3, .6), seal)
    const back = strip.clone()
    back.rotation.y = Math.PI
    g.add(strip, back)
  }
  if (r() < .35) {
    drip ??= new T.MeshPhongMaterial({ color: '#1c0c04', shininess: 80 })
    const run = new T.Mesh(new T.LatheGeometry(points([[.0149, .259], [.0131, .24], [.013, .228], [.0149, .218], [.0188, .209]]), 2, -.1, .13), drip)
    run.rotation.y = (r() - .5) * 2
    g.add(run)
  }
  return g
}
