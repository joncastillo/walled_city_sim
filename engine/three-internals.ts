import * as T from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { fixtureCandidates } from './fixture-shadows.ts'

// Every place where the engine uses a part of Three.js that its documentation does not promise. Three.js may
// change any of them in an upgrade without saying so, and the game would then go wrong without an error.
//
// They were read against the Three.js release named in 'checkedWith'. After an upgrade, read each function here
// against the new Three.js source, then change the number. tools/three-internals.test.mjs fails until then.
//
// Three more places are not in this file, and need the same reading after an upgrade:
// - tools/three-patch.ts changes the text of Three.js itself when the game is built.
// - engine/still-scene.ts replaces add, remove, clear and attach of every object, and reads a turn's raw numbers.
// - engine/mobile-lights.ts replaces dispatchEvent of point lamps, to hear when one is put into a group.
export const checkedWith = '180'

type PointShadowTarget = {
  renderShadow(frame: { scene: T.Scene }): void
  setupRenderTarget(shadow: T.PointLight['shadow'], builder: {
    renderer: { _textures: { updateRenderTarget(target: T.RenderTarget): void } }
  }): {
    shadowMap: T.RenderTarget
    depthTexture: T.DepthTexture
  }
}

// Stock PointShadowNode allocates one face during shader setup, then resizes it to the full atlas on
// the first shadow draw. WebGPU can already have a bind group referring to the texture that resize destroys.
export function usePointShadowAtlas(light: T.PointLight, node: object) {
  const target = node as PointShadowTarget
  const render = target.renderShadow.bind(target)
  target.renderShadow = frame => {
    const camera = light.shadow.camera
    if (!camera.userData.fixtureView) return render(frame)
    let list: T.Object3D[] | undefined
    camera.userData.fixtureChildren = () => list ??= fixtureCandidates(frame.scene, camera)
    try { render(frame) } finally { delete camera.userData.fixtureChildren }
  }
  const allocate = target.setupRenderTarget.bind(target)
  target.setupRenderTarget = (shadow, builder) => {
    const result = allocate(shadow, builder)
    const frames = shadow.getFrameExtents()
    const width = shadow.mapSize.x * frames.x, height = shadow.mapSize.y * frames.y
    result.shadowMap.setSize(width, height)
    // An idle lamp is sampled before it is ever drawn. Three also replaces both textures on the first clear
    // if the target's size and sample count are unknown, even when the atlas was already the right size.
    builder.renderer._textures.updateRenderTarget(result.shadowMap)
    return result
  }
  Object.assign(light.shadow, { shadowNode: node })
}

// A shader as the renderer keeps it. Three's type list leaves out isReady, which is false while the graphics
// card is still building that shader.
export type Shader = T.WebGLProgram & { isReady(): boolean }

// Every shader the renderer holds, in the order they were made.
export function allShaders(renderer: T.WebGLRenderer) {
  return (renderer.info.programs ?? []) as Shader[]
}

// The shaders built so far for one material: one for each way it is drawn. None before it was first compiled.
export function shadersOf(renderer: T.WebGLRenderer, material: T.Material): Shader[] {
  const { programs } = renderer.properties.get(material) as { programs?: Map<string, Shader> }
  return programs ? [...programs.values()] : []
}

// A stand-in that Three.js draws or compiles in place of 'object'. It reads everything from the object itself
// but has no children, so Three.js does not go on into them, and does not count a lamp among them twice.
// 'more' sets single properties on the stand-in alone. The object is not changed.
export function standIn<O extends T.Object3D>(object: O, more: object = {}): O {
  return Object.assign(Object.create(object) as O, { children: [] }, more)
}

// True once the graphics card holds the present version of a texture's picture.
export function sentToCard(renderer: T.WebGLRenderer, texture: T.Texture) {
  return (renderer.properties.get(texture) as { __version?: number }).__version === texture.version
}

// Every picture a material wears: its own, and those its shader code adds once Three.js has compiled it.
export function picturesOf(renderer: T.WebGLRenderer, material: T.Material): T.Texture[] {
  const { uniforms } = renderer.properties.get(material) as { uniforms?: Record<string, T.IUniform> }
  const worn = [...Object.values(material), ...Object.values(uniforms ?? {}).map(uniform => uniform?.value)] as unknown[]
  return worn.filter((value): value is T.Texture => !!(value as T.Texture | null)?.isTexture)
}

// Makes Three.js treat a picture it draws into as a screen with the picture's own colour space, so a material
// drawn into it uses the same shader as on the screen. Three.js picks the shader by this mark.
// Returns false when the mark was already there.
export function markAsScreen(target: T.WebGLRenderTarget) {
  if ('isXRRenderTarget' in target) return false
  Object.assign(target, { isXRRenderTarget: true })
  return true
}

// Mixes the next solid object with what is already drawn: 'share' of its own colour, 1 is all of it. Three.js sets a
// solid material by asking for no mixing, and does nothing if it noted mixing as off. So it is told the way of mixing
// and then that it is off, and the card is switched behind its back. Call 'plain' after the object is drawn.
// The WebGPU renderer has no such switch. tools/webgpu-patch.ts teaches it 'mixShare' in a finished build; without that a
// thing shows at once.
const isGpu = (renderer: object) => 'isWebGPURenderer' in renderer
export function mixNext(renderer: T.WebGLRenderer, share: number) {
  if (isGpu(renderer)) return void Object.assign((renderer as unknown as WebGPURenderer).backend, { mixShare: share })
  const { state } = renderer, gl = renderer.getContext()
  // The type list leaves out the last arguments, the fixed colour and its share.
  const setBlending = state.setBlending as unknown as (...how: unknown[]) => void
  setBlending(T.CustomBlending, T.AddEquation, T.ConstantAlphaFactor, T.OneMinusConstantAlphaFactor,
    T.AddEquation, T.ConstantAlphaFactor, T.OneMinusConstantAlphaFactor, black, share)
  setBlending(T.NoBlending)
  gl.enable(gl.BLEND)
}
export function plain(renderer: T.WebGLRenderer) {
  if (isGpu(renderer)) Object.assign((renderer as unknown as WebGPURenderer).backend, { mixShare: 1 })
  else renderer.getContext().disable(renderer.getContext().BLEND)
}
const black = new T.Color(0)

// True in a finished build, where tools/three-patch.ts has taught the renderer to draw slices of shared shapes
// (engine/shared-shapes.ts), and only where the card can draw many pieces in one call.
export const drawsSlices = (renderer: T.WebGLRenderer) =>
  !!(renderer as { drawsSlices?: boolean }).drawsSlices && !!renderer.getContext().getExtension('WEBGL_multi_draw')
// Sends the shared shape of a mesh to the card before anything shows it.
export const sendShape = (renderer: T.WebGLRenderer, mesh: T.Mesh) => (renderer as unknown as { sendShape(mesh: T.Mesh): void }).sendShape(mesh)

// Lets the WebGPU renderer get everything ready that 'draw' needs, without drawing it. The answer comes when the card has
// built the shaders. Three.js does this only for a whole scene, and then with the fog and the lamps of another one.
export function handOver(renderer: WebGPURenderer, draw: () => void) {
  const own = renderer as unknown as Record<'_handleObjectFunction' | '_createObjectPipeline' | '_compilationPromises', unknown>
  const { _handleObjectFunction: how, _compilationPromises: before } = own, building: Promise<void>[] = []
  Object.assign(own, { _handleObjectFunction: own._createObjectPipeline, _compilationPromises: building })
  try { draw() } finally { Object.assign(own, { _handleObjectFunction: how, _compilationPromises: before }) }
  return Promise.all(building)
}

// Animation schedules its next update before drawing. Keep its original callback so the frame number,
// render counters and node clock still advance exactly once, including after a missed refresh.
export function useFrameClock(renderer: WebGPURenderer, clock: AnimationFrameProvider) {
  const gpu = renderer as unknown as { _animation: { setContext(context: AnimationFrameProvider): void } }
  gpu._animation.setContext(clock)
}
