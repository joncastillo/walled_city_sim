import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { backLight } from '../../../materials/back-light'
import { canvasMap } from '../../../materials/canvas-map'

// Shrubs grown leaf by leaf: tapering wood, forked twice, with cupped leaves set along the twigs. A leaf's front is
// its upper face, dark and a little glossy; its back is paler and dull; light from behind comes through it.

const skins = new Map<string, T.MeshStandardMaterial>()
function leafSkin(tone: string, vein: string, seed: number, exposed = false) {
  const key = tone + vein + (exposed ? '-roof' : '')
  let material = skins.get(key)
  if (!material) {
    const r = random(seed)
    material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5, vertexColors: true, map: canvasMap(128, 128, c => {
      c.fillStyle = tone
      c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 260; i++) {
        c.fillStyle = r() < .55 ? 'rgba(15,30,8,.14)' : 'rgba(190,212,120,.09)'
        if (exposed) {
          c.beginPath()
          c.ellipse(r() * 128, r() * 128, 1 + r() * 5, 1 + r() * 3, r() * Math.PI, 0, Math.PI * 2)
          c.fill()
        } else c.fillRect(r() * 128, r() * 128, 2 + r() * 8, 2 + r() * 8)
      }
      // The midrib, and side veins running from it up towards the tip.
      c.strokeStyle = vein
      c.globalAlpha = .45
      c.lineWidth = exposed ? 1.8 : 3
      c.beginPath()
      c.moveTo(64, 0)
      c.lineTo(64, 128)
      c.stroke()
      for (let y = 30; y < 124; y += 16) for (const side of [-1, 1]) {
        const base = exposed ? y + r() * 7 : y
        const reach = exposed ? 30 + 26 * Math.sin(base * Math.PI / 128) : 56
        c.lineWidth = exposed ? .5 + base / 200 : 1.2
        c.beginPath()
        c.moveTo(64, base)
        c.quadraticCurveTo(64 + side * reach / 2, base - 8, 64 + side * reach, base - 28)
        c.stroke()
      }
      c.globalAlpha = 1
      // City dust, and a few eaten or scorched spots.
      for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(160,145,112,.2)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 2) }
      for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(96,66,26,.5)'; c.beginPath(); c.arc(r() * 128, r() * 128, 1 + r() * 3, 0, 7); c.fill() }
    }) })
    if (exposed) {
      material.roughness = .63
      material.bumpMap = material.map
      material.bumpScale = .035
    }
    material.onBeforeCompile = shader => {
      shader.uniforms.through = { value: exposed ? new T.Vector3(.56, .72, .18) : new T.Vector3(.8, .95, .3) }
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          if ( ! gl_FrontFacing ) diffuseColor.rgb = ${exposed
            ? 'diffuseColor.rgb * vec3(1.32, 1.24, 1.1)'
            : 'diffuseColor.rgb * 1.6 + vec3( .025, .032, .008 )'};`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\tif ( ! gl_FrontFacing ) roughnessFactor = .85;')
        .replace('#include <lights_physical_pars_fragment>', backLight('vec3'))
    }
    material.customProgramCacheKey = () => exposed ? 'roof-leaf' : 'leaf'
    skins.set(key, material)
  }
  return material
}

// An outline is rows of [how far along, half the width there], both as shares of the leaf's length and width.
type Outline = [number, number][]
export type Species = { tones: [string, string][], long: number, wide: number, outline: Outline, upright?: boolean }
export const banyan: Species = { tones: [['#39562a', '#829458'], ['#486a2e', '#94a862'], ['#2b4424', '#667c44']], long: .082, wide: .046,
  outline: [[0, .03], [.2, .33], [.5, .5], [.76, .38], [.9, .13], [1, .008]] }
// Toothed round its edge.
export const hibiscus: Species = { tones: [['#416228', '#869c54'], ['#557232', '#9cac62'], ['#807a32', '#b0a258']], long: .07, wide: .048,
  outline: [[0, .03], [.16, .36], [.3, .48], [.37, .4], [.52, .5], [.59, .37], [.72, .34], [.77, .23], [1, .008]] }
// Flat notched sprays that stand upright and face out.
export const cypress: Species = { tones: [['#2a4232', '#4e6a4a'], ['#37523a', '#607c56']], long: .064, wide: .024, upright: true,
  outline: [[0, .08], [.2, .5], [.3, .14], [.48, .44], [.58, .12], [.74, .32], [.84, .09], [1, .008]] }
export const privet: Species = { tones: [['#4c6c2e', '#96aa5e'], ['#38562a', '#7e9654']], long: .05, wide: .03,
  outline: [[0, .04], [.24, .42], [.55, .5], [.82, .33], [1, .015]] }

const plain: Outline = [[0, .03], [.3, .46], [.7, .38], [1, .008]]
// Cache a few twists and drooping tips without adding vertices to the phone mesh.
const blades = Array.from({ length: 7 }, () => new Map<Outline, T.BufferGeometry>())
// One leaf lies along +Y from its stalk, its upper face to +Z, folded on the midrib with its tip curled back.
function blade(species: Species, variant: number) {
  // Phones take the plain outline.
  const outline = tier === 'low' ? plain : species.outline
  const cache = blades[variant]
  let g = cache.get(outline)
  if (!g) {
    const position: number[] = [], uv: number[] = [], index: number[] = []
    const twist = variant ? (variant - 3.5) * .17 : 0
    const curl = variant ? .08 + (variant % 3) * .14 : .16
    for (const [t, half] of outline) for (const s of [-1, 0, 1]) {
      const edge = s * half
      const bend = twist * t
      position.push(edge * Math.cos(bend), t, edge * Math.sin(bend) + Math.abs(edge) * .24 - curl * t * t)
      uv.push(.5 + s * half, t)
    }
    for (let i = 0; i < outline.length - 1; i++) for (const k of [0, 1]) {
      const a = i * 3 + k
      index.push(a, a + 1, a + 4, a, a + 4, a + 3)
    }
    g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    cache.set(outline, g)
  }
  return g
}

// A copy of the leaf in place, lighter or darker and yellower or bluer than its neighbours.
function shaded(species: Species, matrix: T.Matrix4, light: number, warm: number, variant = 0) {
  const g = blade(species, variant).clone().applyMatrix4(matrix), count = g.attributes.position.count
  const colour = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const t = g.attributes.uv.getY(i)
    const value = variant ? light * (.67 + .39 * t) : light
    const tint = warm + (variant === 3 ? .25 * t ** 4 : 0)
    colour.set([value * (1 + tint), value, value * (1 - tint)], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(colour, 3))
  return g
}

const UP = new T.Vector3(0, 1, 0)

// A dry leaf lying face up or face down on a floor at y = 0, its lowest point 'clear' above it.
export function fallenLeaf(p: T.Object3D, species: Species, tone: [string, string], x: number, z: number, yaw: number, long: number, clear: number, over: boolean) {
  const turn = new T.Euler(over ? Math.PI / 2 : -Math.PI / 2, yaw, 0, 'YXZ')
  const matrix = new T.Matrix4().makeRotationFromEuler(turn).scale(new T.Vector3(long * species.wide / species.long, long, long * .6))
  const g = shaded(species, matrix, .85 + (x * 37 % 1) * .2, .08)
  g.computeBoundingBox()
  g.translate(x, clear - g.boundingBox!.min.y, z)
  p.add(new T.Mesh(g, leafSkin(...tone, 52)))
}

// A crown of leaves filling an ellipsoid round 'at', on limbs that rise from 'from'.
export function crown(p: T.Object3D, species: Species, bark: T.Material, from: XYZ,
  at: XYZ, wide: number, high: number, twigs: number, seed: number, exposed = false) {
  const r = random(seed), base = new T.Vector3(...from), centre = new T.Vector3(...at)
  const limbs = Array.from({ length: 5 }, (_, i) => {
    const a = i * 2.4 + r()
    const end = centre.clone().add(new T.Vector3(Math.cos(a) * wide * .5, (i / 4 - .5) * high * .9, Math.sin(a) * wide * .5))
    const mid = base.clone().lerp(end, .5).add(new T.Vector3((r() - .5) * .08, .04, (r() - .5) * .08))
    rod(p, from, mid.toArray(), .012, bark, 6)
    rod(p, mid.toArray(), end.toArray(), .0075, bark, 5)
    return end
  })
  for (let i = 0; i < twigs; i++) {
    // Spread the twig ends evenly through the crown, more of them near its skin.
    const y = 1 - 2 * (i + .5) / twigs, ringSize = Math.sqrt(1 - y * y), a = i * 2.39996
    const depth = .45 + .6 * Math.sqrt(r())
    const end = centre.clone().add(new T.Vector3(Math.cos(a) * ringSize * wide * depth, y * high * depth, Math.sin(a) * ringSize * wide * depth))
    const start = limbs.reduce((best, l) => l.distanceToSquared(end) < best.distanceToSquared(end) ? l : best)
    rod(p, start.toArray(), end.toArray(), .0028, bark, 4)
    const out = end.clone().sub(centre).normalize()
    for (let k = 0; k < 9; k++) {
      const stalk = start.clone().lerp(end, Math.min(1, .5 + k / 16 + r() * .08))
      // Which way the leaf grows, then which way its upper face turns: to the sky, or outward on an upright spray.
      const along = new T.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(species.upright ? .8 : 1.6).add(out)
      along.y += species.upright ? 1.2 : -.35
      along.normalize()
      const face = (species.upright ? out.clone() : UP.clone().addScaledVector(out, .4))
        .add(new T.Vector3(r() - .5, 0, r() - .5).multiplyScalar(1.3))
      face.addScaledVector(along, -face.dot(along)).normalize()
      const size = .7 + r() * .55
      const matrix = new T.Matrix4().makeBasis(along.clone().cross(face), along, face)
        .scale(new T.Vector3(species.wide * size, species.long * size, species.long * size * .5)).setPosition(stalk)
      const tone = r() < .06 ? species.tones.length - 1 : Math.floor(r() * Math.max(1, species.tones.length - 1))
      // Leaves deep in the crown are shaded by the ones outside them.
      const light = (.62 + .4 * Math.min(1, depth)) * (.9 + r() * .22)
      const variant = exposed ? 1 + (i * 5 + k + seed) % 6 : 0
      // The inner end of each twig gets less sky than the outer leaves.
      const sky = exposed ? .42 + .43 * depth ** 2 + .14 * y + .12 * k / 8 : 1
      const leaf = shaded(species, matrix, light * sky, (r() - .5) * .22, variant)
      p.add(new T.Mesh(leaf, leafSkin(...species.tones[tone], seed + tone, exposed)))
    }
  }
}
