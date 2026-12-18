import { patchConcrete } from './patches'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { depressions, rainOnConcrete, rainFilm } from './pools'
import { concreteFloor } from './concrete'

export function paving(scene: T.Scene, low: boolean, from: number, to: number) {
  const concrete = patchConcrete(concreteFloor())
  const mask=depressions()
  rainOnConcrete(concrete,mask,(to-from)/3)
  concrete.color.set('#aba79d')
  concrete.roughness = .94
  const geo = new T.PlaneGeometry(3, to - from)
  const uv = geo.attributes.uv
  for(let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i)*(to-from)/3)
  const floor = new T.Mesh(geo, concrete)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = (from + to) / 2
  scene.add(floor)
  if (low) return floor
  const mirror = new Reflector(geo, {
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.002,
  })
  mirror.rotation.copy(floor.rotation)
  // Reflections stay off the layer seen by other reflection cameras.
  mirror.layers.set(1)
  mirror.position.set(0, 0.003, floor.position.z)
  const mat = mirror.material as T.ShaderMaterial
  mat.transparent = true
  mat.depthWrite = false
  mat.uniforms.grit = { value: mask }
  mat.uniforms.rainFilm=rainFilm
  mat.uniforms.detail = { value: concrete.normalMap }
  mat.vertexShader =
    'varying vec2 tile; varying vec3 surfacePoint;\n' +
    mat.vertexShader.replace('void main() {', 'void main() { tile = uv; surfacePoint=(modelMatrix*vec4(position,1.)).xyz;')
  mat.fragmentShader =
    'varying vec2 tile; varying vec3 surfacePoint; uniform float rainFilm; uniform sampler2D grit, detail;\n' +
    mat.fragmentShader.replace(
      /vec4 base = texture2DProj[^;]+;\s*gl_FragColor = [^;]+;/,
      `float hollow=texture2D(grit,tile/vec2(1.,${((to-from)/3).toFixed(5)})).r;
     float pool=smoothstep(.545,.60,hollow)*rainFilm;
     vec4 ref=vUv;
     vec2 relief=texture2D(detail,tile).rg-.5;
     ref.xy+=relief*vec2(.045,.16)*ref.w*(1.15-pool*.83);
     vec2 coord=ref.xy/ref.w;
     vec2 blur=vec2(.0018,.006)*(.24+1.-pool);
     vec3 reflected=.4*texture2D(tDiffuse,coord).rgb
       +.15*(texture2D(tDiffuse,coord+blur).rgb+texture2D(tDiffuse,coord-blur).rgb
       +texture2D(tDiffuse,coord+vec2(blur.x,-blur.y)).rgb
       +texture2D(tDiffuse,coord+vec2(-blur.x,blur.y)).rgb);
     float cosine=abs(normalize(cameraPosition-surfacePoint).y);
     float fresnel=.02+.98*pow(1.-cosine,5.);
     float coverage=pool*(.6+.4*pool);
     gl_FragColor=vec4(reflected,min(.56,fresnel)*coverage);`,
    )
  const reflect = mirror.onBeforeRender
  mirror.onBeforeRender = function (...args) {
    reflect.apply(this, args)
    this.userData.reflectedCamera = args[2].uuid
    this.userData.reflectedAt = args[0].info.render.frame
  }
  mirror.name='pavement-reflection'
  scene.add(mirror)
  return floor
}
