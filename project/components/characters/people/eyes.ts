import * as T from 'three'
import { glossy } from '../../../materials/shop-reflection'
import { portrait } from './portrait'
import type { PersonName } from './index'

export function eyes(map: T.Texture | null, sweet = 0, fitted = false) {
  const eye = glossy({ map, color: '#d0d1d3', shininess: 260, specular: sweet ? '#24262a' : '#73787b' }, fitted ? .012 : .045)
  const gaze = new T.Vector2()
  eye.userData.gaze = gaze
  // A closed lid lies almost on the eyeball. Keep the pupil from showing through it.
  eye.polygonOffset = true
  eye.polygonOffsetFactor = 2
  eye.polygonOffsetUnits = 8
  eye.onBeforeCompile = (shader) => {
    shader.uniforms.gaze = { value: gaze }
    shader.uniforms.sweet = { value: sweet }
    shader.uniforms.cornealOffset = { value: fitted ? .0027 : 0 }
    shader.fragmentShader =
      'uniform vec2 gaze;\nuniform float sweet;\nuniform float cornealOffset;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 irisCentre = vec2(.263,.933);
      vec2 iris = (vMapUv - irisCentre) / vec2(.017,.018);
      // Leave a little white beside Mei's iris when she looks to the side.
      float innerIris = 1. - smoothstep(.9,1.8,length(iris));
      vec2 sampleUv = irisCentre + (vMapUv - irisCentre) * (1. + .035 * sweet * innerIris);
      // The cornea reflects the key light. Project it into the iris plane and
      // fade the glint as the eye turns away. A dim room has no bright painted dot.
      vec3 catchlight = vec3(0.);
      if (sweet > 0.) {
        vec2 spot = (sampleUv + gaze - irisCentre - vec2(0., cornealOffset)) / vec2(.017,.018);
        vec3 key = vec3(0.);
        vec3 colour = vec3(0.);
        #if NUM_DIR_LIGHTS > 0
          key = directionalLights[0].direction;
          colour = directionalLights[0].color;
        #endif
        #if NUM_POINT_LIGHTS > 0
          vec3 lamp = pointLights[0].position + vViewPosition;
          float distanceToLamp = max(.01,length(lamp));
          vec3 local = pointLights[0].color * getDistanceAttenuation(distanceToLamp,pointLights[0].distance,pointLights[0].decay);
          if (length(local) > length(colour)) {
            key = lamp / distanceToLamp;
            colour = local;
          }
        #endif
        float fit = step(.001, cornealOffset);
        vec2 glint = key.xy * mix(vec2(.57,-.57), vec2(.52,-.44), fit);
        float radius = max(.19 + .043 * fit, min(.34, .65 * fwidth(spot.x)));
        catchlight = (1. - smoothstep(.035,radius,length(spot-glint))) * min(colour * (.2 + .46 * fit), vec3(.54 + .84 * fit));
        catchlight *= smoothstep(-.1,.38,key.z) * (1. - smoothstep(.95,1.4,length(iris)));
      }
      float centre = 1. - smoothstep(1.,2.2,length(iris));
      vec3 pigment = texture2D(map,sampleUv + gaze * centre).rgb;
      float white = smoothstep(1.,1.5,length(iris)) * (1.-smoothstep(1.65,2.35,length(iris)));
      float lum = dot(pigment,vec3(.2126,.7152,.0722));
      pigment = mix(pigment,vec3(lum),white*.7);
      diffuseColor.rgb *= pigment * (1. + .45*centre + .32*sweet);
    `,
      ).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += catchlight * sweet;')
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
