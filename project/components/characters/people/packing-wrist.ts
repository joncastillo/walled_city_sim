import * as T from 'three'
import type { Bones, Joint } from './skeleton'

// The generic limb atlas has two flat stripes on the right forearm.
// Blend skin from either side of that strip on the packing workers.
export function bareWrist(material: T.MeshPhysicalMaterial) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      #ifdef USE_MAP
        float band = smoothstep(.044, .049, vMapUv.x) * (1. - smoothstep(.075, .082, vMapUv.x));
        band *= smoothstep(.295, .31, vMapUv.y) * (1. - smoothstep(.487, .505, vMapUv.y));
        float row = clamp(vMapUv.y, .331, .469);
        vec3 inner = texture2D(map, vec2(.042, row)).rgb;
        vec3 outer = texture2D(map, vec2(.085, row)).rgb;
        vec3 tone = mix(inner, outer, smoothstep(.048, .079, vMapUv.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * tone, band);
      #endif
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      #ifdef USE_MAP
        totalEmissiveRadiance = mix(totalEmissiveRadiance, emissive * tone, band);
      #endif
    `)
  }
  material.customProgramCacheKey = () => 'packing-wrist'
}

// Cross section measured 52 mm above the right wrist, where the skin
// follows the forearm joint. The bangle follows that same joint.
export function bangle(bones: Bones, rest: Map<Joint, T.Vector3>, inverse: (joint: Joint) => T.Matrix4) {
  const wrist = rest.get('handR')!
  const axis = wrist.clone().sub(rest.get('elbowR')!).normalize()
  const across = axis.clone().cross(new T.Vector3(0, 0, 1)).normalize()
  const depth = axis.clone().cross(across)
  const centre = wrist.clone().addScaledVector(axis, -.052).addScaledVector(across, -.0031).addScaledVector(depth, .0015)
  const bind = new T.Matrix4().makeBasis(across, depth, axis).setPosition(centre)
  const geometry = new T.TorusGeometry(1, .049, 8, 40).scale(.0224, .0287, .025)
    .applyMatrix4(bind).applyMatrix4(inverse('elbowR'))
  const ring = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: '#aaa69b', roughness: .41, metalness: .64 }))
  ring.name = 'packing-bangle'
  bones.elbowR.add(ring)
}
