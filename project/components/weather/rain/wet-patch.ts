import * as T from 'three'
import { patina } from '../../../materials/patina'

// Rain on open ground: a thin damp film everywhere, darker soaked patches, and standing water in the hollows and
// along the two long sides. The layer adds only what water reflects and takes light from what lies under it, so the
// paving, markings and litter stay visible through it.

const shared = `
  uniform sampler2D wetGrain;
  uniform float wet, falling, rippleTime;
  uniform bool pool;
  uniform vec2 halfSize;
  varying vec2 wetSt;
  varying vec3 wetPoint;

  // One drop to a cell, spreading as a ring that dies away. Returns the slope it gives the water.
  vec2 dropRing(vec2 p){
    vec2 cell = floor(p);
    float h = fract(sin(dot(cell, vec2(12.9898, 78.233)))*43758.5453);
    float age = fract(rippleTime*1.6 + h);
    vec2 d = fract(p) - .5 - (vec2(fract(h*13.7), fract(h*71.3)) - .5)*.24;
    float r = length(d) + 1e-4;
    float x = (r - age*.34)*38.;
    return d/r * sin(x)*exp(-x*x*.12)*(1.-age)*(1.-age);
  }`

// Where the water lies, how rough it is and which way it faces. Worked out before the lights are.
const surface = `
  vec2 ground = wetPoint.xz;
  float broad = texture2D(wetGrain, ground*.083).r;
  float middle = texture2D(wetGrain, mat2(.8, .6, -.6, .8)*ground*.237 + .37).r;
  float fine = texture2D(wetGrain, ground*.91).r;
  // Metres in from the edge of the open ground.
  vec2 inside = (1. - abs(wetSt*2. - 1.))*halfSize;
  float longSide = halfSize.x < halfSize.y ? inside.x : inside.y;
  vec2 at = ground*2.3;
  float here = texture2D(wetGrain, at).r;
  float level = broad*.62 + middle*.38 + (fine - .5)*.09 + .07*(1. - smoothstep(.12, .75, longSide));
  float edge = smoothstep(.02, .3, min(inside.x, inside.y) + (fine - .5)*.3);
  // In a narrow passage the damp reaches the sides in fingers. Keep the ends
  // soft where one length of paving gives way to the next.
  float passage = pool ? 0. : 1. - smoothstep(.7, 1.4, min(halfSize.x, halfSize.y));
  float across = longSide + (middle - .5)*.32 + (fine - .5)*.18;
  float along = halfSize.x < halfSize.y ? inside.y : inside.x;
  float margin = smoothstep(0., .035, longSide)*smoothstep(-.055, .15, across);
  edge = mix(edge, margin*smoothstep(0., .24, along), passage);
  if (pool) edge = 1. - smoothstep(.58, .97, length(wetSt*2. - 1.) + (fine - .5)*.45);
  // Water creeps out from the hollows as it rains, and draws back into them as it dries.
  // Grit that stands above the water breaks its outline. Lower strips near
  // the sides hold a little water after the middle has drained.
  float runnel = 1. - smoothstep(.025, .14, abs(across - .14));
  level += passage*(.045*runnel + .16*(fine - .5) - .12*(here - .5));
  float blur = fwidth(level)*mix(1., .55, passage);
  float soakAt = mix(.64, .48, wet), poolAt = mix(.72, .572, wet);
  float soaked = smoothstep(soakAt - .045 - blur, soakAt + .035 + blur, level);
  float water = smoothstep(poolAt - .008 - blur, poolAt + .008 + blur, level);
  float shown = smoothstep(0., .25, wet)*edge;

  // Grit breaks up the film on damp paving. Standing water lies flat over it.
  vec2 tilt = vec2(texture2D(wetGrain, at + vec2(.006, 0.)).r - here,
    texture2D(wetGrain, at + vec2(0., .006)).r - here)*1.6;
  float near = 1. - smoothstep(.006, .022, length(fwidth(ground)));
  // A little surface relief still shows through the shallow lip of a pool.
  float shallow = passage*water*(1. - smoothstep(poolAt, poolAt + .085, level));
  tilt *= 1. - water + .26*shallow;
  tilt += (dropRing(ground*5.) + dropRing(ground*6.7 + 17.3))*.2*falling*near*water;
  vec3 worldNormal = normalize(vec3(-tilt.x, 1., -tilt.y));
  roughnessFactor = mix(mix(.46, .3, soaked), .11, water) + .075*shallow;`

// The sky in the water, added to the lamps' glints. The fog here thins the whole layer, since what lies under it
// has its own fog already.
const reflection = `
  vec3 toEye = normalize(cameraPosition - wetPoint);
  float fresnel = .02 + .98*pow(1. - clamp(dot(worldNormal, toEye), 0., 1.), 5.);
  float shine = mix(mix(.12, .4, soaked), 1., water);
  float mirror = min(.6, fresnel)*shine;
  vec3 glint = gl_FragColor.rgb*shine;
  float haze = 0.;
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      haze = 1. - exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
    #else
      haze = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    // A low ray meets walls, a steep one the sky. Their shapes show only as broken light and shade.
    vec3 ray = reflect(-toEye, worldNormal);
    float above = texture2D(wetGrain, ray.xz/(abs(ray.y) + .35)*.21 + ground*.03).r;
    glint += fogColor*mirror*mix(.45, 1.3, smoothstep(.02, .5, ray.y))*(.45 + 1.1*smoothstep(.38, .62, above));
  #endif
  float dark = mix(mix(.13, .34, soaked), .48, water);
  float clear = (1. - haze)*shown;
  gl_FragColor = vec4(min(glint, vec3(.85))*clear, (1. - (1. - dark)*(1. - mirror*.6))*clear);`

// What moves in the shader, by material. The WebGPU renderer draws the same water from it (apps/native-wet-patch.ts).
type Water = { wetGrain: { value: T.Texture }, wet: { value: number }, falling: { value: number }, rippleTime: { value: number },
  pool: { value: boolean }, halfSize: { value: T.Vector2 } }
export const wetPatches = new WeakMap<T.Material, Water>()

export function wetPatch(scene: T.Object3D, x: number, z: number, width: number, depth: number, pool: boolean) {
  const size = new T.Vector2(width + (pool ? .53 : 0), depth + (pool ? .14 : 0))
  const uniforms: Water = {
    wetGrain: {value: patina}, wet: {value: 0}, falling: {value: 0}, rippleTime: {value: 0},
    pool: {value: pool}, halfSize: {value: size.clone().multiplyScalar(.5)},
  }
  // Black takes no diffuse light: only the glints of the lamps and sun are left.
  const material = new T.MeshStandardMaterial({
    color: '#000000', metalness: 0, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
  })
  wetPatches.set(material, uniforms)
  material.customProgramCacheKey = () => 'rain-wet-patch'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec2 wetSt; varying vec3 wetPoint;\n' + shader.vertexShader
      .replace('#include <project_vertex>', `#include <project_vertex>
        wetSt = uv;
        wetPoint = (modelMatrix*vec4(transformed, 1.)).xyz;`)
    shader.fragmentShader = shared + '\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + surface)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(worldNormal, 0.)).xyz);')
      .replace('#include <fog_fragment>', reflection)
  }
  const patch = new T.Mesh(new T.PlaneGeometry(size.x, size.y), material)
  patch.rotation.x = -Math.PI/2
  patch.position.set(x,.005,z)
  scene.add(patch)
  let film = -1
  return (dt: number, rain: number) => {
    const target = Math.sqrt(rain)
    if (film < 0) film = target
    film = T.MathUtils.damp(film, target, target > film ? .9 : .12, dt)
    patch.visible = film > .008
    uniforms.wet.value = film
    uniforms.falling.value = Math.min(1, rain*2)
    // Wrapped on a whole number of drops, so the rings do not jump.
    uniforms.rippleTime.value = (uniforms.rippleTime.value + dt) % 100
  }
}
