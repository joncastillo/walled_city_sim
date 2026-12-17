import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { worn } from './surfaces'
import { concreteFloor } from './concrete'

export function paving(scene: T.Scene, low: boolean, from: number, to: number) {
  const concrete = concreteFloor()
  const geo = new T.PlaneGeometry(3, to - from)
  const uv = geo.attributes.uv
  for(let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i)*(to-from)/3)
  const floor = new T.Mesh(geo, concrete)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = (from + to) / 2
  scene.add(floor)
  if (low) return floor
  const mirror = new Reflector(geo, {
    textureWidth: 512,
    textureHeight: 384,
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
    'varying vec2 tile;\n' +
    mat.vertexShader.replace('void main() {', 'void main() { tile = uv;')
  mat.fragmentShader =
    'varying vec2 tile; uniform sampler2D grit, detail;\n' +
    mat.fragmentShader.replace(
      /vec4 base = texture2DProj[^;]+;\s*gl_FragColor = [^;]+;/,
      `float grain=texture2D(grit,tile).r;
     float patchiness=textureLod(grit,tile*.58,2.).r;
     float pool=smoothstep(.067,.128,patchiness + .2*grain);
     vec4 ref=vUv;
     vec2 relief=texture2D(detail,tile).rg-.5;
     ref.xy+=relief*vec2(.045,.16)*ref.w*(1.15-pool*.83);
     vec3 reflected=texture2DProj(tDiffuse,ref).rgb;
     gl_FragColor=vec4(reflected,.06+.52*pool);`,
    )
  scene.add(mirror)
  return floor
}
