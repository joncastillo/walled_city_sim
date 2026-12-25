// What the two walkers of city2 wear that the shared figures do not: tucked shirt and white sneakers on the young
// man; a loose buttoned blouse and a short permed head on the woman. All worked from the unposed body, so it
// stays put on the figure as it moves.
import * as T from 'three'
import { random } from '../../../engine/objects'

type Shader = Parameters<T.Material['onBeforeCompile']>[0]

function meshes(model: T.Object3D, slot: RegExp) {
  const found: T.SkinnedMesh[] = []
  model.traverse(o => { if (o instanceof T.SkinnedMesh && slot.test(o.name)) found.push(o) })
  return found
}

// Adds to a mesh's shader after whatever it already does, with the unposed position in vRest.
function patch(mesh: T.SkinnedMesh, key: string, fragment: string, vertex = '', uniforms: Record<string, T.IUniform> = {}) {
  const material = mesh.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, was = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: Shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    const declare = 'varying vec3 vRest;\n' + Object.keys(uniforms).map(name => `uniform vec3 ${name};\n`).join('')
    shader.vertexShader = declare + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${vertex}
      vRest = position;`)
    shader.fragmentShader = declare + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${fragment}`)
  }
  material.customProgramCacheKey = () => was + key
}

// The man's top carries his shoes as well as his shirt. The shirt is tucked at the waist, so its tail is left out
// and the trousers show; the shoes are white leather sneakers with a grey sole and a dark heel tab.
export function tuckedWithSneakers(model: T.Object3D) {
  for (const mesh of meshes(model, /Top$/)) patch(mesh, '-sneakers', `
    if (vRest.y < .875 && vRest.y > .17) discard;
    if (vRest.y < .985 && vRest.y > .5) diffuseColor.rgb = vec3(.052, .13, .29);
    if (vRest.y <= .17) {
      vec3 leather = vec3(.74, .73, .69);
      if (vRest.y < .024) leather = vec3(.3, .29, .26);
      if (vRest.y > .05 && vRest.y < .105 && vRest.z > .035) leather = vec3(.03, .035, .06);
      // Scuffed grey towards the welt.
      diffuseColor.rgb = leather * (.82 + .18 * smoothstep(.02, .07, vRest.y));
      totalEmissiveRadiance = leather * .06;
    }`)
}

// A plain loose blouse in place of the figure's own top: a button band, a turned collar and soft folds.
export function blouse(model: T.Object3D, color: string) {
  for (const mesh of meshes(model, /Top$/)) {
    const material = mesh.material as T.MeshPhysicalMaterial
    material.map = material.emissiveMap = null
    material.color.set(color)
    material.emissive.set(color).multiplyScalar(.08)
    material.roughness = .9
    material.needsUpdate = true
    patch(mesh, '-blouse', `
      float fold = sin(vRest.x * 71.0 + sin(vRest.y * 19.0) * 2.0) * sin(vRest.y * 9.0 + vRest.x * 23.0);
      float shade = 1.0 + .09 * fold;
      if (vRest.z < 0.0 && vRest.y < 1.33) {
        if (abs(abs(vRest.x) - .014) < .0022) shade *= .72;
        if (length(vec2(vRest.x, mod(vRest.y, .075) - .037)) < .0065) shade *= .45;
      }
      diffuseColor.rgb *= shade;
      totalEmissiveRadiance *= shade;`,
    // Cut fuller than the body it covers.
    'transformed += normal * .009 * smoothstep(.76, .9, position.y) * (1.0 - smoothstep(1.2, 1.3, position.y));')
  }
}

// The blouse's turned collar, standing round the base of the neck. Fit it to the unposed body.
export function collar(model: T.Object3D, chest: T.Object3D, color: string) {
  const cloth = new T.MeshStandardMaterial({ color, roughness: .9, side: T.DoubleSide })
  cloth.emissive.set(color).multiplyScalar(.08)
  const band = new T.Mesh(new T.CylinderGeometry(.052, .088, .046, 28, 2, true), cloth)
  band.position.set(0, 1.305, .028)
  band.scale.z = .9
  model.add(band)
  model.updateMatrixWorld(true)
  chest.attach(band)
}

// Long hair cut short and permed. The hanging length is part of the head mesh, behind the neck, so it is drawn
// in and up to the nape there; the loose strands are lifted too. Locks then break up the whole outline. The
// shaping is done in the shader and again here, to know where the locks sit.
const NAPE = 1.385, NECK = .045, HANG = .085

function bobbed(p: T.Vector3) {
  const back = T.MathUtils.smoothstep(p.z, NECK, NECK + .03)
  p.z -= (p.z - NECK) * .42 * back * (1 - T.MathUtils.smoothstep(p.y, 1.42, 1.5))
  // Only what hangs well behind the neck is lifted: the neck itself stays.
  if (p.y < NAPE) p.y += (NAPE - p.y) * .85 * T.MathUtils.smoothstep(p.z, HANG, HANG + .02)
  return p
}

export function perm(model: T.Object3D, head: T.Object3D) {
  // Any dark tail of hair still left below the nape is cut off; skin there is far lighter.
  for (const mesh of meshes(model, /Head$/)) patch(mesh, '-bob', `if (vRest.y < 1.37 && vRest.z > ${NECK.toFixed(3)} && dot(diffuseColor.rgb, vec3(.333)) < .09) discard;`, `
    float back = smoothstep(${NECK.toFixed(3)}, ${(NECK + .03).toFixed(3)}, position.z);
    transformed.z -= (transformed.z - ${NECK.toFixed(3)}) * .42 * back * (1.0 - smoothstep(1.42, 1.5, position.y));
    if (position.y < ${NAPE}) transformed.y += (${NAPE} - transformed.y) * .85 * smoothstep(${HANG.toFixed(3)}, ${(HANG + .02).toFixed(3)}, position.z);`)
  // The ends of the long hair and its tie are filed with the mouth and eyes; none of them are wanted behind the neck.
  for (const mesh of meshes(model, /(Mouth|Eyes)$/)) patch(mesh, '-crop', `if (vRest.z > ${NECK.toFixed(3)}) discard;`)
  const hair = meshes(model, /(Hair|Strands)$/)
  for (const mesh of hair) patch(mesh, '-perm', `if (vRest.y < 1.4) discard;`, `
    transformed.z -= (transformed.z - ${NECK.toFixed(3)}) * .42 * smoothstep(${NECK.toFixed(3)}, ${(NECK + .03).toFixed(3)}, position.z) * (1.0 - smoothstep(1.42, 1.5, position.y));
    transformed += normal * .003;`)
  const r = random(1989), spots: { p: T.Vector3, n: T.Vector3 }[] = []
  // Locks over the crown, taken from the hair cap, and over the back and sides, taken from the head.
  const sources: [T.SkinnedMesh[], (p: T.Vector3) => boolean, number][] = [
    [hair.filter(mesh => mesh.name.endsWith('Hair')), p => p.y > 1.43 && (p.z > -.005 || p.y > 1.535), 760],
    [meshes(model, /Head$/), p => p.z > NECK + .02 && p.y > 1.34 && p.y < 1.56, 1000],
  ]
  for (const [found, wanted, count] of sources) for (const mesh of found) {
    const at = mesh.geometry.attributes.position, normal = mesh.geometry.attributes.normal
    for (let k = 0, made = 0; k < 16000 && made < count; k++) {
      const i = Math.floor(r() * at.count), p = new T.Vector3().fromBufferAttribute(at, i)
      if (!wanted(p)) continue
      const n = new T.Vector3().fromBufferAttribute(normal, i)
      bobbed(p).addScaledVector(n, .001 + r() * .004)
      if (spots.some(other => other.p.distanceTo(p) < .0062)) continue
      spots.push({ p, n })
      made++
    }
  }
  // The nape, down to the collar, round the back of the neck.
  for (let i = 0; i < 420; i++) {
    const a = (r() - .5) * 3.3, y = 1.322 + r() * .072, n = new T.Vector3(Math.sin(a), 0, Math.cos(a))
    spots.push({ p: new T.Vector3(n.x * .056, y, NECK - .008 + n.z * (.05 + .2 * Math.max(0, y - 1.34))), n })
  }
  // One lock: a knot of hair, broken all over so no two sides are alike.
  const knot = new T.SphereGeometry(1, 5, 4), at = knot.attributes.position, v = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i)
    v.multiplyScalar(1 + .45 * Math.sin(v.x * 6 + v.y * 4) * Math.sin(v.y * 7 - v.z * 5) * Math.sin(v.z * 6 + v.x * 3))
    at.setXYZ(i, v.x, v.y, v.z)
  }
  knot.computeVertexNormals()
  const locks = new T.InstancedMesh(knot, new T.MeshPhysicalMaterial({ color: '#070504', roughness: .8, specularIntensity: .12 }), spots.length)
  const one = new T.Object3D()
  spots.forEach(({ p }, i) => {
    one.position.copy(p)
    one.rotation.set(r() * 6.3, r() * 6.3, r() * 6.3)
    const size = .0042 + r() * .0034
    one.scale.set(size * (.7 + r() * .5), size * (.9 + r() * .8), size * (.7 + r() * .5))
    one.updateMatrix()
    locks.setMatrixAt(i, one.matrix)
  })
  // Placed on the unposed body, then handed to the head bone so it follows every nod.
  model.add(locks)
  model.updateMatrixWorld(true)
  head.attach(locks)
}
