// See-through cloth: net lace, crochet, open knit, string mesh, gauze and worn thin cotton.
//
// The holes are cut out, not blended: blended cloth must be drawn back to front, which sorts badly where folds
// cross themselves, and it pays for every layer. A cut-out writes depth like any solid, so it batches and sorts
// for free. Where the picture has samples to spare (desktop) the edge of a thread covers part of a pixel
// (alpha to coverage); far off, the share of thread in a pixel becomes its coverage, so a net thins to a veil
// instead of turning solid or vanishing. Phones take a plain cut. A lamp behind the cloth lights its threads.
//
// UVs are in metres of cloth, except for 'doily', whose picture covers the disc once.
import * as T from 'three'
import { fromSky } from '../../../engine/lighting/day-sources'
import { tier } from '../../../engine/quality'
import { weaves, type Weave } from './weaves'

export type { Weave } from './weaves'

// How much of the light on the far side comes through the threads.
const passes: Record<Weave, number> = { lace: .75, hem: .7, crochet: .45, doily: .45, knit: .35, string: .4, gauze: .85, thin: .7 }

// The pixels are taken as soon as they are painted and kept as data. A canvas lives on the graphics card, and in
// the game one pattern's canvas came out blank by the time it was drawn, so its cloth was nothing but holes.
function painted({ w, h, paint }: (typeof weaves)[Weave]) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = '#000'
  c.fillRect(0, 0, w, h)
  paint(c, w, h)
  // Data goes to the card bottom row first.
  const rows = c.getImageData(0, 0, w, h).data, data = new Uint8Array(rows.length)
  for (let y = 0; y < h; y++) data.set(rows.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4)
  canvas.width = canvas.height = 0
  const map = new T.DataTexture(data, w, h)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

const pictures = new Map<Weave, T.DataTexture>()
function picture(kind: Weave) {
  let map = pictures.get(kind)
  if (map) return map
  const { wide, high } = weaves[kind]
  map = painted(weaves[kind])
  map.anisotropy = tier === 'high' ? 8 : 4
  map.repeat.set(1 / wide, 1 / high)
  if (kind === 'doily') map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  pictures.set(kind, map)
  return map
}

const cut = `
  vec4 yarn = texture2D( alphaMap, vAlphaMapUv );
  // The round side of each thread, and the grime that lies between them.
  diffuseColor.rgb *= .56 + .56 * yarn.r;
  vec2 texels = fwidth( vAlphaMapUv ) * yarnSize;
  // Past about two texels a pixel there are no single threads to draw, only their share of it.
  float far = smoothstep( 1.0, 2.6, max( texels.x, texels.y ) );
  float cover = mix( clamp( ( yarn.g - .5 ) / max( fwidth( yarn.g ), .04 ) + .5, 0.0, 1.0 ), yarn.g, far );
  // A 4 by 4 ordered pattern: it sits still and looks like weave, where random grain looks like dirt.
  vec2 cell = floor( gl_FragCoord.xy ), half2 = floor( cell * .5 );
  float grain = fract( half2.x * .5 + half2.y * half2.y * .75 ) * .25 + fract( cell.x * .5 + cell.y * cell.y * .75 );
  #ifdef ALPHA_TO_COVERAGE
    // Four samples give only five steps of cover: a fixed grain fills the steps between.
    cover += ( grain - .5 ) * .25;
    if ( cover < .12 ) discard;
    diffuseColor.a = cover;
  #else
    if ( cover < mix( .5, .15 + .7 * grain, far ) ) discard;
  #endif
`
const lambert = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'
// The same lamps, seen from the far side of the cloth. No second pass over them and no extra shadow look-up.
const backLight = () => 'uniform float through;\n' + T.ShaderChunk.lights_physical_pars_fragment.replace(lambert, lambert +
  '\n\treflectedLight.directDiffuse += through * saturate( -dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );')

const made = new Map<string, T.MeshStandardMaterial>()

type Options = {
  // The cloth's own light, for a net with the daylight behind it in a window; it goes out at night.
  glow?: number,
  // Takes the shade of folds and hems from the mesh's vertex colours.
  shaded?: boolean,
}

export function sheer(kind: Weave, colour: string, { glow = 0, shaded = false }: Options = {}) {
  const key = kind + colour + glow + shaded
  let material = made.get(key)
  if (material) return material
  const map = picture(kind), { w, h } = weaves[kind]
  material = new T.MeshStandardMaterial({ color: colour, roughness: .95, side: T.DoubleSide, vertexColors: shaded,
    alphaMap: map, alphaTest: .5, bumpMap: map, bumpScale: .6,
    // Only a picture with several samples a pixel can show part cover.
    alphaToCoverage: tier !== 'low' })
  // A little of its own colour: thin cloth is never black on its shaded side.
  material.emissive.set(colour)
  material.emissiveIntensity = Math.max(.05, glow)
  if (glow) fromSky(material)
  material.onBeforeCompile = shader => {
    shader.uniforms.through = { value: passes[kind] }
    shader.uniforms.yarnSize = { value: new T.Vector2(w, h) }
    shader.fragmentShader = 'uniform vec2 yarnSize;\n' + shader.fragmentShader
      .replace('#include <alphamap_fragment>', cut)
      .replace('#include <alphatest_fragment>', '')
      .replace('#include <lights_physical_pars_fragment>', backLight())
  }
  material.customProgramCacheKey = () => 'sheer'
  made.set(key, material)
  return material
}
