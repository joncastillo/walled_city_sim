// Mei standing, walking and running under plain light, with cameras that ride with either hand.
// Open tools/motion/mei-stage.html through Vite (open.mjs, stage('', 'mei-stage.html')) and drive window.stage.
import * as T from 'three'
import { loadPeople } from '../../components/characters/people'
import { mei } from '../../components/characters/mei'
import { travel } from '../../components/characters/mei/travel'
import { holdOf, palmOf } from '../../components/characters/people/pose'

async function open() {
  await loadPeople()
  const scene = new T.Scene()
  scene.background = new T.Color('#4a4d52')
  scene.add(new T.HemisphereLight('#fff6ea', '#4a4640', 1.9))
  const sun = new T.DirectionalLight('#fff6e4', 1.6)
  sun.position.set(1.5, 3, -2.5)
  scene.add(sun, new T.GridHelper(40, 160, '#666', '#555'))
  const girl = mei({ schoolbag: false })
  scene.add(girl.model)
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(500, 500)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(30, 1, .02, 60)
  let time = 0
  function run(seconds: number, speed: number) {
    for (let t = 0; t < seconds - 1e-6; t += 1 / 60) {
      time += 1 / 60
      girl.model.position.z -= speed / 60
      girl.animate(time, 1 / 60, speed)
    }
  }
  // body and side follow her; a hand view rides with the wrist, from the palm, the back, the thumb or in front.
  function shot(view: 'body' | 'side' | `${'L' | 'R'}-${'out' | 'palm' | 'thumb' | 'front'}`, far = .3) {
    scene.updateMatrixWorld(true)
    const at = girl.model.position
    if (view === 'body' || view === 'side') {
      camera.fov = 34
      camera.position.set(at.x + (view === 'side' ? 2.6 : 1.1), 1.0, at.z - (view === 'side' ? 0 : 2.3))
      camera.lookAt(at.x, .7, at.z)
    } else {
      const side = view[0] as 'L' | 'R', from = view.slice(2), hand = girl.person.bones[`hand${side}`]
      const to = hand.localToWorld(holdOf(side).setY(-.07))
      const turn = hand.getWorldQuaternion(new T.Quaternion())
      const way = from === 'front' ? new T.Vector3(0, .1, -1) : from === 'out' ? new T.Vector3(side === 'L' ? -1 : 1, .1, -.25)
        : from === 'thumb' ? new T.Vector3(0, 0, -1).applyQuaternion(turn) : palmOf(side).applyQuaternion(turn)
      camera.fov = 30
      camera.position.copy(to).addScaledVector(way.normalize(), far)
      camera.lookAt(to)
    }
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement
  }
  function sheet(cells: [string, HTMLCanvasElement | null][] = [], cols = 4) {
    const out = document.createElement('canvas'), size = 500
    out.width = size * cols
    out.height = size * Math.ceil(cells.length / cols)
    return { out, size }
  }
  // Rows of moments: run for gap seconds at a speed, then take each view.
  function strip(speed: number, gap: number, count: number, views: Parameters<typeof shot>[0][], title: string) {
    const { out, size } = sheet(Array(count * views.length).fill(['', null]), count), c = out.getContext('2d')!
    for (let i = 0; i < count; i++) {
      run(gap, speed)
      views.forEach((view, row) => {
        c.drawImage(shot(view), i * size, row * size, size, size)
        c.fillStyle = '#fff'
        c.font = '18px sans-serif'
        c.fillText(`${title} ${view} ${(i * gap).toFixed(2)}s`, i * size + 8, row * size + 22)
      })
    }
    return out.toDataURL('image/jpeg', .88)
  }
  Object.assign(window, { stage: { mei, travel, run, strip, shot: (v: Parameters<typeof shot>[0], far?: number) => shot(v, far).toDataURL('image/jpeg', .9), girl, T } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
