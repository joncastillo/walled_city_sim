import { actorShadows } from './actor-shadows'
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import fragmentShader from './lens.frag?raw'
import occlusionShader from './occlusion.frag?raw'
import { shadersReady } from './shaders-ready'

// The last step of a frame on High graphics on a computer. The scene is drawn into a picture that can hold
// light brighter than white. One pass over the screen then finds the creases where surfaces meet and shades
// them (occlusion.frag), and a second smooths edges and maps brightness to the screen the way film does
// (lens.frag). 'draw' does all of that for one frame. 'warm' builds the scene's shaders for this picture.
//
// The brightness is the scene note 'exposure' (engine/scene-notes.ts), which the game sets from the player's
// place and the time of day.

const vertexShader = `varying vec2 screen;
void main(){
  screen=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`

// One half-float scene pass keeps highlights above display white for light spill.
export function lens(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const exposure = { value: 1.5 }
  const shade = new T.WebGLRenderTarget(1, 1, { format: T.RedFormat, depthBuffer: false })
  const view = {
    depth: { value: target.depthTexture },
    inverseProjection: { value: camera.projectionMatrixInverse },
    size: { value: size },
  }
  const shadows = actorShadows(false)
  const corners = new FullScreenQuad(new T.ShaderMaterial({
    uniforms: {
      ...view,
      castDepth: { value: shadows.views.map(view => view.depth) },
      castMatrix: { value: shadows.views.map(view => view.matrix) },
      castSettings: { value: shadows.views.map(view => view.settings) },
      castFrom: { value: shadows.views.map(view => view.from) },
    }, vertexShader, fragmentShader: occlusionShader, depthTest: false, depthWrite: false,
  }))
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: {
        image: { value: target.texture },
        ...view,
        shade: { value: shade.texture },
        exposure,
      },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    }),
  )
  const draw = (scene: T.Scene) => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    shade.setSize(size.x, size.y)
    // Places set exposure. Metering the view would change the light as the camera turns.
    exposure.value = scene.userData.exposure ?? 1.5
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    shadows.draw(renderer, scene, camera)
    renderer.setRenderTarget(shade)
    corners.render(renderer)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
  // Shaders depend on the target, so they are built for the one the scene is drawn into.
  const warm = (scene: T.Scene, told?: (ready: number, of: number, what: string) => void, wanted?: (object: T.Object3D) => boolean) =>
    shadersReady(renderer, scene, camera, target, told, wanted)
  return { draw, warm, target }
}
