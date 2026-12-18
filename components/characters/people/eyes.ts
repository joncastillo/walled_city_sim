import * as T from 'three'
import { glossy } from '../../../materials/shop-reflection'
import { portrait } from './portrait'
import type { PersonName } from './index'

export function eyes(map: T.Texture | null) {
  const eye = glossy({ map, color: '#d0d1d3', shininess: 260, specular: '#73787b' }, 0.045)
  const gaze = new T.Vector2()
  eye.userData.gaze = gaze
  eye.onBeforeCompile = (shader) => {
    shader.uniforms.gaze = { value: gaze }
    shader.fragmentShader =
      'uniform vec2 gaze;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 iris = (vMapUv - vec2(.263,.933)) / vec2(.017,.018);
      float centre = 1. - smoothstep(1.,2.2,length(iris));
      vec3 pigment = texture2D(map,vMapUv + gaze * centre).rgb;
      float white = smoothstep(1.,1.5,length(iris)) * (1.-smoothstep(1.65,2.35,length(iris)));
      float lum = dot(pigment,vec3(.2126,.7152,.0722));
      pigment = mix(pigment,vec3(lum),white*.7);
      diffuseColor.rgb *= pigment * (1. + .45*centre);
    `,
      )
  }
  return eye
}

// Move the iris a fraction of its width, hold the glance, then settle.
// Keep the existing peak time so a closed blink can be captured on cue.
export function glance(name: PersonName, time: number, gaze?: T.Vector2) {
  const shift = portrait[name].seed * 0.23
  const beat = time * 1.49 + name.length
  const phase = beat + 0.34 * Math.sin(time * 0.91 + shift) * (1 - Math.sin(beat))
  const target = Math.sin(time * 1.72 + shift) + 0.48 * Math.sin(time * 3.1 + shift)
  gaze?.set(0.0012 * Math.tanh(target * 5), 0.00053 * Math.sin(0.73 * time + shift))
  return Math.max(0, Math.sin(phase)) ** (Math.cos(phase) > 0 ? 300 : 112)
}
