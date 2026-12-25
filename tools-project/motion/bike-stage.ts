// Only the cycle shop and its mechanic, for filming his motion (film.mjs --stage bike).
import * as T from 'three'
import { loadCrowd, loadPeople } from '../../components/characters/people'
import { loadRubbish } from '../../components/props/rubbish'
import { cycleClutter, cycleMechanic } from '../../world/kowloon/shops/bicycle'
import { counter } from '../../world/kowloon/shops/bicycle/counter'
import { openShop } from '../../world/kowloon/shops/shared/open-shop'
import { cycleRoom } from '../../world/kowloon/shops/bicycle/cycle-room'

async function open() {
  await loadPeople()
  await loadCrowd()
  await loadRubbish()
  const scene = new T.Scene()
  scene.background = new T.Color('#20180f')
  const room = new T.Group()
  scene.add(room)
  openShop(room, 0, counter, 0)
  cycleClutter(room, false)
  cycleRoom(room, false)
  cycleMechanic(room)
  scene.add(new T.HemisphereLight('#fff1d8', '#3a2c20', 1.2))
  const sun = new T.DirectionalLight('#ffffff', 1.4)
  sun.position.set(-1, 3, -2)
  scene.add(sun)
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(400, 400)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(50, 1, .05, 30)
  const day = room.getObjectByName('cycle-crew')!.userData.day as { duration: number, seek(t: number): string }
  // [from, to, lens] in the shop's own metres: the street is at -z.
  const VIEWS = {
    front: [[-.1, 1.65, -.35], [-.1, .75, 2.4], 50], side: [[1.55, 1.6, 1.0], [-.25, .75, 2.4], 56],
    counter: [[.7, 1.6, 3.4], [-.7, .8, 2.0], 52], work: [[.75, 1.35, 1.05], [.1, .75, 2.4], 46],
    top: [[0, 2.85, 2.2], [0, 0, 2.3], 55],
  } as const
  // 'R' and 'L' follow a hand up close, from the street side; 'body' follows him whole.
  type View = keyof typeof VIEWS | 'R' | 'L' | 'body'
  const crew = room.getObjectByName('cycle-crew')!
  function follow(view: 'R' | 'L' | 'body') {
    room.updateMatrixWorld(true)
    const bone = crew.getObjectByName(view === 'body' ? 'hips' : 'grip' + view)!
    const at = bone.getWorldPosition(new T.Vector3())
    if (view === 'body') return [[at.x - .7, 1.5, at.z - 1.75], [at.x, .8, at.z], 46] as const
    return [[at.x + (view === 'R' ? .12 : -.12), at.y + .22, at.z - .55], [at.x, at.y, at.z], 36] as const
  }
  function draw(view: View) {
    const [from, to, fov] = view === 'R' || view === 'L' || view === 'body' ? follow(view) : VIEWS[view]
    camera.fov = fov
    camera.position.set(...from)
    camera.lookAt(...to)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement
  }
  function shot(time: number, view: View) {
    day.seek(time)
    return draw(view)
  }
  const sheet = document.createElement('canvas')
  function pair(time: number, title: string, views: View[] = ['front', 'side']) {
    sheet.width = 400 * views.length
    sheet.height = 400
    const c = sheet.getContext('2d')!
    for (const [i, view] of views.entries()) c.drawImage(shot(time, view), i * 400, 0)
    c.fillStyle = '#000a'
    c.fillRect(0, 0, sheet.width, 24)
    c.fillStyle = '#fff'
    c.font = '15px sans-serif'
    c.fillText(title, 8, 17)
    return sheet.toDataURL('image/jpeg', .85)
  }
  // One hand close up at a moment: az is round from the street side towards his right, el the height, both in degrees.
  function hand(time: number, side: 'L' | 'R', az = 0, el = 25, far = .42) {
    day.seek(time)
    room.updateMatrixWorld(true)
    const at = crew.getObjectByName('grip2' + side)!.getWorldPosition(new T.Vector3())
    const a = az * Math.PI / 180, e = el * Math.PI / 180
    camera.fov = 30
    camera.near = .02
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(far).add(at)
    camera.lookAt(at)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/jpeg', .92)
  }
  Object.assign(window, { stage: { hand, draw: (view: View) => draw(view).toDataURL('image/jpeg', .9), pair, shot: (t: number, view: View) => shot(t, view).toDataURL('image/jpeg', .9), name: (t: number) => day.seek(t), duration: day.duration, group: room } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
