import * as T from 'three'
import { patina } from '../../../materials/patina'

export function wetPatch(scene: T.Object3D, x: number, z: number, width: number, depth: number, pool: boolean) {
  const material = new T.ShaderMaterial({
    name: 'Rain wet ground',
    transparent: true, depthWrite: false,
    uniforms: { grain: {value: patina}, wet: {value: 0}, pool: {value: pool} },
    vertexShader: `
      varying vec2 st;
      varying vec3 point;
      void main(){
        st = uv;
        point = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 point;
      uniform sampler2D grain;
      uniform float wet;
      uniform bool pool;
      void main(){
        float noise = texture2D(grain, point.xz*.51).r;
        float dips = smoothstep(.27,.63,texture2D(grain, point.xz*.18).r + .3*noise);
        float d = pool ? length(st*2.-1.) : max(abs(st.x*2.-1.),abs(st.y*2.-1.));
        float basin = 1.-smoothstep(.58,.97,d + (noise-.5)*.32 + (pool ? .14*(1.-wet) : 0.));
        vec3 viewDir = normalize(cameraPosition-point);
        float grazing = pow(1.-abs(viewDir.y),4.);
        // Retain the lit ground through the water, including in unlit alleys.
        float absorption = mix(.12,.31,dips)*(1.-.65*grazing);
        gl_FragColor = vec4(0.,0.,0.,wet*basin*absorption);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  material.userData.nativeWetPatch = true
  const patch = new T.Mesh(new T.PlaneGeometry(width + (pool ? .53 : 0), depth + (pool ? .14 : 0)), material)
  patch.rotation.x = -Math.PI/2
  patch.position.set(x,.005,z)
  scene.add(patch)
  let film = -1
  return (dt: number, rain: number) => {
    const target = Math.sqrt(rain)
    if (film < 0) film = target
    film = T.MathUtils.damp(film, target, target > film ? .9 : .12, dt)
    patch.visible = film > .008
    material.uniforms.wet.value = film
  }
}
