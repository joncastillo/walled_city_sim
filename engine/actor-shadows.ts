import * as T from 'three'
import { people } from './entities.ts'
import { standIn } from './three-internals.ts'

// Project the silhouettes onto the surfaces already drawn by the lens. The street's
// own shadow maps can stay still. Only the pose meshes go through these small passes.
const resolution = 512
type Renderer = {
  setRenderTarget(target: T.WebGLRenderTarget): void
  render(scene: T.Scene, camera: T.Camera): void
}
type Lamp = T.PointLight | T.SpotLight | T.DirectionalLight
type Subject = { root: T.Object3D, rat: boolean, centre: T.Vector3, distance: number, priority: number }

function projection() {
  const depth = new T.DepthTexture(resolution, resolution)
  const target = new T.WebGLRenderTarget(resolution, resolution, { format: T.RedFormat, depthTexture: depth })
  return { target, depth, matrix: new T.Matrix4(), from: new T.Vector3(), settings: new T.Vector4(0, 0, 0, 0),
    perspective: new T.PerspectiveCamera(), sun: new T.OrthographicCamera(), initialized: false }
}
type Projection = ReturnType<typeof projection>

function attached(actor: T.Object3D, scene: T.Scene, player: boolean) {
  for (let one: T.Object3D | null = actor; one; one = one.parent) {
    if (one === scene) return true
    // The player is hidden at eye height but still stands in the light.
    if (!one.visible && !(one === actor && player)) return false
  }
  return false
}

export function actorShadows(gpu: boolean) {
  // Four views also keep the shader layout fixed when someone comes round a corner.
  const views = [projection(), projection(), projection(), projection()]
  const shapes = new T.Scene(), solid = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
  shapes.matrixWorldAutoUpdate = false
  shapes.overrideMaterial = solid
  const copies = new WeakMap<T.Mesh, T.Mesh>()
  const frustum = new T.Frustum(), clip = new T.Matrix4(), sphere = new T.Sphere()
  const lamps: Lamp[] = [], subjects: Subject[] = []
  const at = new T.Vector3(), aim = new T.Vector3(), to = new T.Vector3(), source = new T.Vector3()
  const used = new WeakMap<T.Object3D, T.Vector3>()
  const unit = new T.Matrix4().set(.5, 0, 0, .5, 0, gpu ? -.5 : .5, 0, .5,
    0, 0, gpu ? 1 : .5, gpu ? 0 : .5, 0, 0, 0, 1)

  function collect(scene: T.Scene, camera: T.Camera) {
    lamps.length = subjects.length = 0
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem)
    const player = scene.userData.walker
    function consider(root: T.Object3D, rat: boolean) {
      const own = root === player
      if (!attached(root, scene, own)) return
      sphere.center.setFromMatrixPosition(root.matrixWorld)
      sphere.center.y += rat ? .05 : .78
      const distance = sphere.center.distanceTo(camera.position)
      if (!own && distance > (rat ? 7 : 12)) return
      sphere.radius = rat ? .36 : 1.6
      if (!own && !frustum.intersectsSphere(sphere)) return
      subjects.push({ root, rat, centre: sphere.center.clone(), distance, priority: own ? -1 : distance })
    }
    for (const one of scene.children) {
      if (one instanceof T.PointLight || one instanceof T.SpotLight || one instanceof T.DirectionalLight) {
        if (one.visible && one.intensity > 0 && !one.userData.sky && !one.userData.fill) lamps.push(one)
      } else if (one.userData.entity?.kind === 'animal' && one.userData.entity.name === 'rat') consider(one, true)
    }
    for (const person of people) consider(person, false)
    subjects.sort((a, b) => a.priority - b.priority)
    // A small, close animal can otherwise lose its shadow to a whole shop of people.
    const rat = subjects.findIndex(one => one.rat)
    if (rat >= views.length) subjects.splice(1, 0, ...subjects.splice(rat, 1))
  }

  function keyFor({ root, centre, rat }: Subject) {
    let key: Lamp | undefined, best = 0, energy = 0
    const last = used.get(root)
    for (const light of lamps) {
      at.setFromMatrixPosition(light.matrixWorld)
      let power = light.intensity
      if (light instanceof T.DirectionalLight) {
        at.sub(aim.setFromMatrixPosition(light.target.matrixWorld)).normalize()
        if (at.y <= 0) continue
        at.multiplyScalar(8).add(centre)
      } else {
        const d = to.subVectors(centre, at).length()
        if (at.y < centre.y + (rat ? .08 : .1) || d < .12 || light.distance && d >= light.distance) continue
        if (light instanceof T.SpotLight) {
          aim.setFromMatrixPosition(light.target.matrixWorld).sub(at).normalize()
          const angle = aim.dot(to.normalize())
          if (angle <= Math.cos(light.angle)) continue
          if (light.penumbra > 0) power *= T.MathUtils.smoothstep(angle, Math.cos(light.angle), Math.cos(light.angle * (1 - light.penumbra)))
        }
        if (light.distance) power *= (1 - (d / light.distance) ** 4) ** 2
        power /= Math.max(.1, d ** light.decay)
      }
      // Pool indices change as the camera turns. Prefer the last physical position
      // through small changes in brightness, not the light occupying the same slot.
      const score = power * (last && last.distanceToSquared(at) < .0025 ? 1.18 : 1)
      if (score <= best) continue
      best = score
      energy = power
      source.copy(at)
      key = light
    }
    if (!key || energy < .002) return
    if (last) last.copy(source)
    else used.set(root, source.clone())
    return { key, energy }
  }

  function caster(one: T.Object3D) {
    if (!(one instanceof T.Mesh) || !one.layers.isEnabled(0)) return
    const m = one.material
    // In particular do not project the rectangular contact shade at a person's feet.
    if (Array.isArray(m) ? !m.some(opaque) : !opaque(m)) return
    let copy = copies.get(one)
    if (!copy) {
      // Read the live matrices, skeleton and morph weights without changing parents,
      // calling the original drawing hooks or updating the animation a second time.
      copy = standIn(one, { material: solid, frustumCulled: false, onBeforeRender() {}, onAfterRender() {} })
      copies.set(one, copy)
    }
    shapes.children.push(copy)
  }
  const opaque = (m: T.Material) => m.visible && m.opacity > .5 && (!m.transparent || m.alphaTest > 0)

  function project(renderer: Renderer, view: Projection, camera: T.Camera, subject: Subject) {
    const lamp = keyFor(subject)
    if (!lamp) return false
    const { root, centre, rat, distance } = subject
    for (const child of root.children) child.traverseVisible(caster)
    if (root instanceof T.Mesh) caster(root)
    if (!shapes.children.length) return false
    const radius = rat ? .33 : 1.18, range = source.distanceTo(centre)
    const sun = lamp.key instanceof T.DirectionalLight
    const eye = sun ? view.sun : view.perspective
    eye.coordinateSystem = gpu ? T.WebGPUCoordinateSystem : T.WebGLCoordinateSystem
    eye.position.copy(source)
    eye.up.set(0, 0, -1)
    eye.lookAt(centre)
    eye.near = .03
    eye.far = range + (rat ? .8 : 3.8)
    if (eye instanceof T.OrthographicCamera) {
      eye.left = eye.bottom = -radius
      eye.right = eye.top = radius
    } else {
      eye.fov = Math.min(145, T.MathUtils.radToDeg(2 * Math.atan2(radius, Math.max(.12, range - radius * .55))))
      if (!(lamp.key instanceof T.DirectionalLight) && lamp.key.distance) eye.far = Math.min(eye.far, lamp.key.distance)
    }
    eye.updateProjectionMatrix()
    renderer.setRenderTarget(view.target)
    try { renderer.render(shapes, eye) } finally { shapes.children.length = 0 }
    view.initialized = true
    view.from.copy(source).applyMatrix4(camera.matrixWorldInverse)
    view.matrix.copy(unit).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse).multiply(camera.matrixWorld)
    const reach = rat ? 7 : 12
    const strength = (rat ? .74 : .61) * lamp.energy / (lamp.energy + .022) * (1 - T.MathUtils.smoothstep(distance, reach * .72, reach))
    // Compare in light depth. World space bias scales with 1/w^2 for perspective.
    const scale = sun ? 1 / (eye.far - eye.near) : eye.far * eye.near / (eye.far - eye.near)
    view.settings.set(strength, (rat ? .001 : .008) * scale, eye.far, (rat ? 2.2 : 1.45) / resolution)
    return true
  }

  function draw(renderer: Renderer, scene: T.Scene, camera: T.Camera) {
    collect(scene, camera)
    let i = 0
    for (const subject of subjects) {
      if (project(renderer, views[i], camera, subject)) i++
      if (i === views.length) break
    }
    for (; i < views.length; i++) {
      const view = views[i]
      view.settings.x = 0
      // A depth texture must exist before the lens binds it, even on an empty street.
      if (!view.initialized) {
        renderer.setRenderTarget(view.target)
        renderer.render(shapes, view.perspective)
        view.initialized = true
      }
    }
    subjects.length = lamps.length = 0
  }
  return { views, draw }
}
