import * as T from 'three'
import { checkWebGL } from './webgl-context'
import { drawnLike } from './shaders-ready'
import { shaderWords } from './shader-words'
import { shadersOf, standIn, type Shader } from './three-internals'

// A shader that has been built still makes the frame wait the first time something is drawn with it: the page
// waits to read its settings, and the graphics driver finishes its own half only then. On 2026-12-24 that took
// 5.5 of 9 seconds of turning round on Mid. This draws one object for each shader ahead of time, into a corner
// of the picture two pixels wide that the next frame paints over.
//
// Call 'some' behind the loading screen, nearest first and for a limited time. Then call 'whenStill' just before
// each frame of play: it does one more whenever the player has stood still for a moment.
type Kind = { stand: T.Object3D, away: number, shaders: Shader[] }

// A shader the card is still building would hold up the page until it is done.
const built = (kind: Kind) => kind.shaders.every(shader => shader.isReady())

// 'wanted' leaves out what is not to be tried.
export function firstDraws(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, wanted?: (object: T.Object3D) => boolean) {
  const waiting = kinds(renderer, scene, camera, wanted), lamps: T.Light[] = []
  scene.traverse(object => { if ((object as T.Light).isLight) lamps.push(object as T.Light) })
  const lit = (lamp: T.Object3D) => {
    for (let o: T.Object3D | null = lamp; o; o = o.parent) if (!o.visible) return false
    return true
  }

  // Three takes the lamps and the objects from the scene's list, so the scene keeps its own light, fog and
  // settings while it shows only these few.
  function draw(group: Kind[]) {
    const { children, onBeforeRender, onAfterRender, matrixWorldAutoUpdate } = scene
    const scissor = renderer.getScissor(new T.Vector4()), enabled = renderer.getScissorTest()
    scene.children = [...lamps.filter(lit).map(lamp => standIn(lamp)), ...group.map(kind => kind.stand)]
    scene.onBeforeRender = scene.onAfterRender = () => {}
    scene.matrixWorldAutoUpdate = false
    renderer.setScissor(0, 0, 2, 2)
    renderer.setScissorTest(true)
    try { renderer.render(scene, camera) } finally {
      Object.assign(scene, { children, onBeforeRender, onAfterRender, matrixWorldAutoUpdate })
      renderer.setScissor(scissor)
      renderer.setScissorTest(enabled)
    }
  }

  // Takes the nearest ones that are built off the list.
  function take(most: number) {
    const group: Kind[] = []
    for (let i = 0; i < waiting.length && group.length < most;) if (built(waiting[i])) group.push(...waiting.splice(i, 1)); else i++
    return group
  }

  const pose = new T.Matrix4()
  let still = 0
  return {
    get left() { return waiting.length },
    async some(forMs: number, run: (work: () => void) => void, told?: (left: number, what: string) => void) {
      const until = performance.now() + forMs
      while (waiting.length && performance.now() < until) {
        checkWebGL(renderer)
        const group = take(6)
        if (!group.length) return
        run(() => draw(group))
        told?.(waiting.length, shaderWords(group[0].stand, [(group[0].stand as T.Mesh).material].flat()[0]))
        // The card works after the call returns. The next frame lets the clock see it.
        await new Promise(resolve => requestAnimationFrame(resolve))
      }
    },
    whenStill(now: number, run: (work: () => void) => void) {
      if (!waiting.length) return
      if (!pose.equals(camera.matrixWorld)) { pose.copy(camera.matrixWorld); still = now; return }
      if (now - still <= 700) return
      const next = take(1)
      if (next.length) run(() => draw(next))
    },
  }
}

// The nearest object for each shader and way of drawing it. The shaders must have been built.
function kinds(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, wanted: (object: T.Object3D) => boolean = () => true) {
  const eye = new T.Vector3().setFromMatrixPosition(camera.matrixWorld), place = new T.Vector3()
  const nearest = new Map<string, { mesh: T.Mesh, away: number, shaders: Shader[] }>()
  scene.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh || !mesh.geometry.attributes.position || !wanted(mesh)) return
    let like = ''
    for (const material of [mesh.material].flat()) {
      const shaders = shadersOf(renderer, material)
      if (!material.visible || !shaders.length) continue
      like ||= drawnLike(mesh)
      const drawnAs = '' + material.transparent + material.blending + material.colorWrite
      const key = shaders.map(shader => shader.id).join() + '|' + like + '|' + drawnAs
      const sphere = mesh.geometry.boundingSphere
      if (sphere) place.copy(sphere.center).applyMatrix4(mesh.matrixWorld)
      else place.setFromMatrixPosition(mesh.matrixWorld)
      const away = place.distanceTo(eye)
      const had = nearest.get(key)
      if (!had || away < had.away) nearest.set(key, { mesh, away, shaders })
    }
  })
  const chosen = new Map<T.Mesh, { away: number, shaders: Shader[] }>()
  for (const { mesh, away, shaders } of nearest.values()) chosen.set(mesh, { away, shaders: [...chosen.get(mesh)?.shaders ?? [], ...shaders] })
  // The stand-in is always drawn, wherever the camera looks, and runs none of the object's own draw hooks.
  const always = () => ({ visible: true, frustumCulled: false, layers: new T.Layers(), onBeforeRender() {}, onAfterRender() {} })
  return [...chosen].map(([mesh, { away, shaders }]): Kind => ({ away, shaders, stand: standIn(mesh, always()) })).sort((a, b) => a.away - b.away)
}
