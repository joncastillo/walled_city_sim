import { Mesh, Vector2, type Camera, type Object3D, type ShaderMaterial, type Texture } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { blendOverlay, cameraPosition, positionWorld, reflector, screenUV, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'

type Film = { tiles: number, bend: [number, number], soften: [number, number] }
type FilmUniforms = { grit: { value: Texture }, detail: { value: Texture }, rainFilm: { value: number } }

export function prepareReflections(scene: Object3D, camera: Camera) {
  scene.traverse(object => {
    if (!(object instanceof Reflector) || Array.isArray(object.material)) return
    const source = object.material as ShaderMaterial
    if (source.userData.chunkMirror) {
      const mirror = reflector({ target: object, resolutionScale: 1.5, bounces: false, samples: 4 })
      // Keep the camera already registered for clipping the view through this pane.
      mirror.reflector.virtualCameras.set(camera, object.camera)
      const tint = source.uniforms.color.value
      const material = new MeshBasicNodeMaterial()
      material.name = 'Salon reflection'
      material.fragmentNode = vec4(blendOverlay(mirror.rgb, vec3(tint.r, tint.g, tint.b)), 1)
      object.material = material
      const size = new Vector2()
      object.onBeforeRender = renderer => {
        renderer.getDrawingBufferSize(size)
        mirror.reflector.resolutionScale = Math.min(1.5, 4096 / Math.max(size.x, size.y))
      }
      return
    }
    const film = object.material.userData.waterFilm as Film | undefined
    if (!film) return
    const inputs = source.uniforms as FilmUniforms
    const rain = uniform(0).onRenderUpdate(() => inputs.rainFilm.value)
    const tile = uv()
    const hollow = texture(inputs.grit.value, tile.div(vec2(1, film.tiles))).r
    const pool = hollow.smoothstep(.545, .60).mul(rain)
    const mirror = reflector({ target: object, resolutionScale: .5, bounces: false, samples: 0 })
    mirror.reflector.virtualCameras.set(camera, object.camera)
    const relief = texture(inputs.detail.value, tile).rg.sub(.5)
    const coord = screenUV.flipX().add(relief.mul(vec2(...film.bend)).mul(pool.mul(-.83).add(1.15)))
    const blur = vec2(...film.soften).mul(pool.negate().add(1.24))
    const cross = vec2(blur.x, blur.y.negate())
    const reflected = mirror.sample(coord).rgb.mul(.4)
      .add(mirror.sample(coord.add(blur)).rgb.mul(.15))
      .add(mirror.sample(coord.sub(blur)).rgb.mul(.15))
      .add(mirror.sample(coord.add(cross)).rgb.mul(.15))
      .add(mirror.sample(coord.sub(cross)).rgb.mul(.15))
    const cosine = cameraPosition.sub(positionWorld).normalize().y.abs()
    const fresnel = cosine.oneMinus().pow(5).mul(.98).add(.02).min(.56)
    const coverage = pool.mul(pool.mul(.4).add(.6))
    const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
    material.name = 'Pavement reflection'
    material.fragmentNode = vec4(reflected, fresnel.mul(coverage))
    object.material = material
    // The reflector node renders its own view. The original callback needs a WebGL renderer.
    object.onBeforeRender = Mesh.prototype.onBeforeRender
  })
}
