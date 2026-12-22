// Bundled as review.viewer.js by the deploy script. Loaded only when a model is opened.
import { Box3, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer, DoubleSide } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// Show a model in the box. Returns a function that removes it.
export async function open(box, src) {
  const { scene: model } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src)
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new Scene()
  const light = new PMREMGenerator(renderer)
  const room = light.fromScene(new RoomEnvironment(), .04)
  scene.environment = room.texture
  model.traverse(part => {
    if (part.isMesh && !part.geometry.attributes.normal) part.geometry.computeVertexNormals()
    // Untextured shapes have no material. Plain clay shows their surface.
    if (part.isMesh && !part.material.map && !part.geometry.attributes.color)
      part.material = new MeshStandardMaterial({ color: 0xb9b2a6, roughness: .8, side: DoubleSide })
  })
  const bounds = new Box3().setFromObject(model)
  model.position.sub(bounds.getCenter(new Vector3()))
  scene.add(model)
  const radius = bounds.getSize(new Vector3()).length() / 2 || 1
  const camera = new PerspectiveCamera(35, 1, radius / 50, radius * 30)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minDistance = radius * .8
  controls.maxDistance = radius * 10
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)
  let placed
  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = box
    if (!width || !height) return
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (!placed) {
      camera.position.set(.35, .2, 1).setLength(radius * 3.1 / Math.min(1, camera.aspect))
      placed = true
    }
    controls.update()
    draw()
  })
  box.replaceChildren(renderer.domElement)
  resize.observe(box)
  return () => {
    resize.disconnect()
    controls.dispose()
    model.traverse(part => {
      if (!part.isMesh) return
      part.geometry.dispose()
      for (const value of Object.values(part.material)) if (value?.isTexture) value.dispose()
      part.material.dispose()
    })
    room.dispose()
    light.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    box.replaceChildren()
  }
}
