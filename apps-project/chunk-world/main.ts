import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { chunkStream, type Chunk } from '../../engine/chunk-stream'

// A plain web client for the world in chunks: it fetches the same files as the Unreal game and draws what is near.
// It is a check on the export and the start of the web side of the fork, not the full game: no people, no story and
// simple light. Open /apps-project/chunk-world/ on the dev server. ?server=ADDRESS names another chunk server.
// Click to look around; walk with WASD, rise and sink with E and Q, and hold Shift to go faster.
type World = { chunks: Chunk[], start: { at: number[], yaw: number }, sun?: { at: number[], toward: number[] } }

const server = new URLSearchParams(location.search).get('server') ?? 'http://127.0.0.1:5392/'
const canvas = document.querySelector<HTMLCanvasElement>('#view')!, note = document.querySelector<HTMLElement>('#note')!
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.toneMapping = T.ACESFilmicToneMapping
const scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1, .05, 400), eyeHeight = 1.4
scene.background = new T.Color('#9db4c8')
scene.add(new T.HemisphereLight('#cfe0f0', '#5a5348', 1.6))
const sun = new T.DirectionalLight('#ffe9cc', 2.5)
scene.add(sun, sun.target)

const world: World = await (await fetch(server + 'manifest.json')).json()
if (world.sun) {
  sun.position.fromArray(world.sun.at)
  sun.target.position.fromArray(world.sun.toward)
}
camera.rotation.order = 'YXZ'
camera.position.fromArray(world.start.at).y += eyeHeight
camera.rotation.y = world.start.yaw

const loader = new GLTFLoader()
const stream = chunkStream<T.Object3D>({
  chunks: world.chunks,
  async load(chunk) {
    const made = (await loader.loadAsync(server + chunk.file)).scene
    scene.add(made)
    return made
  },
  drop(made) {
    scene.remove(made)
    made.traverse(one => {
      const mesh = one as T.Mesh
      mesh.geometry?.dispose()
      for (const material of mesh.material ? [mesh.material].flat() : []) material.dispose()
    })
  },
})

const held = new Set<string>()
addEventListener('keydown', event => held.add(event.code))
addEventListener('keyup', event => held.delete(event.code))
canvas.addEventListener('click', () => canvas.requestPointerLock())
addEventListener('mousemove', event => {
  if (document.pointerLockElement !== canvas) return
  camera.rotation.y -= event.movementX * .002
  camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - event.movementY * .002, -1.5, 1.5)
})
const push = (forward: string, back: string) => Number(held.has(forward)) - Number(held.has(back))

let last = performance.now()
renderer.setAnimationLoop(now => {
  const seconds = Math.min(.1, (now - last) / 1000), speed = held.has('ShiftLeft') ? 9 : 2.5
  last = now
  const step = new T.Vector3(push('KeyD', 'KeyA'), 0, push('KeyS', 'KeyW')).applyEuler(new T.Euler(0, camera.rotation.y, 0))
  camera.position.addScaledVector(step.setY(push('KeyE', 'KeyQ')), speed * seconds)
  stream.update(camera.position.toArray())
  if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    camera.updateProjectionMatrix()
  }
  renderer.render(scene, camera)
  note.textContent = stream.count() + ' of ' + world.chunks.length + ' chunks standing'
})
// For tools that take a picture once the start stands.
Object.assign(window, { chunksSettled: () => stream.settled(world.start.at, 12) })
