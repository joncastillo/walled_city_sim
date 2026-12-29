import * as T from 'three'

import { features, portrait } from './portrait'
import type { PersonName } from './index'

// Resting lines, expression response and pore depth.
const profiles: Record<PersonName, [number, number, number]> = {
  keeper: [1, 1, 1], elder: [1.12, .9, .85], customer: [.76, .8, .82],
  porter: [.62, .75, .92], barber: [.42, .7, .72], mum: [.18, .52, .5],
  clerk: [.14, .48, .6], mei: [0, .12, .24],
  nurse: [.14, .5, .6], patient: [0, .4, .45], boy: [0, .1, .2], surgeon: [1, .9, .85],
}

// Coordinates in an 800 x 600 crop of the keeper atlas at 2400 px.
// Trace folds directly so pigmentation and beard hair stay flat.
const folds = [
  ['red', [
    'M116 157 Q202 105 315 124 C377 134 375 171 425 141 S504 104 679 163',
    'M101 209 C225 149 230 182 324 162 C362 156 372 207 424 190 S603 195 696 200',
    'M144 233 Q198 180 333 207 Q357 215 373 212',
    'M176 238 Q273 204 370 240 M425 232 Q581 193 647 245',
  ]],
  ['lime', [
    'M368 212 C398 219 376 278 392 317',
    'M426 222 Q405 245 441 299',
    'M348 307 Q385 332 416 314 L447 318',
  ]],
  ['blue', [
    'M155 384 Q123 402 73 401 M151 391 Q107 430 73 436',
    'M151 389 Q159 481 242 456 M170 418 Q181 461 250 431',
    'M654 384 Q696 420 756 402 M660 390 Q706 438 743 432',
    'M643 396 Q631 467 552 465 M620 417 Q587 456 541 437',
  ]],
] as const

function expressionLines(name: PersonName) {
  const { lines, reach, pinch, seed, lid } = portrait[name]
  const y = (lid - 20) * 2 + 24
  const arch = lines.map((h,i) => {
    const start = 106 + (seed + 47*i) % 102
    const rise = 23 + (seed * (i+1)) % 28
    return `M${start} ${h} Q302 ${h-rise} 394 ${h-8} T${800-start} ${h-5}`
  })
  const brow = name === 'mei' ? [] : [
    `M${376-pinch} 251 Q390 272 ${388-pinch} 312 M422 244 Q419 280 ${423+pinch} 301`]
  const eyes = [
    `M154 ${y} q${-reach/2} 12 ${-reach} 15 M646 ${y} q${reach/2} 16 ${reach} 18`,
    `M165 ${y+21} q18 ${reach} 79 30 M635 ${y+21} q-28 ${reach} -73 26`]
  if (reach > 40) eyes.push(`M151 ${y+9} l-42 32 M651 ${y+11} l38 34`)
  return [['red', arch], ['lime', brow], ['blue', eyes]] as const
}

function creaseMap(low: boolean, name: PersonName) {
  const canvas = document.createElement('canvas')
  const scale = low ? .5 : 1
  canvas.width = 800 * scale
  canvas.height = 600 * scale
  const pen = canvas.getContext('2d')!
  pen.scale(scale, scale)
  pen.fillRect(0, 0, 800, 600)
  pen.lineCap = 'round'
  pen.globalCompositeOperation = 'lighter'
  for (const [colour, paths] of name === 'keeper' ? folds : expressionLines(name)) {
    pen.strokeStyle = colour
    for (const path of paths) {
      const curve = new Path2D(path)
      // Soft shoulders around a narrow depression.
      for (let width = 14; width >= 2; width -= 2) {
        pen.lineWidth = width
        pen.globalAlpha = .22 * Math.exp(-((width - 5) ** 2) / 26)
        pen.stroke(curve)
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  return map
}

// Tile a signed slope field. Each small depression has a random radius
// and a soft edge. Mip filtering averages distant slopes back to flat.
const poreTiles = new Map<number, T.DataTexture>()
function pores(seed: number) {
  // One tile for each face, however many people wear it.
  const first = seed, made = poreTiles.get(first)
  if (made) return made
  const size = 256
  const next = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const values = new Float32Array(size * size * 4)
  for (let i = 0; i < 1450; i++) {
    const x = next()*size, y = next()*size, r = 1.1 + next()*2.2
    const depth = .22 + next()*.45
    for(let v = Math.floor(y)-4; v <= y+4; v++) {
      for(let u = Math.floor(x)-4; u <= x+4; u++) {
        const dx = (u-x)/r, dy = (v-y)/r
        const slope = depth * Math.max(0, 1-dx*dx-dy*dy)
        const index = ((v & 255)*size + (u & 255))*4
        values[index] -= dx*slope
        values[index+1] -= dy*slope
        values[index+2] = Math.max(values[index+2], slope*slope)
      }
    }
  }
  const data = Uint8Array.from(values, (n,i) => i % 4 < 2
    ? Math.round(127.5 + 127.5 * Math.max(-1,Math.min(1,n)))
    : Math.round(n * 255))
  const tile = new T.DataTexture(data,size,size,T.RGBAFormat)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.generateMipmaps = true
  tile.magFilter = T.LinearFilter
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.needsUpdate = true
  poreTiles.set(first, tile)
  return tile
}

// Spread the diffuse term near grazing angles, with a little more travel in
// red. Specular reflections and shadows still follow the unmodified light.
function skinLight(fragment: string) {
  const light = T.ShaderChunk.lights_physical_pars_fragment.replace(
    'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
    `
      vec3 width = vec3(.55, .47, .41);
      vec3 wrap = clamp((dot(geometryNormal, directLight.direction) + width) / (1. + width), 0., 1.);
      reflectedLight.directDiffuse += wrap * directLight.color * BRDF_Lambert(material.diffuseColor);
    `,
  )
  return fragment.replace('#include <lights_physical_pars_fragment>', light)
}

export function addWrinkles(material: T.MeshPhysicalMaterial, low: boolean, name: PersonName,
  grain = profiles[name][2], fitted = false) {
  const [rest, motion] = profiles[name]
  const strength = new T.Vector3()
  const blink = {value:0}
  const mask = creaseMap(low, name)
  const tile = pores(portrait[name].seed)
  const finish = features(name, low, fitted)
  material.roughness = 1
  // The red channel carries brow pigment. A plain grey roughness fallback
  // would darken the entire face instead of just the brows and lashes.
  if (fitted) finish.userData.inView = true
  material.roughnessMap = finish
  // The shop has low candlelight while the studio already supplies a soft key.
  // Direct light, soft fill and pigment contrast for each display path.
  const bounce = { value: new T.Vector3() }
  material.onBeforeRender = (renderer, scene) => {
    const contrast = portrait[name].detail
    if (!scene.userData.exposure) bounce.value.set(1, 0, contrast)
    else if (name !== 'keeper') bounce.value.set(.93, .07, contrast)
    else if (renderer.getRenderTarget()) bounce.value.set(.17, .15, .69)
    else bounce.value.set(.34, .78, .44)
  }
  material.onBeforeCompile = shader => {
    if (fitted) shader.fragmentShader = skinLight(shader.fragmentShader)
    shader.uniforms.lidClosure = blink
    shader.uniforms.shopBounce = bounce
    shader.uniforms.poreDepth = { value: grain }
    shader.uniforms.poreMap = { value: tile }
    shader.uniforms.folds = { value: mask }
    shader.uniforms.depths = { value: strength }
    shader.fragmentShader = `
      uniform sampler2D folds, poreMap;
      uniform float poreDepth, lidClosure;
      uniform vec3 depths;
      uniform vec3 shopBounce;
      float crease(vec2 uv) { return dot(texture2D(folds, uv).rgb, depths); }
    ` + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      #ifdef USE_NORMALMAP_TANGENTSPACE
        vec2 at = (vNormalMapUv * 2400.0 - vec2(800.,320.)) / vec2(800.,600.);
        vec2 stepUV = vec2(1.5) / vec2(800.,600.);
        vec2 slope = vec2(
          crease(at + vec2(stepUV.x,0.)) - crease(at - vec2(stepUV.x,0.)),
          crease(at + vec2(0.,stepUV.y)) - crease(at - vec2(0.,stepUV.y))
        );
        // Positive mask values mean negative height. Normals point into the fold.
        vec2 p = vNormalMapUv * 1200.0 - vec2(600.,140.);
        p.x = abs(p.x);
        float cheek = 1. - smoothstep(.45,1.,length((p-vec2(112.,270.))/vec2(78.,59.)));
        float nose = 1. - smoothstep(.45,1.,length((p-vec2(0.,244.))/vec2(45.,49.)));
        float forehead = 1. - smoothstep(.50,1.,length((p-vec2(0.,100.))/vec2(172.,75.)));
        vec2 grain = texture2D(poreMap, vNormalMapUv*31.).rg * 2. - 1.;
        // Larger pores remain readable when the fine field reaches its mip limit.
        vec3 cavity = texture2D(poreMap, vNormalMapUv*8. + vec2(.31,.47)).rgb;
        vec2 large = cavity.rg * 2. - 1.;
        float zone = poreDepth * (cheek + nose + .52 * forehead);
        // The lash line is painted onto the rim of the open eye. Blend only
        // the strip of skin above it, which stretches as the eyelid drops.
        float lid = 1. - smoothstep(.55,1.,length((p-vec2(83.,194.))/vec2(45.,25.)));
        vec2 skinSample = vec2(vMapUv.x, (140. + 173. + .14*(p.y-194.))/1200.);
        vec3 lidTone = texture2D(map, skinSample, 2.).rgb * diffuse;
        ${fitted ? `
        float fold = 1. - smoothstep(.69, 1., length((p - vec2(82.,181.)) / vec2(44.,17.)));
        diffuseColor.rgb = mix(diffuseColor.rgb, lidTone, .84 * lidClosure * fold);
        // Keep the thin shadow where the upper and lower rims meet.
        float corner = abs(p.x - 81.) / 32.;
        float edge = abs(p.y - 200.) + 6.4 * corner * corner;
        float lash = 1. - smoothstep(11.4, 18.3, edge);
        diffuseColor.rgb *= 1. - lidClosure * lash * .561 * (1. - smoothstep(.64, 1., corner));
        ` : 'diffuseColor.rgb = mix(diffuseColor.rgb, lidTone, .88 * lidClosure * lid);'}
        diffuseColor.rgb *= 1. - .58 * texture2D(roughnessMap,vRoughnessMapUv).r * (1.-lidClosure*lid);
        slope += (grain * 1.3 + large * 1.2) * zone;
        diffuseColor.rgb *= 1. - zone * (.28 * length(large) + .76 * cavity.b);
        normal = normalize(normal + tbn * vec3(slope,0.));
        normal = normalize(mix(normal, nonPerturbedNormal, .82 * lid * lidClosure));
        diffuseColor.rgb *= 1. - .195 * min(1.,crease(at));
      #endif
    `).replace('#include <opaque_fragment>', `
      if (shopBounce.y > 0.) {
        vec3 up = mat3(viewMatrix) * normalize(vec3(1., 2., -1.));
        float wrap = clamp(.2 + .8 * dot(normal,up),0.,1.);
        vec3 soft = diffuseColor.rgb * mix(vec3(.32,.24,.20),vec3(1.2,1.04,.9),wrap);
        outgoingLight = outgoingLight * shopBounce.x + shopBounce.y * soft;
      }
      if (shopBounce.z > 0.) {
        // Keep flat pigment separate from surface relief. Compare neighbouring
        // mip levels so the contrast correction fades with distance.
        vec3 base = texture2D(map, vMapUv, -.45).rgb;
        vec3 broad = texture2D(map, vMapUv, 2.2).rgb;
        float pigment = dot(base - broad, vec3(.2126,.7152,.0722));
        float localTone = dot(broad, vec3(.2126,.7152,.0722));
        float detail = clamp(pigment / (localTone + .045), -.62, .32);
        vec2 faceUV = (vMapUv * 1200. - vec2(600.,346.)) / vec2(194.,195.);
        float face = 1. - smoothstep(.78, 1., length(faceUV));
        float closeView = 1. - smoothstep(1.1, 2.4, length(vViewPosition));
        outgoingLight *= 1. + shopBounce.z * detail * face * closeView;
      }
      #include <opaque_fragment>
    `)
  }
  material.customProgramCacheKey = () => fitted ? 'fitted-skin' : 'face-relief-v3'
  material.needsUpdate = true
  material.addEventListener('dispose', () => { mask.dispose(); tile.dispose(); finish.dispose() })
  return (pose: Record<string, number>) => {
    blink.value = pose.blink ?? 0
    const action = (key: string) => motion * (pose[key] ?? 0)
    strength.set(
      .65 * rest + .78 * action('brows') + .36 * action('worry'),
      .44 * rest + .80 * action('knit') + .29 * action('worry'),
      .32 * rest + .45 * action('cheeks') + .40 * action('smile') + .10 * action('blink'),
    )
  }
}
