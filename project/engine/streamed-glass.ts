import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { reflectThrough } from '../../engine/batch-visibility.ts'
import { docAt, tag } from '../../engine/tag.ts'

// The desktop pack keeps the four corners and wear of the glass. The WebGL
// reflection behind it is a shader, so it cannot travel as a static material.
const subject = 'shop-salon-mirror'
export function glassFrame(mesh: T.Mesh) {
  const { material, geometry } = mesh
  if (Array.isArray(material) || !material.transparent || material.depthWrite ||
      !mesh.layers.isEnabled(1) || docAt(mesh, 0) !== subject) return
  const { position, uv } = geometry.attributes
  if (!position || position.count !== 4 || !uv || uv.count !== 4 || geometry.index?.count !== 6) return
  mesh.updateWorldMatrix(true, false)
  const corners: T.Vector3[] = []
  for (let i = 0; i < 4; ++i) {
    const u = uv.getX(i), v = uv.getY(i)
    if ((u !== 0 && u !== 1) || (v !== 0 && v !== 1)) return
    corners[u + 2 * v] = new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
  }
  const [origin, right, up, opposite] = corners
  if (!origin || !right || !up || !opposite) return
  const centre = origin.clone().lerp(opposite, .5)
  right.sub(origin)
  up.sub(origin)
  const normal = new T.Vector3().crossVectors(right, up).normalize()
  if (!normal.lengthSq()) return
  // The original mirror wear sits 0.8 mm in front of the silver.
  centre.addScaledVector(normal, -.0008)
  return new T.Matrix4().makeBasis(right, up, normal).setPosition(centre)
}

// Keep one camera across visits. Only the resident piece can show its glass.
export function streamedGlass(scene: T.Scene, areas: T.Object3D) {
  const pane = new Reflector(new T.PlaneGeometry(), {
    color: new T.Color(.6, .61, .59), clipBias: .001, textureWidth: 1, textureHeight: 1, multisample: 2,
  })
  tag(pane, subject)
  pane.name = 'Salon reflection'
  pane.layers.set(1)
  pane.userData.live = true
  pane.visible = false
  const bounds = new T.Box3()
  const shader = pane.material as T.ShaderMaterial
  shader.userData.chunkMirror = true
  reflectThrough(pane)
  scene.add(pane)
  let owner: T.Object3D | undefined
  const find = (root: T.Object3D) => {
    if (owner) return
    root.traverse(object => {
      if (owner || !(object instanceof T.Mesh)) return
      const frame = glassFrame(object)
      if (!frame) return
      frame.decompose(pane.position, pane.quaternion, pane.scale)
      pane.updateMatrixWorld()
      bounds.setFromObject(pane)
      owner = root
    })
  }
  areas.children.forEach(find)
  areas.addEventListener('childadded', event => find(event.child))
  areas.addEventListener('childremoved', event => {
    if (owner === event.child) {
      owner = undefined
      pane.visible = false
    }
  })

  const reflect = pane.onBeforeRender, size = new T.Vector2()
  pane.onBeforeRender = function (...args) {
    args[0].getDrawingBufferSize(size)
    const scale = Math.min(1.5, 4096 / Math.max(size.x, size.y))
    pane.getRenderTarget().setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)))
    reflect.apply(this, args)
  }
  const eye = new T.Vector3(), normal = new T.Vector3()
  const view = new T.Frustum(), clip = new T.Matrix4()
  return (camera: T.Camera) => {
    pane.visible = false
    if (!owner?.visible) return
    camera.getWorldPosition(eye).sub(pane.position)
    if (eye.lengthSq() >= 64 || eye.dot(pane.getWorldDirection(normal)) <= 0) return
    // The pane's bounding sphere surrounds the viewer at the chairs, even
    // when facing the door. Use the actual glass to test the edges of the view.
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem)
    pane.visible = view.intersectsBox(bounds)
  }
}
