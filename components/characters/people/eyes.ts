import * as T from 'three'
import { glossy } from '../../../materials/shop-reflection'
import { portrait } from './portrait'
import type { PersonName } from './index'

// iris is where the iris sits on the eye picture: centre u, v and radius u, v. The default is the cast's atlas.
export function eyes(map: T.Texture | null, sweet = 0, iris = [.263, .933, .017, .018]) {
  const eye = glossy({ map, color: '#d0d1d3', shininess: 260, specular: '#73787b' }, 0.045)
  const gaze = new T.Vector2()
  eye.userData.gaze = gaze
  // A closed lid lies almost on the eyeball. Keep the pupil from showing through it.
  eye.polygonOffset = true
  eye.polygonOffsetFactor = 2
  eye.polygonOffsetUnits = 8
  eye.onBeforeCompile = (shader) => {
    shader.uniforms.gaze = { value: gaze }
    shader.uniforms.sweet = { value: sweet }
    shader.uniforms.irisAt = { value: new T.Vector4(...iris) }
    shader.fragmentShader =
      'uniform vec2 gaze;\nuniform float sweet;\nuniform vec4 irisAt;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 irisCentre = irisAt.xy;
      // The darts are measured on the cast's iris; scale them to this picture's.
      vec2 look = gaze * (irisAt.zw / vec2(.017,.018));
      vec2 iris = (vMapUv - irisCentre) / irisAt.zw;
      // Sample the painted iris slightly closer in so it reads larger and softer.
      float grow = 1. - smoothstep(.9,1.8,length(iris));
      vec2 sampleUv = irisCentre + (vMapUv - irisCentre) * (1. - .16 * sweet * grow);
      // Two small window lights, one strong and one faint, that drift with the gaze.
      vec2 spot = (vMapUv - irisCentre - look * 6.) / irisAt.zw;
      float catchlight = (1. - smoothstep(.1,.3,length(spot - vec2(-.38,-.42)))) * (1. - smoothstep(1.1,1.5,length(iris)))
        + .35 * (1. - smoothstep(.06,.2,length(spot - vec2(.42,.45)))) * (1. - smoothstep(1.1,1.5,length(iris)));
      float centre = 1. - smoothstep(1.,2.2,length(iris));
      vec3 pigment = texture2D(map,sampleUv + look * centre).rgb;
      float white = smoothstep(1.,1.5,length(iris)) * (1.-smoothstep(1.65,2.35,length(iris)));
      float lum = dot(pigment,vec3(.2126,.7152,.0722));
      pigment = mix(pigment,vec3(lum),white*.7);
      diffuseColor.rgb *= pigment * (1. + .45*centre);
    `,
      ).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(catchlight) * .5 * sweet;')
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
