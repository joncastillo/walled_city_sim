import { MultiplyBlending, type Material, type Texture } from 'three'
import { alignedHeight } from './height.ts'
import { tones } from './shader-tone.ts'

// What a surface looks like, in the words of a glTF material. Surfaces with the same look share one material in a
// chunk. A patched shader gives its average colour (shader-tone.ts), but most wear it paints is left out, and so is the
// web reflection camera.
// See docs/unreal/chunks.md.
export type Look = {
  // Linear red, green, blue, then opacity.
  color: number[]
  // Linear, already multiplied by its strength.
  emissive: number[]
  roughness: number
  metalness: number
  normalScale?: [number, number]
  alpha: 'OPAQUE' | 'MASK' | 'BLEND'
  cutoff: number
  doubleSided: boolean
  // Drawn at its own colour whatever the light, as glowing glass and painted shadows are.
  unlit: boolean
  vertexColors: boolean
  // A bulb, tube or neon sign. The game switches these off by day.
  lamp: boolean
  // The colour picture is no colour: its red holds the shade, with one stored as mid grey (b1-parts/materials.ts).
  shade: boolean
  // The shader takes only the brightness of the scan and mixes the colour itself, so the picture is stored grey.
  grey?: boolean
  multiply?: boolean
  // For a puddle, the red basin map supplies the opacity of a native reflective surface.
  waterTiles?: number
  alphaOnly?: boolean
  gauze?: boolean
  noCollision?: boolean
  cement?: { width: number, phase: number, gain: number }
  maps: { color?: Texture, normal?: Texture, bump?: Texture, rough?: Texture, metal?: Texture, emissive?: Texture, light?: Texture }
  // How strongly the baked light map is drawn.
  lightGain: number
}

type Any = Record<string, any>
const round = (n: number) => Math.round(n * 1000) / 1000

// The lightest shade that the finish's own shader allows.
export const brightest = 1.7

// Three's shininess as a roughness. A default Phong surface (30) comes out at a quarter.
const fromShine = (shine: number) => Math.min(1, Math.max(.2, Math.sqrt(2 / (shine + 2))))

export function lookOf(material: Material): Look | undefined {
  const m = material as Any
  if (m.isShaderMaterial && m.userData.chunkMirror) {
    return {
      color: [.76, .78, .76, 1], emissive: [0, 0, 0], roughness: .035, metalness: 1,
      alpha: 'OPAQUE', cutoff: .5, doubleSided: false, unlit: false, vertexColors: false,
      lamp: false, shade: false, maps: {}, lightGain: 0, noCollision: true,
    }
  }
  if (m.visible && m.isShaderMaterial && m.userData.chunkWaterTiles > 0 && m.uniforms.grit?.value) {
    return {
      color: [.014, .016, .018, .56], emissive: [0, 0, 0], roughness: .025, metalness: 0,
      alpha: 'BLEND', cutoff: .5, doubleSided: false, unlit: false, vertexColors: false,
      lamp: false, shade: false, waterTiles: m.userData.chunkWaterTiles,
      maps: { color: m.uniforms.grit.value }, lightGain: 0,
    }
  }
  if (m.isShaderMaterial || !m.visible || !m.color || m.opacity === 0) return
  const strength = m.emissiveIntensity ?? 1
  const shade = !!m.userData.shadeInRed && !!m.map
  const cement = m.map ? m.userData.chunkCement : undefined
  const color = m.map || m.alphaMap || undefined
  const multiply = m.blending === MultiplyBlending && !!m.map && m.isMeshBasicMaterial
  const gauze = !!m.userData.chunkGauze && !!m.alphaMap && !m.map
  const tone = tones.get(material)
  const dull = !!m.userData.chunkDull
  const grey = !!m.userData.chunkGrey && !!m.map && !!tone
  const tint = (v: number, i: number) => gauze ? Math.min(1, 1.12 * v) : v * (shade ? brightest : cement?.gain ?? tone?.[i] ?? 1)
  const lead = color || m.roughnessMap || m.metalnessMap || m.emissiveMap
  // A supplied normal map takes precedence in Three as well. Cement generates new world-space UVs.
  const bump = !m.normalMap && !cement && m.bumpMap && m.bumpScale && alignedHeight(m.bumpMap, lead) ? m.bumpMap : undefined
  const bumpScale = m.side === 1 ? -m.bumpScale : m.bumpScale
  return {
    // A picture holds nothing above one, so a shade is stored darker and the colour makes up for it.
    color: [...(m.userData.chunkColour ?? m.color).toArray().map(tint), m.transparent ? m.opacity : 1].map(round),
    shade, cement, gauze, ...(grey ? { grey } : {}), ...(multiply ? { multiply: true } : {}),
    noCollision: multiply || !!m.userData.chunkNoCollision,
    alphaOnly: !m.map && !!m.alphaMap,
    emissive: m.emissive ? m.emissive.toArray().map((v: number) => round(v * strength)) : [0, 0, 0],
    // Concrete under a separate sheet of water. The browser never shows a lamp's glint on it, so it gets none here.
    roughness: dull ? .6 : round(m.isMeshStandardMaterial ? m.roughness : m.isMeshPhongMaterial ? fromShine(m.shininess) : 1),
    metalness: round(m.isMeshStandardMaterial ? m.metalness : 0),
    normalScale: m.normalMap && m.normalScale ? [m.normalScale.x, m.normalScale.y] : bump ? [bumpScale, bumpScale] : undefined,
    // Non-shadowing gauze needs fractional coverage and filtered mip levels. Other cutouts keep traced shadows.
    alpha: gauze || multiply ? 'BLEND' : m.alphaTest > 0 ? 'MASK' : m.transparent ? 'BLEND' : 'OPAQUE',
    cutoff: round(m.alphaTest || .5),
    doubleSided: m.side !== 0,
    unlit: !!m.isMeshBasicMaterial,
    vertexColors: !!m.vertexColors,
    lamp: !!(m.userData.lamp || m.userData.chunkLamp),
    maps: { color, normal: m.normalMap || undefined, bump, rough: dull ? undefined : m.roughnessMap || undefined,
      metal: m.metalnessMap || undefined, emissive: m.emissiveMap || undefined, light: m.lightMap || undefined },
    lightGain: m.lightMap ? round(m.lightMapIntensity ?? 1) : 0,
  }
}

// The picture that places the others: Three moves each map by its own numbers, and a chunk keeps one set for a surface.
export const leadMap = (look: Look) => look.maps.color || look.maps.normal || look.maps.rough || look.maps.metal || look.maps.emissive || look.maps.bump

// How the lead map shifts, turns and repeats its texture coordinates, and whether Three flips the picture.
export function placing(look: Look) {
  const map = leadMap(look)
  if (!map) return
  if (look.waterTiles) return { matrix: [1, 0, 0, 0, 1 / look.waterTiles, 0, 0, 0, 1], flip: map.flipY }
  if (map.matrixAutoUpdate) map.updateMatrix()
  return { matrix: map.matrix.elements.map(round), flip: map.flipY }
}

// Which coordinates the light map lies by. Three counts them from nought: uv, uv1, uv2.
export function lightPlacing({ maps: { light } }: Look) {
  return light && { from: light.channel ? 'uv' + light.channel : 'uv', flip: light.flipY }
}

// The same text for the same look. 'pictureId' names the picture behind a map.
export function lookKey(look: Look, pictureId: (map: Texture) => number) {
  const maps = Object.entries(look.maps).map(([slot, map]) => map ? [slot, pictureId(map), map.wrapS, map.wrapT, map.flipY, map.colorSpace] : null)
  return JSON.stringify([{ ...look, maps }, placing(look)])
}
