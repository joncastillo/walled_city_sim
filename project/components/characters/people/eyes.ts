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
      {
        vec2 spot = (sampleUv + gaze - irisCentre - vec2(0., cornealOffset)) / vec2(.017,.018);
        vec3 key = vec3(0.);
        vec3 colour = vec3(0.);
        #if NUM_DIR_LIGHTS > 0
          key = directionalLights[0].direction;
          colour = directionalLights[0].color * smoothstep(-.34,.24,key.z);
        #endif
        #if NUM_POINT_LIGHTS > 0
          // Lamps are ordered for the scene. A different one can be visible in each eye.
          IncidentLight reflection;
          for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
            getPointLightInfo(pointLights[i], -vViewPosition, reflection);
            vec3 incoming = reflection.color * smoothstep(-.34,.24,reflection.direction.z);
            if (dot(incoming,incoming) > dot(colour,colour)) {
              key = reflection.direction;
              colour = incoming;
            }
          }
        #endif
        float fit = step(.001, cornealOffset);
        vec2 glint = key.xy * mix(vec2(.57,-.57), vec2(.52,-.44), fit);
        float radius = max(.19 - .021 * fit, min(.34, .65 * fwidth(spot.x)));
        catchlight = (1. - smoothstep(.035,radius,length(spot-glint))) * min(colour * (.26 + .22 * fit), vec3(.54 + .46 * fit));
        catchlight *= smoothstep(-.38,.17,key.z) * (1. - smoothstep(.95,1.4,length(iris)));
        // Diffuse light in an awning opening makes a broad reflection on the upper cornea.
        // Strength and position follow the sky. It disappears in an unlit room.
        #if NUM_HEMI_LIGHTS > 0
          vec3 sky = hemisphereLights[0].skyColor + ambientLightColor * .36;
          vec2 up = hemisphereLights[0].direction.xy * vec2(.38,-.38);
          vec2 bandUV = (spot - up) * vec2(.94,1.97);
          float glass = 1. - smoothstep(.06, .48, length(bandUV));
          catchlight += min(sky, vec3(.091)) * .64 * glass * (1. - smoothstep(.65,1.,length(iris)));
        #endif
        if (fit > 0.) {
          // Broad light scatters through the lower iris. The highlight
          // narrows as the cornea turns away from the light.
          float band = spot.y - .14 * spot.x * spot.x + .12 * key.y;
          float lower = smoothstep(.13,.27,band) * (1. - smoothstep(.37,.71,band));
          float arc = 1. - smoothstep(.45,.9,length(spot));
          float wet = iris.y + .067 * iris.x * iris.x;
          float rim = 1. - smoothstep(.012,.086,abs(wet-.675));
          rim *= 1. - smoothstep(1.1,1.9,abs(iris.x));
          float lit = smoothstep(-.1,.48,key.z);
          catchlight += min(colour,vec3(1.)) * vec3(.019,.022,.025) * arc * lower * lit;
          catchlight += min(colour,vec3(1.)) * .039 * rim * lit;
        }
      }
      float centre = 1. - smoothstep(1.,2.2,length(iris));
      vec3 pigment = texture2D(map,sampleUv + gaze * centre).rgb;
      float white = smoothstep(1.,1.5,length(iris)) * (1.-smoothstep(1.65,2.35,length(iris)));
      float lum = dot(pigment,vec3(.2126,.7152,.0722));
      pigment = mix(pigment,vec3(lum),white*.7);
      if (cornealOffset > 0.) {
        float sclera = smoothstep(.22,.56,lum);
        pigment *= mix(vec3(.9,.89,.91), vec3(.96,1.,1.06), sclera);
      }
      diffuseColor.rgb *= pigment * (1. + .45*centre + .32*sweet);
    `,
      ).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += catchlight * (.52 + .48 * sweet);')
  }
  return eye
}

// Use elapsed time so a replay and a slow frame see the same glance.
// Vary the gap, closing speed and recovery independently for each child.
function attention(first: number, time: number, gaze?: T.Vector2) {
  const beat = Math.max(0, Math.round((time - first) / 4.1))
  const offset = .79 * Math.sin(beat * (first + .37)) + .32 * Math.sin(beat * 1.33)
  const seconds = time - (first + beat * 4.1 + offset)
  const duration = (seconds < 0 ? .094 : .145) + .019 * Math.cos(beat * 2 + first)
  // Hold a point of interest between small darts. Start shifting a
  // little before the next fixation and leave a slow drift at rest.
  const phase = time * .84 + first * 1.53 + .26 * Math.sin(time * .93 + first)
  const step = Math.floor(phase)
  const focus = T.MathUtils.smoothstep(phase - step, .916, 1)
  const x = T.MathUtils.lerp(Math.sin(step * 2.27), Math.sin((step + 1) * 2.27), focus)
  const y = T.MathUtils.lerp(Math.cos(step * 1.62), Math.cos((step + 1) * 1.62), focus)
  gaze?.set(.00225 * x + .00026 * Math.sin(time * 3.2), .00081 * y + .00018 * Math.cos(time * 2.4))
  return 1 - T.MathUtils.smoothstep(Math.abs(seconds), .02, duration)
}

// Move the iris a fraction of its width, hold the glance, then settle.
// Keep the existing peak time so a closed blink can be captured on cue.
export function glance(name: PersonName, time: number, gaze?: T.Vector2, firstBlink?: number) {
  if (firstBlink !== undefined) return attention(firstBlink, time, gaze)
  const shift = portrait[name].seed * 0.23
  const beat = time * 1.49 + name.length
  const phase = beat + 0.34 * Math.sin(time * 0.91 + shift) * (1 - Math.sin(beat))
  const target = Math.sin(time * 1.72 + shift) + 0.48 * Math.sin(time * 3.1 + shift)
  gaze?.set(0.0012 * Math.tanh(target * 5), 0.00053 * Math.sin(0.73 * time + shift))
  return Math.max(0, Math.sin(phase)) ** (Math.cos(phase) > 0 ? 300 : 112)
}
