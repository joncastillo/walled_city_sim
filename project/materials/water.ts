// Clear still water in a basin, pail or bowl, for a flat disc of any size. Clear water is all but invisible by its
// own colour, so it is drawn by what gives it away: the room's lamp and window mirrored in it (and broken by slow
// ripples), a bright curl where it meets the vessel, and the wavering net of light it throws on the bottom, which
// shifts against the surface as the eye moves. A level rectangle does too, for a trough, when `square` is set.
import * as T from 'three'

const declare = /* glsl */ `
uniform float waterTime, waterRadius, waterDepth, waterFreeboard, waterAspect;
uniform vec3 waterWall, waterRim;
#ifdef WATER_CUP
uniform vec4 waterCup;
#endif
varying vec2 vWaterAt;
varying vec3 vWaterWorld;
`

const functions = /* glsl */ `
// Slope of the surface: two slow rings from off-centre drips and a shiver across the whole disc.
vec2 slope(vec2 p, float t) {
  vec2 a = p - vec2(.32, -.18), b = p - vec2(-.45, .34);
  float ra = length(a) + 1e-4, rb = length(b) + 1e-4;
  vec2 s = a / ra * cos(ra * 26. - t * 3.1) * exp(-ra * 1.6) * .55 + b / rb * cos(rb * 19. - t * 2.3) * exp(-rb * 1.9) * .4;
  s += vec2(cos(p.x * 9. + p.y * 4. + t * 1.3), cos(p.y * 11. - p.x * 3. - t * 1.7)) * .16;
  return s;
}

// How far out a point lies: 1 where the surface meets the vessel.
float outward(vec2 p) {
#ifdef WATER_SQUARE
  return max(abs(p.x), abs(p.y) / waterAspect);
#else
  return length(p);
#endif
}

vec4 water() {
  vec2 p = vWaterAt;
  float r = outward(p);
  vec3 view = normalize(cameraPosition - vWaterWorld);
  // The eye's direction in the disc's own axes, whatever way the vessel has been turned or its mesh moved.
  mat2 toDisc = mat2(dFdx(p), dFdy(p)) * inverse(mat2(dFdx(vWaterWorld.xz), dFdy(vWaterWorld.xz)));
  vec2 toEye = normalize(toDisc * view.xz + vec2(1e-6)) * length(view.xz);
  vec2 s = slope(p, waterTime);
  vec3 n = normalize(vec3(-s.x * .1, 1., -s.y * .1));
  float facing = clamp(dot(view, n), 0., 1.);
  float fresnel = .02 + .98 * pow(1. - facing, 5.);

  // What the surface mirrors: follow the bounced line of sight until it leaves the disc. Still low there, it has
  // struck the vessel's own wall above the water; higher, it goes on into the room.
  vec2 way = -toEye / max(length(toEye), 1e-3) + s * .09;
  way /= length(way);
#ifdef WATER_SQUARE
  vec2 gap = (vec2(1., waterAspect) - sign(way) * p) / max(abs(way), vec2(1e-4));
  float run = max(min(gap.x, gap.y), 0.);
#else
  float along = dot(p, way);
  float run = -along + sqrt(max(along * along + 1. - dot(p, p), 0.));
#endif
  float rise = run * waterRadius * view.y / max(length(view.xz), .05);
  float wall = 1. - smoothstep(waterFreeboard * .85, waterFreeboard * 1.15, rise);
  // In the room: the fluorescent tube, short in so small a mirror, broken in two by the ripples.
  vec2 at = p + way * -.1 + s * .07 - vec2(-.22, -.3);
  at = mat2(.9, .44, -.44, .9) * at;
#ifdef WATER_CUP
  // A second, nearer wall can hide the lamp. Trace the reflected ray to the near side of the cup.
  vec2 delta = p * waterRadius - waterCup.xy;
  float forward = -dot(delta, way);
  float squareGap = waterCup.z * waterCup.z - dot(delta, delta) + forward * forward;
  float distanceToCup = max(0., forward - sqrt(max(squareGap, 0.)));
  float height = distanceToCup * view.y / max(length(view.xz), .05);
  float cup = step(0., forward) * smoothstep(0., .00025, squareGap)
    * (1. - smoothstep(.85, 1., height / waterCup.w));
  // A longer stretch of the tube on the open side of the pail.
  at -= vec2(.63, .18);
  float tube = (1. - smoothstep(.006, .041, abs(at.y + .045 * s.x))) * (1. - smoothstep(.19, .34, abs(at.x)));
  tube *= (1. - cup) * (1. - wall) * (.47 + .22 * s.y);
#else
  float tube = (1. - smoothstep(.012, .045, abs(at.y))) * (1. - smoothstep(.1, .17, abs(at.x))) * smoothstep(.0, .035, abs(at.x - .03));
#endif
  // The water itself takes a little of the light, more towards the sides.
  float tilt = dot(s, vec2(.6, -.8));
  float take = clamp(.1 + .14 * smoothstep(.3, 1., r) - tilt * .12, 0., .5);
  vec3 under = vec3(.06, .11, .1);
  // The mirrored rim is the clearest sign of all: a coherent ring of its colour just beyond the mirrored wall.
  float rim = (1. - smoothstep(waterFreeboard * 1.45, waterFreeboard * 1.65, rise)) * (1. - wall);
  float mirror = clamp(.2 + fresnel * 2. + wall * .28 + rim * .42 + tilt * .14, 0., .8);
  vec3 seen = mix(vec3(.07, .06, .048) + vec3(.1, .085, .065) * clamp(tilt * 1.4 + .3, 0., 1.),
    waterWall * (.3 + .55 * clamp(rise / waterFreeboard, 0., 1.)), wall);
  seen = mix(seen, waterRim * .8, rim);
#ifdef WATER_CUP
  seen = mix(seen, vec3(.035, .11, .21) * (.5 + height / waterCup.w), cup);
  mirror = max(mirror, cup * .56);
  float edge = length(delta) - waterCup.z;
  mirror = max(mirror, .65 * (1. - smoothstep(.001, .004, edge)));
#endif
  mirror = max(mirror, tube * .8);
  seen = mix(seen, vec3(2.4, 2.55, 2.5), tube);

  // Where it meets the vessel the surface curls up: a dark hair line, uneven, with a few small catches of light.
  float round_ = atan(p.y, p.x);
  float wander = .004 * sin(round_ * 9.) + .003 * sin(round_ * 23. + 2.);
  float shade = smoothstep(.93 + wander, .975 + wander, r) * (.45 + .55 * pow(.5 + .5 * sin(round_ * 3. - .7), 2.));
  float curl = smoothstep(.975 + wander, .99 + wander, r) * pow(max(0., sin(round_ * 4. + 1.3 + sin(round_ * 7.) * 1.1)), 8.);

  // Faint light gathered onto the bottom by the ripples, shifting against the surface as the eye moves.
  vec2 bottom = p - toEye / max(view.y, .3) * (waterDepth / waterRadius) * .72 + s * .03;
  float web = abs(sin(bottom.x * 7.2 + sin(bottom.y * 5.1 + waterTime * .9) * 1.9)) * abs(sin(bottom.y * 6.4 + sin(bottom.x * 4.3 - waterTime * .7) * 2.1));
  float light = pow(1. - web, 6.) * (1. - smoothstep(.7, 1., outward(bottom))) * .035 * (1. - mirror);

  take = clamp(take + shade * .5, 0., .75);
  float alpha = 1. - (1. - take) * (1. - mirror);
  vec3 add = under * take * (1. - mirror) + seen * mirror + vec3(1., .96, .82) * light + vec3(1.3, 1.34, 1.32) * curl;
  alpha = clamp(alpha + light * .5 + curl * .6, 0., .97);
  return vec4(add / max(alpha, .001), alpha);
}
`

// Metres from the surface down to the bottom and up to the rim, and the colour of the wall between.
export type Vessel = {
  depth: number
  freeboard: number
  wall: string
  rim: string
  square?: boolean
  // Centre x,z relative to the disc, radius and height above water, in metres.
  cup?: T.Vector4
}

// Gives the mesh, a level disc, the water above.
// It stays a standard material, so code that lights or tints a whole part can treat it like the rest.
export function asWater(mesh: T.Mesh, { depth, freeboard, wall, rim, square, cup }: Vessel) {
  mesh.geometry.computeBoundingBox()
  const box = mesh.geometry.boundingBox!
  const material = new T.MeshStandardMaterial({
    name: (mesh.material as T.Material).name, color: 0, roughness: .06,
    transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide,
  })
  // Where each point lies on the disc, in radii from its middle. A rectangle counts in half its width.
  const radius = (box.max.x - box.min.x) / 2, centre = box.getCenter(new T.Vector3()), at = mesh.geometry.getAttribute('position')
  const offsets = new Float32Array(at.count * 2)
  for (let i = 0; i < at.count; i++) offsets.set([(at.getX(i) - centre.x) / radius, (at.getZ(i) - centre.z) / radius], i * 2)
  mesh.geometry.setAttribute('waterAt', new T.BufferAttribute(offsets, 2))
  const uniforms = { waterTime: { value: 0 }, waterRadius: { value: radius }, waterDepth: { value: depth }, waterFreeboard: { value: freeboard }, waterWall: { value: new T.Color(wall) }, waterRim: { value: new T.Color(rim) }, waterAspect: { value: (box.max.z - box.min.z) / 2 / radius } }
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    if (cup) {
      shader.defines = { ...shader.defines, WATER_CUP: 1 }
      shader.uniforms.waterCup = { value: cup }
    }
    shader.vertexShader = 'attribute vec2 waterAt;\n' + declare + shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
vWaterAt = waterAt;
vWaterWorld = (modelMatrix * vec4(position, 1.)).xyz;`)
    // The lamps' own glints are kept and everything else is the water's.
    shader.fragmentShader = (square ? '#define WATER_SQUARE\n' : '') + declare + shader.fragmentShader.replace('void main() {', functions + 'void main() {')
      .replace('#include <opaque_fragment>', `vec4 wet = water();
outgoingLight = wet.rgb + min(reflectedLight.directSpecular, vec3(1.5)) / max(wet.a, .2);
diffuseColor.a = wet.a;
#include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => (square ? 'water-square' : 'water') + (cup ? '-cup' : '')
  material.onBeforeRender = () => { uniforms.waterTime.value = performance.now() / 1000 % 3600 }
  // A copy would lose the shader, and water has nothing a copy could change.
  material.clone = () => material
  mesh.material = material
  mesh.castShadow = false
}
