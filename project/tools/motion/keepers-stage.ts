// The washer, the Wah Sing keeper, the man with the sacks and the sweet-shop child, one at a time under plain
// light, for close looks at their hands. Open keepers-stage.html?who=washer|keeper|stoop|child through Vite, or
// run keepers-shot.mjs.
import * as T from 'three'
import { configureTextures, startsLow, tier } from '../../../engine/quality'
import { loadCrowd, loadPeople } from '../../components/characters/people'
import { washerWoman } from '../../components/characters/people/washer'
import { wahSingKeeper } from '../../components/characters/people/shopkeeper'
import { packing, packingFigures } from '../../world/kowloon/studies/shops/packing'
import { tobacco } from '../../world/kowloon/studies/shops/tobacco'
import { loadArt } from '../../world/kowloon/studies/shops/art'
import { holdOf, palmOf } from '../../components/characters/people/pose'

async function open() {
  const who = new URLSearchParams(location.search).get('who') ?? 'washer'
  // Some people are posed from the page clock, so the stage sets it.
  let clock = 0
  performance.now = () => clock * 1000
  const renderer = new T.WebGLRenderer({ antialias: !startsLow(), preserveDrawingBuffer: true })
  const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext)
  await loadPeople(true)
  await loadCrowd()
  if (who === 'stoop') await packingFigures()
  if (who === 'child') await loadArt()
  const scene = new T.Scene()
  scene.background = new T.Color('#3a3d42')
  scene.add(new T.HemisphereLight('#fff6ea', '#4a4640', 1.7))
  const sun = new T.DirectionalLight('#fff6e4', 1.5)
  sun.position.set(1.5, 3, -2.5)
  scene.add(sun)
  let person: T.Object3D, step: (time: number, dt: number) => void
  if (who === 'washer' || who === 'keeper') {
    const one = who === 'washer' ? washerWoman() : wahSingKeeper(), far = new T.Vector3(0, 100, 0)
    person = one.model
    scene.add(one.model)
    step = (time, dt) => one.update(time, dt, far)
  } else {
    const shop = who === 'stoop' ? packing().group : tobacco().group
    scene.add(shop)
    scene.updateMatrixWorld(true)
    // The man with the sacks is the only 'keeper' in the packing shop, the child the only 'mei' at the tobacconist's.
    const name = who === 'stoop' ? 'keeper' : 'mei', skins: T.SkinnedMesh[] = []
    let found: T.Object3D | undefined
    shop.traverse(o => {
      if (!(o instanceof T.SkinnedMesh) || !o.name.startsWith(name)) return
      skins.push(o)
      found = o.parent!
    })
    person = found!
    step = time => {
      clock = time
      for (const skin of skins) {
        const material = Array.isArray(skin.material) ? skin.material[0] : skin.material
        skin.onBeforeRender(renderer, scene, camera, skin.geometry, material, shop)
      }
    }
  }
  const bone = (name: string) => person.getObjectByName(name)!
  renderer.setSize(600, 600)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(30, 1, .02, 40)

  let last = -1e9
  function seek(time: number) {
    // Run up to the moment, so that whatever lags behind has caught up.
    const from = time > last && time - last < 1.5 ? last : time - 1.5
    for (let t = from + 1 / 30; t < time; t += 1 / 30) clock = t, step(t, 1 / 30)
    clock = time
    step(time, 1 / 30)
    last = time
    scene.updateMatrixWorld(true)
  }
  /** view: body, side, face, two (both hands), or L|R-palm|back|thumb|tips|front; a number after a second dash is
   *  the distance in metres. */
  function shot(time: number, view: string) {
    seek(time)
    const [a, b, c] = view.split('-')
    camera.up.set(0, 1, 0)
    if (a === 'L' || a === 'R') {
      const hand = bone('hand' + a), to = hand.localToWorld(holdOf(a).setY(-.08))
      const turn = hand.getWorldQuaternion(new T.Quaternion()), palm = palmOf(a)
      const way = (b === 'thumb' ? new T.Vector3(0, 0, -1) : b === 'tips' ? new T.Vector3(0, -1, -.25).addScaledVector(palm, .5)
        : b === 'little' ? new T.Vector3(0, 0, 1) : palm.clone().multiplyScalar(b === 'back' ? -1 : 1)).applyQuaternion(turn)
      if (b === 'front') way.set(0, .25, -1).applyQuaternion(person.getWorldQuaternion(turn))
      if (b === 'top') way.set(0, 1, -.35).applyQuaternion(person.getWorldQuaternion(turn))
      camera.fov = 30
      camera.position.copy(to).addScaledVector(way.normalize(), c ? +c : .38)
      camera.lookAt(to)
    } else {
      const face = new T.Quaternion()
      person.getWorldQuaternion(face)
      const to = a === 'two' || a === 'twotop' ? bone('handL').getWorldPosition(new T.Vector3()).add(bone('handR').getWorldPosition(new T.Vector3())).multiplyScalar(.5)
        : a === 'face' ? bone('head').getWorldPosition(new T.Vector3()) : bone('torso').getWorldPosition(new T.Vector3())
      const way = a === 'side' ? new T.Vector3(1.6, .25, -.35) : a === 'face' ? new T.Vector3(.2, .05, -.8)
        : a === 'two' ? new T.Vector3(.35, .35, -.65) : a === 'twotop' ? new T.Vector3(0, .75, -.25) : new T.Vector3(.7, .5, -1.7)
      camera.fov = 36
      camera.position.copy(to).add(way.applyQuaternion(face).multiplyScalar(b ? +b : 1))
      camera.lookAt(to)
    }
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/jpeg', .92)
  }
  // One row a view, one column a moment.
  async function sheet(times: number[], views: string[], cell = 420) {
    const out = document.createElement('canvas')
    out.width = cell * times.length
    out.height = cell * views.length
    const c = out.getContext('2d')!
    for (const [i, t] of times.entries()) for (const [row, view] of views.entries()) {
      const image = new Image()
      image.src = shot(t, view)
      await image.decode()
      c.drawImage(image, i * cell, row * cell, cell, cell)
      c.fillStyle = '#000a'
      c.fillRect(i * cell, row * cell, cell, 20)
      c.fillStyle = '#ff0'
      c.font = '14px sans-serif'
      c.fillText(who + ' ' + view + ' ' + t + ' s', i * cell + 6, row * cell + 15)
    }
    return out.toDataURL('image/jpeg', .9)
  }
  if (who === 'child') {
    const head = person.getObjectByName('meiHead') as T.SkinnedMesh
    const initial = head.geometry, limit = Date.now() + 30000
    shot(0, 'body')
    while (head.geometry === initial) {
      if (Date.now() > limit) throw Error('The shop child portrait did not load')
      await new Promise(resolve => setTimeout(resolve, 30))
    }
    shot(0, 'body')
  }
  ready()
  Object.assign(window, { stage: { T, scene, person, bone, seek, shot, sheet, tier } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
