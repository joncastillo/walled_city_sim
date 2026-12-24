import * as T from 'three'
import { drawnLike } from './shaders-ready'
import { shaderWords } from './shader-words'

// A shader that has been built still makes the frame wait the first time something is drawn with it: the page
// waits to read its settings, and the graphics driver finishes its own half only then. On 2026-12-24 that took
// 5.5 of 9 seconds of turning round on Mid. This draws one object for each shader ahead of time, into a corner
// of the picture two pixels wide that the next frame paints over.
//
// Call 'some' behind the loading screen, nearest first and for a limited time. Then call 'whenStill' just before
// each frame of play: it does one more whenever the player has stood still for a moment.
type Kind = { stand: T.Object3D, away: number }

export function firstDraws(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
  const waiting = kinds(renderer, scene, camera), lamps: T.Light[] = []
  scene.traverse(object => { if ((object as T.Light).isLight) lamps.push(object as T.Light) })
  const lit = (lamp: T.Object3D) => { for (let o: T.Object3D | null = lamp; o; o = o.parent) if (!o.visible) return false; return true }

  // Three takes the lamps and the objects from the scene's list, so the scene keeps its own light, fog and
  // settings while it shows only these few.
  function draw(group: Kind[]) {
    const { children, onBeforeRender, onAfterRender, matrixWorldAutoUpdate } = scene
    const scissor = renderer.getScissor(new T.Vector4()), enabled = renderer.getScissorTest()
    scene.children = [...lamps.filter(lit).map(lamp => alone(lamp)), ...group.map(kind => kind.stand)]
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

  const pose = new T.Matrix4()
  let still = 0
  return {
    get left() { return waiting.length },
    async some(forMs: number, run: (work: () => void) => void, told?: (left: number, what: string) => void) {
      const until = performance.now() + forMs
      while (waiting.length && performance.now() < until) {
        const group = waiting.splice(0, 6)
        run(() => draw(group))
        told?.(waiting.length, shaderWords(group[0].stand, [(group[0].stand as T.Mesh).material].flat()[0]))
        // The card works after the call returns. The next frame lets the clock see it.
        await new Promise(resolve => requestAnimationFrame(resolve))
      }
    },
    whenStill(now: number, run: (work: () => void) => void) {
      if (!waiting.length) return
      if (!pose.equals(camera.matrixWorld)) { pose.copy(camera.matrixWorld); still = now; return }
      if (now - still > 700) run(() => draw(waiting.splice(0, 1)))
    },
  }
}

// Reads everything from the object itself, but has no children and is always drawn.
function alone<O extends T.Object3D>(object: O, more = {}) {
  return Object.assign(Object.create(object) as O, { children: [], ...more })
}

// The nearest object for each shader and way of drawing it. The shaders must have been built.
function kinds(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
  const eye = new T.Vector3().setFromMatrixPosition(camera.matrixWorld), place = new T.Vector3(), nearest = new Map<string, { mesh: T.Mesh, away: number }>()
  scene.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh || !mesh.geometry.attributes.position) return
    let like = ''
    for (const material of [mesh.material].flat()) {
      const { programs } = renderer.properties.get(material) as { programs?: Map<string, { id: number }> }
      if (!material.visible || !programs) continue
      like ||= drawnLike(mesh)
      const key = [...programs.values()].map(p => p.id).join() + '|' + like + '|' + material.transparent + material.blending + material.colorWrite
      const sphere = mesh.geometry.boundingSphere
      const away = (sphere ? place.copy(sphere.center).applyMatrix4(mesh.matrixWorld) : place.setFromMatrixPosition(mesh.matrixWorld)).distanceTo(eye)
      const had = nearest.get(key)
      if (!had || away < had.away) nearest.set(key, { mesh, away })
    }
  })
  const chosen = new Map<T.Mesh, number>()
  for (const { mesh, away } of nearest.values()) chosen.set(mesh, away)
  return [...chosen].map(([mesh, away]): Kind => ({ away, stand: alone(mesh, { visible: true, frustumCulled: false, layers: new T.Layers(), onBeforeRender() {}, onAfterRender() {} }) }))
    .sort((a, b) => a.away - b.away)
}
