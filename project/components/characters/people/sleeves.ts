import * as T from 'three'
import { fitArm, foldedCuffs } from './folded-cuffs'
import type { Bones, Joint } from './skeleton'

// Shirt sleeves rolled to just below the elbow: the forearm is slimmed and painted as skin in the unposed mesh.
export function rolledSleeves(source: T.BufferGeometry, material: T.MeshPhysicalMaterial, joints: Joint[],
  rest: Map<Joint, T.Vector3>, tone?: T.Color | null, fitted = false) {
  const geometry = source.clone()
  const points = geometry.getAttribute('position'), index = geometry.getAttribute('skinIndex'), weight = geometry.getAttribute('skinWeight')
  const bare = new Float32Array(points.count).fill(-1)
  const p = new T.Vector3(), on = new T.Vector3()
  for (let i = 0; i < points.count; i++) {
    for (const side of ['L', 'R'] as const) {
      let held = 0
      for (let k = 0; k < 4; k++) {
        const joint = joints[index.getComponent(i, k)]
        if (joint?.endsWith(side) && /^(arm|elbow|hand|grip|tips|ends|thumb)/.test(joint)) held += weight.getComponent(i, k)
      }
      if (held < .5) continue
      const elbow = rest.get(`elbow${side}`)!, along = rest.get(`hand${side}`)!.clone().sub(elbow)
      p.fromBufferAttribute(points, i)
      const t = on.copy(p).sub(elbow).dot(along) / along.lengthSq()
      bare[i] = t
      if (fitted) {
        if (t > -.1 && t < .98) {
          on.copy(along).multiplyScalar(t).add(elbow)
          fitArm(p, on, t, rest.get(`arm${side}`)!, elbow, along)
          points.setXYZ(i, p.x, p.y, p.z)
        }
        continue
      }
      if (t <= .1) continue
      on.copy(along).multiplyScalar(t).add(elbow)
      p.sub(on).multiplyScalar(1 - .11 * T.MathUtils.smoothstep(t, .1, .24) * (1 - T.MathUtils.smoothstep(t, .85, 1))).add(on)
      points.setXYZ(i, p.x, p.y, p.z)
    }
  }
  if (fitted) {
    geometry.computeVertexNormals()
    // Keep authored normals at the wrist seam and on the rest of the shirt.
    const normal = geometry.getAttribute('normal'), original = source.getAttribute('normal')
    if (original) for (let i = 0; i < points.count; i++) {
      const t = bare[i]
      const blend = T.MathUtils.smoothstep(t, -.1, .015) * (1 - T.MathUtils.smoothstep(t, .9, .98))
      p.fromBufferAttribute(original, i).lerp(on.fromBufferAttribute(normal, i), blend).normalize()
      normal.setXYZ(i, p.x, p.y, p.z)
    }
  }
  geometry.setAttribute('bare', new T.BufferAttribute(bare, 1))
  // By default one tan for every figure. A figure's own hand tone, where asked for, is mottled and shaded a little.
  const flesh = tone ? `fleshTone * (.94 + .12 * fract(sin(dot(floor(vMapUv * 700.), vec2(12.99, 78.23))) * 43758.55)) * (.93 + .07 * smoothstep(.12, .5, vBare))`
    : 'vec3(.37,.22,.155) * (.9 + .12 * diffuseColor.g)'
  material.customProgramCacheKey = () => 'rolled-sleeves' + !!tone + (fitted ? '-fitted' : '')
  material.onBeforeCompile = shader => {
    if (fitted) {
      // Keep the shirt's normal map off bare skin. The narrow shadow fades below the turned edge.
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <normal_fragment_maps>', `
          vec3 armNormal = normal;
          #include <normal_fragment_maps>
          if (vBare > .12) normal = armNormal;`)
        .replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          if (vBare > .12) {
            float shade = smoothstep(.17, .25, vBare);
            diffuseColor.rgb *= mix(vec3(.68, .61, .55), vec3(1.), shade);
            roughnessFactor = mix(.64, .54, smoothstep(.25, .9, vBare));
          }`)
    }
    if (tone) shader.uniforms.fleshTone = { value: tone }
    shader.vertexShader = 'attribute float bare; varying float vBare;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBare = bare;')
    shader.fragmentShader = 'varying float vBare;\nuniform vec3 fleshTone;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (vBare > .12) diffuseColor.rgb = ${flesh};`)
      // The same soft fill the face and hands get.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (vBare > .12) totalEmissiveRadiance += diffuseColor.rgb * .08;')
  }
  return geometry
}

// The turned-back roll of cloth. Forearms hang along -Y from the elbow bone.
export function sleeveCuffs(bones: Bones, color: string, fitted = false) {
  if (fitted) return foldedCuffs(bones, color)
  const cloth = new T.MeshStandardMaterial({ color, roughness: .85 })
  for (const side of ['L', 'R'] as const) {
    const length = bones[`hand${side}`].position.length()
    for (const [at, radius, tall] of [[.02, .05, .036], [.075, .048, .03]]) {
      const roll = new T.Mesh(new T.CylinderGeometry(radius, radius * .95, tall, 14, 1, true), cloth)
      roll.position.y = -length * at
      bones[`elbow${side}`].add(roll)
    }
  }
}
