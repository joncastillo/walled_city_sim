import * as T from 'three'
import { configureTextures } from '../../../../engine/quality'
import { entries } from './objects'

// Side by side: original game material, colour only, colour + normals, complete.
// Query: ?object=plank-shelf&view=walk&textures=high. Move the pointer to move the light.
const params = new URLSearchParams(location.search)
const name = params.get('object') ?? 'plank-shelf'
const viewName = params.get('view') ?? 'walk'
const entry = entries[name]
const canvas = document.querySelector<HTMLCanvasElement>('canvas')!
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = +(params.get('exposure') ?? 1)
renderer.setScissorTest(true)
configureTextures(renderer.getContext() as WebGL2RenderingContext)

const modes = ['Original game material', 'New: colour only', 'New: colour + normals', 'New: complete (+ roughness)'] as const

function derive(root: T.Object3D, mode: number) {
  const made = new Map<T.Material, T.Material>()
  root.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || !part.material.map) return
    const source = part.material
    if (!made.has(source)) {
      if (mode === 1) made.set(source, new T.MeshBasicMaterial({ map: source.map }))
      else if (mode === 2) made.set(source, Object.assign(source.clone(), { roughnessMap: null, roughness: .8 }))
      else made.set(source, source)
    }
    part.material = made.get(source)!
  })
}

const scene = new T.Scene()
scene.background = new T.Color('#2b2824')
const wall = new T.Mesh(new T.PlaneGeometry(6, 4), new T.MeshStandardMaterial({ color: '#7d756a', roughness: .95 }))
wall.position.set(.6, 1, -.02)
scene.add(wall, new T.HemisphereLight('#a9b4c0', '#4a3f33', .5))
const light = new T.PointLight('#fff1d8', 5, 0, 1.6)
scene.add(light, new T.Mesh(new T.SphereGeometry(.015), new T.MeshBasicMaterial({ color: '#fff' })))
scene.children[scene.children.length - 1].add(new T.Object3D())
const marker = scene.children[scene.children.length - 1] as T.Mesh

const roots: T.Object3D[] = []
for (let i = 0; i < 4; i++) {
  const root = await entry.build(i === 0)
  if (i > 0) derive(root, i)
  roots.push(root)
  scene.add(root)
}
const group = new T.Group()
const camera = new T.PerspectiveCamera(42, 1, .05, 30)
const view = entry.views[viewName]
camera.position.set(...view.eye)
camera.lookAt(...view.at)
let target = new T.Vector3(.6, .6, .9)
addEventListener('pointermove', e => target.set(-.3 + 2.4 * e.clientX / innerWidth, 1.3 - 1.2 * e.clientY / innerHeight, .45))
let sweep = params.get('light') === 'sweep'
addEventListener('keydown', e => { if (e.key === ' ') sweep = !sweep })
if (params.get('lightAt')) target.set(...(params.get('lightAt')!.split(',').map(Number) as [number, number, number]))

const labels = [...document.querySelectorAll<HTMLElement>('.label')]
labels.forEach((l, i) => { l.textContent = modes[i] })
function frame(time: number) {
  const w = innerWidth, h = innerHeight
  renderer.setPixelRatio(devicePixelRatio)
  renderer.setSize(w, h, false)
  if (sweep) target.set(.6 + .9 * Math.sin(time / 1400), .55 + .12 * Math.sin(time / 900), .4)
  light.position.lerp(target, .3)
  marker.position.copy(light.position)
  camera.aspect = (w / 2) / (h / 2)
  camera.updateProjectionMatrix()
  for (let i = 0; i < 4; i++) {
    roots.forEach((root, k) => { root.visible = k === i })
    const x = (i % 2) * w / 2, y = (1 - Math.floor(i / 2)) * h / 2
    renderer.setViewport(x, y, w / 2, h / 2)
    renderer.setScissor(x, y, w / 2, h / 2)
    renderer.render(scene, camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
void group
