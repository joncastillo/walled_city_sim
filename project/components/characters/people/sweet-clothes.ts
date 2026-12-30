import * as T from 'three'
import type { Person } from '.'
import { bareArms } from './wrapper-arms'
import { workClothes } from './work-clothes'

// Keep the stripes in bind space. The plain panel above the bands can
// fold as the thigh turns without stretching the stripes across the seat.
function knit(material: T.MeshPhysicalMaterial) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-striped'
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float row = (cut.y + .001 * sin(cut.x * 97. + cut.z * 74.)) * 53.;
      float width = min(.32, max(.009, fwidth(row) * .6));
      float band = 1. - smoothstep(.105 - width, .105 + width, abs(fract(row) - .5));
      band *= 1. - smoothstep(.413, .426, cut.y);
      vec3 denim = mix(vec3(.332,.394,.407), vec3(.044,.062,.088), band);
      float hem = 1. - smoothstep(.0004,.0011,abs(cut.y - .357));
      diffuseColor.rgb = denim * (.72 + .53 * diffuseColor.g) * (1. - .27 * hem);
    `)
  }
}

// Keep the planted shoe intact and bring back some of the volume lost
// when the two sides of the knee fold together in linear skinning.
function legs(geometry: T.BufferGeometry) {
  const { position } = geometry.attributes
  const { smoothstep } = T.MathUtils
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const shin = smoothstep(y, .086, .17) * (1 - smoothstep(y, .26, .34))
    const cap = smoothstep(y, .292, .367) * (1 - smoothstep(y, .376, .445))
    const front = 1 - smoothstep(z, -.013, .019)
    const side = Math.sign(x)
    const centre = side * (.087 - .01 * smoothstep(y, .103, .351))
    position.setXYZ(i, x + (x - centre) * (.17 * shin + .062 * cap), y, z + (z - .041) * .08 * shin - .017 * cap * front)
  }
  geometry.computeVertexNormals()
}

// These are separate meshes on the same skeleton. Their sleeve edges
// share UV coordinates but differ in position by up to two millimetres.
function meetSleeve(limbs: T.BufferGeometry, shirt: T.BufferGeometry) {
  const edge = (mesh: T.BufferGeometry) => {
    const { uv, position } = mesh.attributes
    const indices: number[] = []
    for (let i = 0; i < uv.count; i++) {
      const u = Math.abs(uv.getX(i) - .5)
      if (position.getY(i) > .9 && Math.abs(u - .17035) < .00035) indices.push(i)
    }
    return indices.sort((a, b) => Math.sign(position.getX(a)) - Math.sign(position.getX(b)) || uv.getY(a) - uv.getY(b))
  }
  const arm = edge(limbs), cuff = edge(shirt)
  if (arm.length !== 42 || cuff.length !== 42) throw Error('Check the short sleeves on the child cast')
  for (let i = 0; i < arm.length; i++) {
    for (const name of ['position', 'skinIndex', 'skinWeight']) {
      const a = limbs.attributes[name], b = shirt.attributes[name]
      for (let k = 0; k < b.itemSize; k++) a.setComponent(arm[i], k, b.getComponent(cuff[i], k))
    }
  }
}

export function sweetClothes(child: Person) {
  const mesh = (slot: string) => child.model.getObjectByName('mei' + slot) as T.SkinnedMesh
  const limbs = mesh('Limbs'), arms = limbs.material as T.MeshPhysicalMaterial
  limbs.geometry = limbs.geometry.clone()
  meetSleeve(limbs.geometry, mesh('Top').geometry)
  const hand = bareArms(limbs, arms)
  const tone = new T.Color('#b58c77')
  arms.color.setRGB(tone.r / hand.r, tone.g / hand.g, tone.b / hand.b)
  arms.emissiveMap = arms.map
  arms.emissive.copy(arms.color).multiplyScalar(.042)
  const pants = mesh('Bottom'), shorts = pants.material as T.MeshPhysicalMaterial
  pants.geometry = workClothes(pants.geometry, shorts, true, { childHeight: 1.31, tone })
  legs(pants.geometry)
  knit(shorts)
}
