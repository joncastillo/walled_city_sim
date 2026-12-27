// Only Uncle Keung in his shop, to look at his movement without loading the street. Driven by shoot.mjs.
import * as T from 'three'
import { loadPeople, person } from '../../components/characters/people'
import { loadGoods } from '../../components/retail/goods'
import { loadProduce } from '../../components/retail/produce'
import { candle } from '../../components/household/candle'
import { canvasMap } from '../../materials/canvas-map'
import { keung } from '../../world/kowloon/ground/kwong-ming/keung'
import { keungStock, stands } from '../../world/kowloon/north-block/keung-shop'

async function open() {
  // The same chance every time, so two takes can be compared.
  let seed = 7
  Math.random = () => (seed = seed * 48271 % 2147483647) / 2147483647
  await Promise.all([loadGoods(), loadProduce(), loadPeople(true)])
  const scene = new T.Scene()
  scene.background = new T.Color('#0d0a08')
  scene.add(keungStock())
  const candles = stands.map(([x, y, z, h], i) => {
    const one = candle(h, i + 1, [1.5, 1.1, .7][i])
    one.model.position.set(x, y, z)
    scene.add(one.model)
    return one
  })
  candles[0].burning(0)
  // Brighter than the game, so that faults show.
  scene.add(new T.HemisphereLight('#fff1d8', '#4a3c30', 1.5))
  const fill = new T.DirectionalLight('#ffe8c8', 1.1)
  fill.position.set(1, 3, 2.5)
  scene.add(fill)
  const shade = canvasMap(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000')
    c.fillStyle = g; c.fillRect(0, 0, 64, 64)
  })
  const girl = person('mei')
  girl.model.position.set(.3, 0, .63)
  girl.model.rotation.y = -Math.PI / 2
  scene.add(girl.model)
  const keeper = keung(scene, shade, () => ({ model: girl.model, person: girl }), candles[0])
  const model = scene.getObjectByProperty('uuid', scene.children.find(o => o.getObjectByName('hips') && o !== girl.model)!.uuid)!
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(640, 640)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(45, 1, .03, 30)
  let time = 0
  const bone = (name: string) => model.getObjectByName(name)!
  const at = (o: T.Object3D, x = 0, y = 0, z = 0) => o.localToWorld(new T.Vector3(x, y, z))
  // How high the things on the counter stand, to find a hand that has gone into one.
  const things: T.Object3D[] = []
  scene.updateMatrixWorld(true)
  const own = (o: T.Object3D | null): boolean => !!o && (o === model || o === girl.model || own(o.parent))
  scene.traverse(o => { if ((o as T.Mesh).isMesh && !(o as T.SkinnedMesh).isSkinnedMesh && !own(o)) things.push(o) })
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0)
  // The first surface under a point a little above the hand, so that what hangs well over it does not count.
  const height = (p: T.Vector3) => {
    ray.set(new T.Vector3(p.x, p.y + .14, p.z), down)
    return ray.intersectObjects(things, false)[0]?.point.y ?? 0
  }
  // The deepest any part of a hand is inside something on the counter (metres), while it is over the counter.
  const inside = (side: string) => {
    const points = ['hand', 'grip', 'tips', 'ends'].map(n => at(bone(n + side)))
    let worst = 0
    for (let i = 0; i < points.length - 1; i++) for (const u of [0, .5, 1]) {
      const p = points[i].clone().lerp(points[i + 1], u)
      if (p.x > 2.72 && p.x < 3.66 && p.z > 1.28 && p.z < 1.69 && p.y < 1.3) worst = Math.max(worst, height(p) - (p.y - .01))
    }
    return +worst.toFixed(3)
  }
  // The same for the forearm, which is thicker.
  const across = (side: string) => {
    const a = at(bone('elbow' + side)), b = at(bone('hand' + side))
    let worst = 0
    for (let i = 0; i <= 8; i++) {
      const p = a.clone().lerp(b, i / 8)
      if (p.x > 2.72 && p.x < 3.66 && p.z > 1.28 && p.z < 1.69 && p.y < 1.3) worst = Math.max(worst, height(p) - (p.y - .028))
    }
    return +worst.toFixed(3)
  }
  Object.assign(window, { stage: {
    scene, model, bone, T,
    step(frames: number) {
      for (let i = 0; i < frames; i++) {
        time += 1 / 30
        keeper.update(1 / 30)
        girl.update(time, 1 / 30)
        for (const c of candles) c.flicker(time)
      }
      return (scene.userData.keung as () => string)()
    },
    get time() { return time },
    girl(x: number, z: number) { girl.model.position.set(x, 0, z) },
    // A fixed camera, or one that follows him: [right, up, ahead of him] from the thing looked at.
    shot(view: { eye?: number[], aim?: number[], follow?: string, from?: number[], fov: number }) {
      scene.updateMatrixWorld(true)
      camera.fov = view.fov
      if (view.follow) {
        const yaw = model.rotation.y
        const to = view.follow === 'hands' ? at(bone('gripR')).add(at(bone('gripL'))).multiplyScalar(.5)
          : view.follow === 'handR' ? at(bone('gripR')) : view.follow === 'handL' ? at(bone('gripL'))
          : view.follow === 'head' ? at(bone('head')) : view.follow === 'feet' ? model.position.clone().setY(.2) : model.position.clone().setY(1.0)
        const f = view.from!
        camera.position.copy(to).add(new T.Vector3(f[0], f[1], -f[2]).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw))
        camera.lookAt(to)
      } else {
        camera.position.fromArray(view.eye!)
        camera.lookAt(new T.Vector3().fromArray(view.aim!))
      }
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      return renderer.domElement.toDataURL('image/jpeg', .9)
    },
    // Where his joints are, for measuring.
    sample() {
      scene.updateMatrixWorld(true)
      const names = ['hips', 'torso', 'neck', 'head', 'chin', 'armL', 'elbowL', 'handL', 'gripL', 'tipsL', 'endsL', 'armR', 'elbowR', 'handR', 'gripR', 'tipsR', 'endsR', 'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR']
      return { t: time, inL: inside('L'), inR: inside('R'), armL: across('L'), armR: across('R'), doing: (scene.userData.keung as () => string)(), yaw: model.rotation.y,
        p: Object.fromEntries(names.map(n => [n, at(bone(n)).toArray().map(v => +v.toFixed(4))])),
        q: Object.fromEntries(names.map(n => [n, bone(n).quaternion.toArray().map(v => +v.toFixed(4))])) }
    },
  } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
