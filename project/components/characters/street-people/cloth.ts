import * as T from 'three'

// Wear on a figure's clothes, worked into the garment's own shader from where each point lies on the unposed body:
// creases at the waist, crotch, knees, ankles and arms, loose hanging folds between them, sweat under the arms,
// a soiled collar, street dirt up the legs and cloth rubbed pale over the knees. No noise functions, and one program
// for every figure: what differs between them is a uniform.

// 'skin' and 'rolled' say where the garment's shader has painted bare skin, which takes no folds or dirt.
type Bare = 'none' | 'skin' | 'rolled'
const covered: Record<Bare, string> = { none: '1.0', skin: '1.0 - skin', rolled: 'vBare > .12 ? 0.0 : 1.0' }

export function wornMaterial(material: T.MeshStandardMaterial, seed: number, bare: Bare = 'none') {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  const at = { value: (seed * 2.399) % 6.283 }
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.wornSeed = at
    shader.vertexShader = 'varying vec3 vWorn;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorn = position;')
    shader.fragmentShader = 'varying vec3 vWorn; uniform float wornSeed;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 p = vWorn; float s = wornSeed, over = ${covered[bare]};
        vec4 band = (p.yyyy - vec4(1.02, .79, .5, .13)) / vec4(.08, .065, .085, .065);
        float arm = smoothstep(.19, .25, abs(p.x)) * step(.75, p.y);
        float joint = min(1.0, dot(exp(-band * band), vec4(1.0, .7, 1.0, 1.0)) + .45 * arm);
        // Folds come in patches and run aslant, never as rings.
        float wave = sin(p.y * 74.0 + p.x * 21.0 + 3.1 * sin(p.x * 27.0 + p.y * 13.0 + s) + 2.3 * sin(p.z * 33.0 + s * 2.0));
        float patchy = smoothstep(.05, .7, abs(sin(p.x * 19.0 + p.y * 7.0 + s) * sin(p.z * 23.0 + p.y * 15.0 + s * 2.0)) + .15);
        float crease = 1.0 - 2.0 * abs(wave);
        float drape = sin(p.x * 46.0 + p.z * 31.0 + 2.4 * sin(p.y * 11.0 + s) + s);
        float near = 1.0 - smoothstep(5.0, 13.0, length(vViewPosition));
        float high = (joint * patchy * crease * .0012 + (1.0 - .6 * joint) * drape * .0009) * near * over;
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
        float det = dot(dx, r1) * faceDirection;
        vec3 grad = sign(det) * (dFdx(high) * r1 + dFdy(high) * r2);
        normal = normalize(abs(det) * normal - grad);
        float mottle = .5 + .5 * sin(p.x * 41.0 + s) * sin(p.y * 29.0 + s * 2.0) * sin(p.z * 37.0 + s * 3.0);
        vec3 worn = diffuseColor.rgb;
        worn *= 1.0 - .13 * joint * patchy * max(0.0, -crease) - .06 * max(0.0, -drape);
        float pit = length(vec3(abs(p.x) - .15, (p.y - 1.29) * .7, p.z * .6));
        worn *= 1.0 - (.2 * (1.0 - smoothstep(.03, .12, pit)) + .14 * smoothstep(1.42, 1.48, p.y) * (1.0 - smoothstep(.06, .11, abs(p.x)))) * (.6 + .4 * mottle);
        worn = mix(worn, worn * .55 + vec3(.035, .027, .018), (1.0 - smoothstep(.08, .62, p.y)) * (.35 + .5 * mottle));
        worn = mix(worn, worn * 1.35 + vec3(.02), exp(-band.z * band.z) * step(p.z, -.02) * .5 * mottle);
        worn *= .9 + .2 * mottle;
        diffuseColor.rgb = mix(diffuseColor.rgb, worn, over);
      }`)
  }
  material.customProgramCacheKey = () => key + '-worn-' + bare
}

// Grey in a head's painted hair: whatever is dark above the brows, or behind the ears, is paled. One program for all.
export function greyHair(material: T.MeshStandardMaterial, brow: number, amount: number) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  const at = { value: new T.Vector2(brow, amount) }
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.greyAt = at
    shader.vertexShader = 'varying vec3 vGrey;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrey = position;')
    shader.fragmentShader = 'varying vec3 vGrey; uniform vec2 greyAt;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float lum = dot(diffuseColor.rgb, vec3(.3, .6, .1));
        float side = smoothstep(.043, .068, abs(vGrey.x));
        float behind = smoothstep(-.015, .046, vGrey.z);
        float height = vGrey.y - greyAt.x + side * .059 + behind * .054;
        float hair = smoothstep(.012, .044, height) * (1.0 - smoothstep(.012, .06, lum));
        // White threads continue from the crown into the temples, with
        // dark roots still visible at the edge of the hairline.
        float lock = vGrey.x * 98.0 + vGrey.z * 63.0 + sin(vGrey.y * 53.0);
        float line = vGrey.x * 1117.0 + vGrey.z * 625.0 + sin(lock) * 3.2 + vGrey.y * 271.0;
        float streak = fract(sin(dot(floor(vec2(line * 1.7, vGrey.y * 89.0)), vec2(29.3, 71.1))) * 2456.8);
        float silver = .48 + .054 * sin(lock) + .12 * (streak - .5) + .033 * sin(line);
        diffuseColor.rgb += vec3(.121, .118, .114) * silver * hair * greyAt.y;
      }`)
  }
  material.customProgramCacheKey = () => key + '-grey'
}
