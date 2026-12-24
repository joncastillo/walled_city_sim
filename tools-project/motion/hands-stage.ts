// Every person of the cast in a row under plain light, for looking closely at hands and faces.
// Open tools-project/motion/hands-stage.html through Vite. A script drives window.hands (see .local/hands.mjs).
import * as T from 'three'
import { loadClinicCast, loadCrowd, loadPeople, person, type Person, type PersonName } from '../../components/characters/people'
import { holdOf, palmOf } from '../../components/characters/people/pose'

const NAMES: PersonName[] = ['keeper', 'barber', 'mei', 'mum', 'porter', 'clerk', 'elder', 'patient', 'nurse', 'boy', 'surgeon']

async function open() {
  await loadPeople(true)
  await loadCrowd()
  await loadClinicCast()
  const scene = new T.Scene()
  scene.background = new T.Color('#3a3d42')
  scene.add(new T.HemisphereLight('#fff6ea', '#4a4640', 1.9))
  const sun = new T.DirectionalLight('#fff6e4', 1.6)
  sun.position.set(1.5, 3, -2.5)
  scene.add(sun)
  const cast = {} as Record<PersonName, Person>
  NAMES.forEach((name, i) => {
    const one = cast[name] = person(name, {})
    one.model.position.x = i * 1.2
    scene.add(one.model)
    one.update(0, .5)
  })
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(700, 700)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(30, 1, .02, 30)
  const things = new T.Group()
  scene.add(things)

  // A face from in front, or one hand from its palm side, its back, the thumb's side or the fingertips.
  function shot(name: PersonName, view: 'face' | 'body' | `${'L' | 'R'}-${'palm' | 'back' | 'thumb' | 'tips' | 'front'}`, far = .32) {
    const one = cast[name]
    scene.updateMatrixWorld(true)
    if (view === 'face' || view === 'body') {
      const to = view === 'face' ? one.bones.head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, .07, -.04)) : one.model.position.clone().setY(.95)
      camera.fov = view === 'face' ? 24 : 40
      camera.position.copy(to).add(new T.Vector3(view === 'face' ? .1 : .3, .02, view === 'face' ? -.72 : -2.6))
      camera.lookAt(to)
    } else {
      const side = view[0] as 'L' | 'R', from = view.slice(2), hand = one.bones[`hand${side}`]
      const to = hand.localToWorld(holdOf(side).setY(-.085))
      const turn = hand.getWorldQuaternion(new T.Quaternion())
      const way = from === 'front' ? new T.Vector3(0, .15, -1)
        : (from === 'thumb' ? new T.Vector3(0, 0, -1) : from === 'tips' ? new T.Vector3(0, -1, -.25).addScaledVector(palmOf(side), .5)
          : palmOf(side).multiplyScalar(from === 'palm' ? 1 : -1)).applyQuaternion(turn)
      camera.fov = 30
      camera.position.copy(to).addScaledVector(way.normalize(), far)
      camera.up.set(0, 1, 0)
      camera.lookAt(to)
    }
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/jpeg', .92)
  }
  // Several pictures side by side with a title each.
  async function sheet(cells: [string, string][], cols = 4, size = 420) {
    const out = document.createElement('canvas')
    out.width = size * Math.min(cols, cells.length)
    out.height = size * Math.ceil(cells.length / cols)
    const c = out.getContext('2d')!
    for (const [i, [title, data]] of cells.entries()) {
      const image = new Image()
      image.src = data
      await image.decode()
      const x = i % cols * size, y = Math.floor(i / cols) * size
      c.drawImage(image, x, y, size, size)
      c.font = '15px sans-serif'
      c.fillStyle = '#000a'
      c.fillRect(x, y, size, 22)
      c.fillStyle = '#fff'
      c.fillText(title, x + 6, y + 16)
    }
    return out.toDataURL('image/jpeg', .92)
  }
  Object.assign(window, { hands: { T, cast, scene, things, shot, sheet, names: NAMES, holdOf, palmOf, size: (n: number) => renderer.setSize(n, n) } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { handsError: String(error.stack || error) }) })
