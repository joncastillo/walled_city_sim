// A bare bulb's glass, which is drawn unlit so it can glow. This gives it a round shape: dimmer and warmer toward
// its limb, greyer up the neck, with the glass stem, the two lead wires and the hot coil showing through.
import * as T from 'three'

export function roundBulb(glass: T.Material, at: [number, number, number]) {
  if (glass.userData.round) return
  glass.userData.round = true
  const prepare = glass.onBeforeCompile
  glass.onBeforeCompile = (shader, renderer) => {
    prepare.call(glass, shader, renderer)
    shader.uniforms.bulbAt = { value: new T.Vector3(...at) }
    shader.vertexShader = 'varying vec3 bulbPoint;\nvarying vec3 bulbNormal;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      bulbPoint = (modelMatrix * vec4(transformed, 1.)).xyz;
      bulbNormal = mat3(modelMatrix) * normal;`)
    shader.fragmentShader = 'uniform vec3 bulbAt;\nvarying vec3 bulbPoint;\nvarying vec3 bulbNormal;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      {
        vec3 eye = normalize(cameraPosition - bulbPoint), from = bulbPoint - bulbAt;
        float facing = clamp(dot(normalize(bulbNormal), eye), 0., 1.);
        // Where the line of sight passes the bulb's middle: across and up as seen.
        vec3 side = normalize(cross(vec3(0., 1., 0.), eye));
        float u = dot(from, side), v = dot(from, cross(eye, side));
        outgoingLight *= mix(vec3(.3, .17, .07), vec3(.82, .74, .56), pow(facing, 1.6));
        outgoingLight *= 1. - .5 * smoothstep(.014, .034, from.y);
        float leads = (1. - smoothstep(.0004, .0009, abs(abs(u) - (.0025 + max(0., .016 - v) * .22)))) * step(-.008, v) * step(v, .024);
        float stem = (1. - smoothstep(.0016, .0026, abs(u))) * step(.008, v) * step(v, .034);
        outgoingLight *= 1. - .45 * max(leads, stem);
        float wave = abs(fract(u * 330.) - .5) * .006;
        float coil = (1. - smoothstep(.0007, .0018, abs(v + .0095 - wave))) * (1. - smoothstep(.008, .0095, abs(u)));
        outgoingLight += diffuse * coil * 1.6 + diffuse * .3 * exp(-dot(vec2(u, v + .008), vec2(u, v + .008)) * 9000.);
      }
      #include <opaque_fragment>`)
  }
  const key = glass.customProgramCacheKey.bind(glass)
  glass.customProgramCacheKey = () => key() + '-round-bulb'
  glass.needsUpdate = true
}
