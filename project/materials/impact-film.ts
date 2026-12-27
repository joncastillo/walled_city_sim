import * as T from 'three'
import { glossy } from './shop-reflection'
import { readsGround } from '../../engine/batch-visibility'

// How far the film reads from the mirrored point, as a share of the reflection's picture. The waves add up
// to at most 2.21 a side: .43 of three pulses of 1.36, .55 and .38 times that, plus .76 of chop up to 1.42.
const push = [.013, .025]
const filmSpread = new T.Vector2(2.21 * push[0], 2.21 * push[1])

// Disturb reflected light, never draw the wave fronts themselves.
// Distances are metres on the horizontal plane so puddle growth cannot stretch waves.
export function impactFilm(basin: boolean, clock: { value: number }) {
  const impact = { value: 0 }
  const pavement = { value: null as T.Texture | null }
  const projection = { value: new T.Matrix4() }
  const live = { value: false }
  const material = glossy(
    {
      color: '#444a47',
      transparent: true,
      depthWrite: false,
      shininess: 90,
      specular: '#343734',
      opacity: 0.23,
    },
    0.055,
  )
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.renderOrder = 1
  if (!basin) {
    readsGround(mesh, filmSpread)
    // Reuse the existing ground reflection only in the main camera.
    const inverse = new T.Matrix4()
    mesh.onBeforeRender = (renderer, scene, camera) => {
      live.value = false
      // Drawn inside the reflection itself, the film must not hold the picture that is being drawn.
      pavement.value = null
      if (!camera.layers.isEnabled(1)) return
      const ground = scene.getObjectByName('pavement-reflection') as
        T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
      if (
        !ground?.visible ||
        ground.userData.reflectedCamera !== camera.uuid ||
        ground.userData.reflectedAt !== renderer.info.render.frame
      )
        return
      const uniforms = ground.material.uniforms
      pavement.value = uniforms.tDiffuse.value
      projection.value.multiplyMatrices(
        uniforms.textureMatrix.value,
        inverse.copy(ground.matrixWorld).invert(),
      )
      live.value = true
    }
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { impact, waterTime: clock, pavement, projection, live })
    const vary = 'varying vec2 sheet, metres; varying vec3 pointOnFloor;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      sheet = position.xy;
      pointOnFloor = (modelMatrix * vec4(position, 1.)).xyz;
      metres = pointOnFloor.xz - modelMatrix[3].xz;
    `,
      )
    shader.fragmentShader =
      vary +
      `
      uniform float impact, waterTime;
      uniform sampler2D pavement;
      uniform mat4 projection;
      uniform bool live;
      vec2 hashSlope(vec2 point) {
        vec3 p = fract(point.xyx * vec3(.1031,.103,.0973));
        p += dot(p,p.yzx+33.33);
        return fract((p.xx+p.yz)*p.zy)*2.-1.;
      }
      vec2 turbulence(vec2 point) {
        vec2 i = floor(point), t = smoothstep(vec2(0.),vec2(1.),fract(point));
        return mix(mix(hashSlope(i),hashSlope(i+vec2(1,0)),t.x),
                   mix(hashSlope(i+vec2(0,1)),hashSlope(i+vec2(1)),t.x),t.y);
      }
      vec2 pulse(vec2 delta, float speed, float phase) {
        float r = length(delta);
        float u = r * 95. - speed * waterTime + phase;
        u += .9*sin(dot(delta,vec2(48.,35.))+phase) + .64*cos(delta.y*93.-phase);
        float wash = sin(u + .85 * sin(.37*u)) + .36 * sin(1.73*u + phase);
        float fade = exp(-r * 16.) * (1. - smoothstep(.008,.035,fwidth(r)));
        return delta / max(.005,r) * wash * fade;
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      float d = length(sheet) + .06*sin(sheet.x*9.+sheet.y*5.)
        + .045*sin(sheet.y*15.-sheet.x*7.) + .025*cos(sheet.x*31.+sheet.y*26.);
      float cover = 1. - smoothstep(.64,.94,d);
      vec2 drift = .005 * vec2(sin(13.*waterTime),cos(17.*waterTime));
      vec2 wave = pulse(metres-drift,32.,0.) + .55*pulse(metres+vec2(.021,-.009),26.,1.1)
        + .38*pulse(metres-vec2(.008,.03),38.,2.4);
      // Cross currents and splashlets break the specular arcs into short glints.
      vec2 chop = turbulence(metres*59. + vec2(4.,-7.)*waterTime)
        + .42*turbulence(metres*114. + vec2(-11.,6.)*waterTime);
      wave = (.43*wave + .76*chop*exp(-length(metres)*15.)) * impact * cover;
      vec3 wetNormal = normalize(vec3(.21*wave.x,1.,.21*wave.y));
      normal = mat3(viewMatrix) * wetNormal;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float grazing = 1. - clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float reflection = .04 + .82*pow(grazing,4.);
      outgoingLight /= 1. + 12.*max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
      if (live) {
        vec4 q = projection * vec4(pointOnFloor,1.);
        vec2 coord = q.xy / max(.001,q.w) + wave * vec2(${push[0]},${push[1]});
        vec3 reflected = texture2D(pavement,clamp(coord,.002,.998)).rgb;
        outgoingLight = mix(outgoingLight,reflected,.32 + .62*grazing);
      }
      float glint = min(1.,length(reflectedLight.directSpecular));
      diffuseColor.a = cover * clamp(.18 + reflection + .08*glint + .06*length(wave),0.,.83);
      #include <opaque_fragment>
    `,
        )
  }
  return { mesh, impact }
}
