import { patchConcrete } from './patches'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { worn } from './surfaces'
import { concreteFloor } from './concrete'

export function paving(scene: T.Scene, low: boolean, from: number, to: number) {
  const concrete = patchConcrete(concreteFloor())
  concrete.color.set('#87847e')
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
  mat.uniforms.grit = { value: worn('paving', 13).map }
  mat.uniforms.detail = { value: concrete.normalMap }
  mat.vertexShader =
    'varying vec2 tile; varying vec3 surfacePoint;\n' +
    mat.vertexShader.replace('void main() {', 'void main() { tile = uv; surfacePoint=(modelMatrix*vec4(position,1.)).xyz;')
  mat.fragmentShader =
    'varying vec2 tile; varying vec3 surfacePoint; uniform sampler2D grit, detail;\n' +
    mat.fragmentShader.replace(
      /vec4 base = texture2DProj[^;]+;\s*gl_FragColor = [^;]+;/,
      `float grain=texture2D(grit,tile).r;
     float patchiness=textureLod(grit,tile*.58,2.).r;
     float edge=abs(tile.x-.5+.045*sin(tile.y*4.));
     float channel=1.-smoothstep(.024,.12,abs(edge-.31));
     float broken=texture2D(grit,tile*vec2(1.85,.73)+.23).r;
     float runoff=1.-smoothstep(.025,.12,abs(tile.x-.56+.058*sin(tile.y*7.)+.15*(broken-.3)));
     float pool=smoothstep(.146,.202,patchiness+.14*grain+.17*broken+.035*channel+.071*runoff);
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
     gl_FragColor=vec4(reflected,mix(.003,fresnel,pool));`,
    )
  scene.add(mirror)
  return floor
}
