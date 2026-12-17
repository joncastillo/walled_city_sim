import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { worn } from './surfaces'

export function paving(scene: T.Scene, low: boolean, from: number, to: number) {
  const concrete = worn('paving', 13)
  concrete.map!.repeat.y = 7
  const geo = new T.PlaneGeometry(3, to - from)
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
  mirror.position.set(0, 0.003, floor.position.z)
  const mat = mirror.material as T.ShaderMaterial
  mat.transparent = true
  mat.depthWrite = false
  mat.uniforms.grit = { value: concrete.map }
  mat.vertexShader =
    'varying vec2 tile;\n' +
    mat.vertexShader.replace('void main() {', 'void main() { tile = uv * vec2(1.,7.);')
  mat.fragmentShader =
    'varying vec2 tile; uniform sampler2D grit;\n' +
    mat.fragmentShader.replace(
      /vec4 base = texture2DProj[^;]+;\s*gl_FragColor = [^;]+;/,
      `float grain=texture2D(grit,tile).r;
     float patchiness=texture2D(grit,tile*.58,-1.).r;
     vec4 ref=vUv;
     ref.xy+=(vec2(grain,patchiness)-.1)*vec2(.048,.17)*ref.w;
     vec3 reflected=texture2DProj(tDiffuse,ref).rgb;
     gl_FragColor=vec4(reflected,.16+.56*smoothstep(.05,.17,patchiness+grain*.28));`,
    )
  scene.add(mirror)
  return floor
}
