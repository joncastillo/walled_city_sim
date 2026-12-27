import * as T from 'three'
import { patina } from '../../../../materials/patina'

// Ground and wall wear for the old lane only, placed in world space so nothing tiles with the surface maps.
// Silt and dust gather at the wall feet, cement repairs and oil stains break up the floor, damp and mould
// climb the walls. Rooms off the lane keep their own finish. From the P22, P23, P24 and P34 photographs.
const bounds = 'float lane = step(abs(lanePoint.x), 1.62) * step(-11.6, lanePoint.z) * step(lanePoint.z, 6.9) * step(lanePoint.y, 3.3);'

// The floor fades out past the junctions instead of stopping on a line.
const floorBounds = 'float lane = (1. - smoothstep(1.3, 1.85, abs(lanePoint.x))) * smoothstep(-14., -11., lanePoint.z) * (1. - smoothstep(7., 10.5, lanePoint.z)) * step(lanePoint.y, 3.3);'

const ground = `
  {
    ${floorBounds}
    vec2 p = lanePoint.xz;
    float broad = texture2D(grimeNoise, p * .23).r;
    float mid = texture2D(grimeNoise, p * .71 + .31).r;
    float fine = texture2D(grimeNoise, p * 2.9 + .57).r;
    // Cement repairs: a few trowelled patches, paler or bluer than the old slab, with a dirty joint.
    float field = texture2D(grimeNoise, p * vec2(.19, .13) + .71).r + (mid - .5) * .12;
    float repair = smoothstep(.635, .65, field);
    float joint = smoothstep(.62, .635, field) - repair;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.42, 1.43, 1.36) + .006, repair * .9);
    diffuseColor.rgb *= 1. - .5 * joint;
    // Dark greasy stains in separate pools of colour.
    float stain = smoothstep(.62, .72, texture2D(grimeNoise, p * .47 + .13).r + (fine - .5) * .18);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.48, .42, .33), stain);
    // Silt banked against the walls, broken into clumps.
    float edge = smoothstep(.55, 1.08, abs(lanePoint.x) + (mid - .5) * .55);
    float clump = smoothstep(.52, .72, fine + (broad - .5) * .5);
    vec3 silt = mix(vec3(.07, .055, .033), vec3(.25, .21, .14), smoothstep(.45, .75, mid));
    diffuseColor.rgb = mix(diffuseColor.rgb, silt * 1.25, edge * clump * lane);
    // Dry dust caught in clumps away from the walls too.
    float dust = smoothstep(.7, .8, texture2D(grimeNoise, p * 1.37 + .4).r + (fine - .5) * .25) * (1. - stain);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.22, .18, .12), dust * .4 * lane);
    roughnessFactor = mix(roughnessFactor, .97, edge * clump * lane);
    // Lumpy wet sheen along the gutter and cover, as in P22.
    float near = (1. - smoothstep(.35, .75, abs(lanePoint.x + .02) + (broad - .5) * .4))
      * smoothstep(-5.6, -4., lanePoint.z + (mid - .5) * 1.4) * (1. - smoothstep(-1.8, -.2, lanePoint.z + (mid - .5) * 1.4));
    float sheen = near * smoothstep(.45, .6, mid + (fine - .5) * .5);
    diffuseColor.rgb += vec3(.022, .023, .022) * sheen;
    roughnessFactor = mix(roughnessFactor, .2, sheen);
  }
`

const walls = `
  {
    ${bounds}
    vec3 face = normalize(cross(dFdx(lanePoint), dFdy(lanePoint)));
    float upright = 1. - smoothstep(.3, .6, abs(face.y));
    vec2 p = vec2(abs(face.x) > abs(face.z) ? lanePoint.z : lanePoint.x, lanePoint.y);
    float broad = texture2D(grimeNoise, p * .31 + .4).r;
    float mid = texture2D(grimeNoise, p * .9 + .12).r;
    float fine = texture2D(grimeNoise, p * 3.7).r;
    float on = lane * upright;
    // Damp rising from the floor to an uneven tide mark, edged with pale salt.
    float tide = .2 + broad * .75 + (mid - .5) * .35;
    float wet = 1. - smoothstep(tide - .03, tide + .03, p.y);
    float salt = (1. - smoothstep(.0, .06, abs(p.y - tide - .03))) * smoothstep(.42, .62, fine);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .54, .45), wet * on);
    diffuseColor.rgb += vec3(.10, .095, .075) * salt * on;
    // Black-green mould in clustered specks, thickest low down and under the ceiling.
    float home = max(1. - smoothstep(.1, 1.1, p.y), smoothstep(2.1, 3., p.y));
    float colony = smoothstep(.54, .68, texture2D(grimeNoise, p * .57 + .83).r) * (.35 + .65 * home);
    float mould = colony * smoothstep(.45, .7, fine + (mid - .5) * .4);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.028, .045, .022), mould * .88 * on);
    // Rusty runs from above.
    float run = smoothstep(.6, .76, texture2D(grimeNoise, vec2(p.x * 2.1, p.y * .12)).r) * smoothstep(.7, 2.2, p.y + (mid - .5));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.56, .4, .25), run * .8 * on);
    // Making good in bare cement.
    float mend = smoothstep(.665, .675, texture2D(grimeNoise, p * vec2(.27, .36) + .22).r + (fine - .5) * .04);
    float grey = dot(diffuseColor.rgb, vec3(.3, .55, .15));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grey * 1.12 + .025) * (.85 + .3 * fine), mend * .75 * on);
  }
`

function weather(material: T.MeshStandardMaterial, body: string, name: string) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + name
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.grimeNoise = { value: patina }
    shader.vertexShader = 'varying vec3 lanePoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      lanePoint = (modelMatrix * vec4(transformed, 1.)).xyz;`)
    // After the roughness chunk, so the colour and gloss are both set.
    shader.fragmentShader = 'uniform sampler2D grimeNoise; varying vec3 lanePoint;\n' +
      shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + body)
  }
}

export const weatherGround = (floor: T.Mesh) => weather(floor.material as T.MeshStandardMaterial, ground, 'lane-ground')

// Only the shared wall finishes (plaster, render, tile) are aged: their shader declares the coverage uniform.
export function weatherWalls(shell: T.Object3D) {
  const done = new Set<T.Material>()
  shell.traverse(node => {
    const material = (node as T.Mesh).material
    for (const m of Array.isArray(material) ? material : [material]) {
      if (!(m instanceof T.MeshStandardMaterial) || done.has(m) || !m.onBeforeCompile.toString().includes('coverage')) continue
      done.add(m)
      weather(m, walls, 'lane-walls')
    }
  })
  return done.size
}
