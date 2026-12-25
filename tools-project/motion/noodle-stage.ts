// Only the noodle workshop and its three people, for filming their motion (film.mjs --stage noodle).
import * as T from 'three'
import { noodleFigures, noodleWorks } from '../../world/kowloon/studies/shops/noodle'
import { loadRubbish } from '../../components/props/rubbish'

async function open() {
  await noodleFigures()
  await loadRubbish()
  const scene = new T.Scene()
  scene.background = new T.Color('#20180f')
  const { group } = noodleWorks()
  scene.add(group)
  scene.add(new T.HemisphereLight('#fff1d8', '#3a2c20', 1.1))
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(400, 400)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(50, 1, .05, 30)
  const day = group.getObjectByName('noodle-crew')!.userData.day as { duration: number, seek(t: number): string } | undefined
  // [from, to, lens] in the workshop's own metres: the open front faces +z.
  const VIEWS = {
    front: [[.05, 1.55, .55], [-.1, .85, -2.4], 50], table: [[-.55, 1.75, -.75], [.85, .95, -2.25], 46],
    maker: [[.35, 1.5, -1.05], [.55, 1.15, -2.05], 46], helper: [[.15, 1.45, -2.45], [-1.1, .95, -3.55], 46],
    child: [[1.0, 1.1, -.35], [.05, .8, -1.15], 46], kid: [[-.85, 1.05, .05], [-.15, .4, -.95], 42], side: [[-1.5, 1.5, -1.6], [.5, .9, -1.9], 55],
    top: [[.02, 2.7, -1.2], [0, 0, -1.3], 50],
    plan: [[-.35, 3.0, -2.69], [-.35, 0, -2.7], 46], give: [[-1.0, 1.35, -.9], [.15, .8, -1.45], 50],
    bench: [[1.45, 1.75, -1.45], [.55, .92, -2.2], 46],
    hand: [[-1.25, 1.65, -1.75], [0, .9, -2.4], 48],
    pat: [[-1.1, 1.05, -1.35], [.08, .95, -1.35], 38],
    bite: [[-.55, .95, -1.55], [.07, .74, -1.18], 30],
    over: [[.3, 3.0, -2.15], [.3, 0, -2.16], 42], chest: [[1.25, 1.35, -2.05], [.3, 1.05, -2.1], 46],
    squat: [[-.75, .85, .2], [-.27, .3, -.88], 36], rim: [[-.35, 1.3, -.5], [.3, .82, -1.1], 36],
    sleeve: [[-.75, 1.15, -.95], [.25, .82, -1.65], 36], dough: [[-.5, 1.15, -.35], [.05, .68, -1.18], 30],
    tray: [[.45, 1.3, -1.6], [-.5, .85, -2.9], 40],
    poke: [[-.5, 1.15, -1.3], [-.3, .15, -.86], 34], tug: [[.95, 1.25, -1.0], [.2, .85, -1.65], 36],
    knead: [[-.3, .95, -.62], [-.02, .66, -1.18], 24], edge: [[.9, 1.25, -.75], [.33, .9, -1.1], 30],
    trough: [[-1.05, 1.35, -2.75], [-1.3, .85, -3.55], 40], grip: [[.25, 1.2, -2.85], [-.08, .9, -2.34], 40], under: [[-.6, 1.15, -1.9], [-.08, .9, -2.34], 34],
  } as const
  type View = keyof typeof VIEWS
  function draw(view: View) {
    const [from, to, fov] = VIEWS[view]
    camera.fov = fov
    camera.near = view === 'plan' || view === 'over' ? 1.2 : .05
    camera.position.set(...from)
    camera.lookAt(...to)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement
  }
  function shot(time: number, view: View) {
    day?.seek(time)
    return draw(view)
  }
  const sheet = document.createElement('canvas')
  function pair(time: number, title: string, views: View[] = ['front', 'table']) {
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
  // Close on one hand: from a direction (in the workshop's metres) at a distance, or with the fingers posed first.
  function hand(t: number, who: string, side: 'L' | 'R', from: number[], far = .34, pose = '') {
    day?.seek(t)
    const crew = group.getObjectByName('noodle-crew')!, person = crew.userData.people[who]
    if (pose) { person.shape(side, pose); crew.updateMatrixWorld(true) }
    const at = person.bones['grip' + side].getWorldPosition(new T.Vector3())
    camera.fov = 36
    camera.near = .02
    camera.position.copy(at).addScaledVector(new T.Vector3(...from as [number, number, number]).normalize(), far)
    camera.lookAt(at)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/jpeg', .92)
  }
  // How far each hand's five fingertips are from a point of the workshop, and where the hand's parts are.
  function tips(t: number, who: string, side: 'L' | 'R') {
    day?.seek(t)
    const crew = group.getObjectByName('noodle-crew')!, person = crew.userData.people[who]
    return ['thumb', 'index', 'middle', 'ring', 'little'].map(f => crew.worldToLocal(person.tip(side, f, new T.Vector3())).toArray().map(x => +x.toFixed(3)))
  }
  Object.assign(window, { stage: { hand, tips, draw: (view: View) => draw(view).toDataURL('image/jpeg', .9), pair, shot: (t: number, view: View) => shot(t, view).toDataURL('image/jpeg', .9), name: (t: number) => day?.seek(t) ?? 'still', duration: day?.duration ?? 0, group } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
