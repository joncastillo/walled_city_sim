// Gloss enamel brushed onto steel tube: the bunk frames and folding table legs of the acupuncturist's home.
// The Blender parts give these tubes one colour and no UVs along them, so the wear is worked out in the shader:
// chips by world position, so no two tubes match, and rubbing by position in the piece's own frame (metres,
// feet on y 0), so paint is thin where hands, feet and bedding meet it and rust climbs from the floor.
// No photo shows this home. The wear follows how such a frame is used, not a recorded object.
import * as T from 'three'

type XYZ = [number, number, number]
/** A place that gets rubbed: a line from a to b in the piece's frame, how far round it the wear reaches, how hard (0-1). */
export type Rub = [a: XYZ, b: XYZ, reach: number, amount: number]

const f = (n: number) => n.toFixed(4)
const vec = (p: XYZ) => `vec3(${p.map(f).join(', ')})`

const noise = `varying vec3 vTubeAt, vTubeWorld;
  float tubeHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float tubeNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    vec3 j = i + vec3(0, 0, 1);
    float za = mix(mix(tubeHash(i), tubeHash(i + vec3(1,0,0)), f.x), mix(tubeHash(i + vec3(0,1,0)), tubeHash(i + vec3(1,1,0)), f.x), f.y);
    float zb = mix(mix(tubeHash(j), tubeHash(j + vec3(1,0,0)), f.x), mix(tubeHash(j + vec3(0,1,0)), tubeHash(j + vec3(1,1,0)), f.x), f.y);
    return mix(za, zb, f.z);
  }
  float tubeRub(vec3 p, vec3 a, vec3 b, float reach) {
    vec3 pa = p - a, ba = b - a;
    return 1. - smoothstep(reach * .4, reach, length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)));
  }\n`

const grip = ([a, b, reach, amount]: Rub) => `tubeGrip = max(tubeGrip, ${f(amount)} * tubeRub(vTubeAt, ${vec(a)}, ${vec(b)}, ${f(reach)}));`

// The coat, from the top down: dust on upward faces, paint with a raised lip round each chip, the old undercoat,
// then steel kept bright by hands or rusted where nothing touches it.
const coat = (rubs: Rub[]) => `#include <map_fragment>
  float tubeGrip = 0.;
  ${rubs.map(grip).join('\n  ')}
  float tubeDamp = 1. - smoothstep(.02, .2, vTubeAt.y);
  float tubeCoat = tubeNoise(vTubeWorld * 150.);
  float tubeSoil = tubeNoise(vTubeWorld * 9.) * .65 + tubeNoise(vTubeWorld * 31.) * .35;
  float tubeField = tubeNoise(vTubeWorld * 70.) * .6 + tubeNoise(vTubeWorld * 190.) * .4;
  float tubeEdge = mix(.76, .56, clamp(tubeGrip + tubeDamp * .55, 0., 1.)) - (tubeNoise(vTubeWorld * 6. + 3.) - .5) * .12;
  float tubeChip = smoothstep(tubeEdge, tubeEdge + .03, tubeField);
  float tubeBare = smoothstep(tubeEdge + .05, tubeEdge + .09, tubeField);
  float tubeLip = smoothstep(tubeEdge - .05, tubeEdge, tubeField) * (1. - tubeChip);
  float tubeRust = clamp(.85 - tubeGrip * 1.1 + tubeDamp, 0., 1.);
  float tubeUp = inverseTransformDirection(normalize(vNormal), viewMatrix).y;
  float tubeDust = smoothstep(.35, .95, tubeUp) * (1. - tubeGrip) * (.45 + .4 * tubeNoise(vTubeWorld * 22.));
  vec3 tubePaint = diffuseColor.rgb * (.9 + .2 * tubeCoat) * (1. - smoothstep(.46, .8, tubeSoil) * .3) * (1. - .22 * tubeGrip);
  tubePaint = mix(tubePaint, tubePaint * vec3(.8, .62, .42), tubeDamp * .5 * tubeNoise(vTubeWorld * 14. + 3.));
  tubePaint *= 1. + .3 * tubeLip;
  vec3 tubeMetal = mix(vec3(.13, .125, .12), mix(vec3(.11, .04, .015), vec3(.24, .1, .035), tubeNoise(vTubeWorld * 320.)), tubeRust);
  diffuseColor.rgb = mix(mix(tubePaint, vec3(.33, .31, .26), tubeChip * .8), tubeMetal, tubeBare);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .26, .2), tubeDust * (1. - tubeBare * .5) * .5);`

const sheen = `#include <roughnessmap_fragment>
  roughnessFactor *= (.8 + .4 * tubeCoat) * (1. - .3 * tubeGrip);
  roughnessFactor = mix(roughnessFactor, mix(.32, .95, tubeRust), tubeBare);
  roughnessFactor = mix(roughnessFactor, .95, tubeDust * .7);`

const metal = `#include <metalnessmap_fragment>
  metalnessFactor = mix(metalnessFactor, mix(.85, .1, tubeRust), tubeBare);`

// The paint film stands proud of the metal. Heights are in metres, a little thicker than life so the step reads,
// and fade with distance, where a step this fine would only glitter.
const relief = `#include <normal_fragment_maps>
  float tubeHigh = ((1. - tubeChip) * .0005 + tubeLip * .00015 + tubeCoat * .00012) * (1. - smoothstep(.8, 2.5, length(vViewPosition)));
  vec3 tubeAcross = dFdx(-vViewPosition), tubeDown = dFdy(-vViewPosition);
  vec3 tubeR1 = cross(tubeDown, normal), tubeR2 = cross(normal, tubeAcross);
  float tubeDet = dot(tubeAcross, tubeR1);
  if (abs(tubeDet) > 0.) normal = normalize(abs(tubeDet) * normal - sign(tubeDet) * (dFdx(tubeHigh) * tubeR1 + dFdy(tubeHigh) * tubeR2));`

function finish(source: T.MeshStandardMaterial, key: string, rubs: Rub[]) {
  // Paint is not a metal: the model's metalness was only there for shine.
  const made = new T.MeshStandardMaterial({ color: source.color, roughness: .38, metalness: Math.min(source.metalness, .12) })
  made.name = source.name
  made.userData.textured = true
  made.onBeforeCompile = shader => {
    const place = '#include <project_vertex>\n  vTubeAt = tubeAt;\n  vTubeWorld = (modelMatrix * vec4(transformed, 1.)).xyz;'
    const head = 'attribute vec3 tubeAt;\nvarying vec3 vTubeAt, vTubeWorld;\n'
    shader.vertexShader = head + shader.vertexShader.replace('#include <project_vertex>', place)
    shader.fragmentShader = noise + shader.fragmentShader.replace('#include <map_fragment>', coat(rubs))
      .replace('#include <roughnessmap_fragment>', sheen).replace('#include <metalnessmap_fragment>', metal)
      .replace('#include <normal_fragment_maps>', relief)
  }
  made.customProgramCacheKey = () => 'acu-tube-paint-' + key
  return made
}

/** Repaints every mesh under `piece` whose material name matches `tubes`. Call while the piece still stands at its
 *  own origin: each vertex keeps its place in the piece's frame, which the game's batching then leaves alone. */
export function paintTubes(piece: T.Object3D, tubes: RegExp, key: string, rubs: Rub[]) {
  piece.updateMatrixWorld(true)
  const made = new Map<T.Material, T.Material>(), p = new T.Vector3()
  piece.traverse(o => {
    const mesh = o as T.Mesh, source = mesh.material as T.MeshStandardMaterial
    if (!mesh.isMesh || Array.isArray(source) || !source.isMeshStandardMaterial || !tubes.test(source.name)) return
    // The loaded part shares its geometry with every other copy: only this one gets the extra attribute.
    const geometry = mesh.geometry = mesh.geometry.clone(), points = geometry.attributes.position
    const at = new Float32Array(points.count * 3)
    for (let i = 0; i < points.count; i++) p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld).toArray(at, i * 3)
    geometry.setAttribute('tubeAt', new T.BufferAttribute(at, 3))
    if (!made.has(source)) made.set(source, finish(source, key + '-' + made.size, rubs))
    mesh.material = made.get(source)!
  })
}
