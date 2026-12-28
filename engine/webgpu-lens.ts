import { actorShadows } from './actor-shadows'
import { DepthTexture, HalfFloatType, LinearMipmapLinearFilter, RedFormat, RenderTarget, Vector2 } from 'three'
import type { PerspectiveCamera, Scene } from 'three'
import { MeshBasicNodeMaterial, PostProcessing, QuadMesh, type Node, type WebGPURenderer } from 'three/webgpu'
import { Fn, If, Loop, float, ivec2, textureLoad, mat3, mix, nodeObject, screenCoordinate, screenUV, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { sRGBTransferOETF } from 'three/tsl'

// Without a lens: only the renderer's own brightness curve. The scene goes to a picture of its own first, as with the lens,
// so that the shaders built on the loading screen are the ones that the game then draws with. Three.js would use another
// kind of picture by itself, and the first frame stood still for 3.7 s while everything was built again (2026-12-28).
export function webgpuPlain(renderer: WebGPURenderer, camera: PerspectiveCamera) {
  const target = new RenderTarget(1, 1, { type: HalfFloatType, samples: 4 }), size = new Vector2()
  const screen = new PostProcessing(renderer, texture(target.texture, screenUV))
  function draw(scene: Scene) {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    screen.render()
  }
  return { draw, target }
}

export function webgpuLens(renderer: WebGPURenderer, camera: PerspectiveCamera) {
  const size = uniform(new Vector2(1, 1)), exposure = uniform(1.5)
  const inverseProjection = uniform(camera.projectionMatrixInverse)
  const target = new RenderTarget(1, 1, {
    type: HalfFloatType,
    samples: 4,
    minFilter: LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthTexture: new DepthTexture(1, 1),
  })
  const shadows = actorShadows(true)
  const shade = new RenderTarget(1, 1, { format: RedFormat, depthBuffer: false })
  // WebGPU depth is already in clip space and its texture coordinates start at the top.
  const viewPoint = (uv: Node) => {
    const clip = nodeObject(uv).mul(vec2(2, -2)).add(vec2(-1, 1))
    const p = inverseProjection.mul(vec4(clip, texture(target.depthTexture!, uv).r, 1))
    return p.xyz.div(p.w)
  }
  const pixel = vec2(screenCoordinate.x, size.y.sub(screenCoordinate.y))
  const corners = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false })
  corners.fragmentNode = Fn(() => {
    const tile = pixel.floor().mod(4)
    const turn = tile.x.mul(5).add(tile.y.mul(7)).add(tile.y.mul(.5).floor().mul(2)).mod(16).div(16)
    const p = viewPoint(screenUV)
    // TSL already reverses the WebGPU y derivative to match GLSL.
    const normal = p.dFdx().cross(p.dFdy()).normalize()
    const radius = float(.29).div(p.z.negate()).clamp(.006, .17)
    const angle = turn.mul(6.28)
    const axis = vec2(angle.cos(), angle.sin()).toVar()
    const sum = float(0).toVar()
    Loop(14, ({ i }) => {
      const t = float(i).add(.8).div(14)
      const at = screenUV.add(axis.mul(vec2(size.y.div(size.x), -1)).mul(radius).mul(t.mul(t)))
      const delta = viewPoint(at).sub(p)
      const distance = delta.length().max(.001)
      sum.addAssign(normal.dot(delta).sub(.002).div(distance).sub(.065).max(0)
        .mul(float(1).sub(distance.smoothstep(.06, .44))))
      axis.assign(vec2(axis.x.mul(-.737).sub(axis.y.mul(.676)), axis.x.mul(.676).sub(axis.y.mul(.737))))
    })
    const occlusion = mix(sum.mul(-.235).add(1).max(.24), 1, p.z.negate().smoothstep(9, 16))
    // Sample the same small light views as occlusion.frag. The lens already
    // averages one turn of this pattern without blurring across a depth edge.
    const shadow = float(0).toVar()
    for (const { matrix, depth, settings, from } of shadows.views) {
      const light = uniform(settings)
      If(light.x.greaterThan(0), () => {
        const q = uniform(matrix).mul(vec4(p, 1)).toVar()
        const uvz = q.xyz.div(q.w).toVar()
        const edge = uvz.xy.sub(.5).abs()
        const extent = edge.x.max(edge.y)
        If(q.w.greaterThan(0).and(extent.lessThan(.5)).and(uvz.z.greaterThan(0)).and(uvz.z.lessThan(1)), () => {
          const bias = light.y.div(q.w.mul(q.w))
          const offset = vec2(angle.cos(), angle.sin()).mul(light.w)
          const other = vec2(offset.y.negate(), offset.x)
          const count = float(0).toVar()
          for (const delta of [offset, other, offset.negate(), other.negate()]) {
            const sample = textureLoad(depth, ivec2(uvz.xy.add(delta).mul(depth.image.width))).r
            count.addAssign(uvz.z.sub(bias).greaterThan(sample).select(1, 0))
          }
          const facing = normal.dot(uniform(from).sub(p).normalize()).smoothstep(-.05, .15)
          const fade = float(1).sub(extent.smoothstep(.43, .5)).mul(float(1).sub(q.w.div(light.z).smoothstep(.78, 1)))
          shadow.assign(shadow.max(count.mul(.25).mul(light.x).mul(facing).mul(fade)))
        })
      })
    }
    return vec4(occlusion.mul(float(1).sub(shadow)), 0, 0, 1)
  })()
  const quad = new QuadMesh(corners)
  const screen = new PostProcessing(renderer)
  screen.outputColorTransform = false
  screen.outputNode = Fn(() => {
    const z = viewPoint(screenUV).z
    const sum = float(0).toVar(), weight = float(.0001).toVar()
    for (let y = -2; y < 2; y++) for (let x = -2; x < 2; x++) {
      const at = screenUV.add(vec2(x, -y).div(size))
      const difference = viewPoint(at).z.sub(z).abs().div(z.mul(-.012).add(.03))
      const w = float(1).sub(difference).max(.0005)
      sum.addAssign(texture(shade.texture, at).r.mul(w))
      weight.addAssign(w)
    }
    const image = texture(target.texture, screenUV)
    const color = image.level(float(0)).rgb.toVar()
    const brightest = color.r.max(color.g.max(color.b))
    color.mulAssign(mix(sum.div(weight), 1, brightest.smoothstep(.7, 2)))
    const spill = image.level(float(2.6)).rgb.mul(.05).add(image.level(float(4.2)).rgb.mul(.06))
    color.addAssign(spill.sub(.07).max(0))

    const inset = mat3(.84248, .04233, .04238, .07843, .87847, .07843, .07922, .07917, .87914)
    const outset = mat3(1.19688, -.0529, -.05297, -.09802, 1.1519, -.09804, -.09903, -.09896, 1.15107)
    const scaled = color.mul(exposure).mul(vec3(1.5, 1.62, 1.95))
    const x = inset.mul(scaled).max(1e-10).log2().add(12.47393).div(16.5).clamp(0, 1).toVar()
    const x2 = x.mul(x).toVar(), x4 = x2.mul(x2).toVar()
    x.assign(x4.mul(x2).mul(15.5).sub(x4.mul(x).mul(40.14)).add(x4.mul(31.96))
      .sub(x2.mul(x).mul(6.868)).add(x2.mul(.4298)).add(x.mul(.1191)).sub(.00232))
    const grey = x.dot(vec3(.2126, .7152, .0722))
    x.assign(mix(vec3(grey), x, .92))
    x.assign(mix(x, x.mul(x).mul(vec3(3).sub(x.mul(2))), .4))
    const film = outset.mul(x).max(0).pow(vec3(2.2)).min(1)
    const grain = pixel.dot(vec2(.06711, .00583)).fract().mul(52.982).fract().sub(.5).mul(.011)
    return vec4(sRGBTransferOETF(film).add(grain), 1)
  })()

  function draw(scene: Scene) {
    renderer.getDrawingBufferSize(size.value)
    target.setSize(size.value.x, size.value.y)
    shade.setSize(size.value.x, size.value.y)
    exposure.value = scene.userData.exposure ?? 1.5
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    shadows.draw(renderer, scene, camera)
    renderer.setRenderTarget(shade)
    quad.render(renderer)
    renderer.setRenderTarget(null)
    screen.render()
  }
  return { draw, target }
}
