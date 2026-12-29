// Only Mei's mother, her chair, the table and the fridge, placed as the room places them, for filming her motion
// (film.mjs --stage mum). Times are seconds from when she sits down to read.
import * as T from 'three'
import { configureTextures, startsLow, tier } from '../../../engine/quality'
import { loadPeople } from '../../components/characters/people'
import { plasticChair } from '../../components/household/plastic-chair'
import { oldHome } from '../../world/kowloon/interiors/old-home'
import { readingMum } from '../../world/kowloon/ground/kwong-ming/upper/mum'
import { homeY, tvSeats } from '../../world/kowloon/ground/kwong-ming/upper/plan'
import { loadPainted } from '../../materials/painted'

async function open() {
  const renderer = new T.WebGLRenderer({ antialias: !startsLow(), preserveDrawingBuffer: true })
  const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext)
  await loadPainted()
  await loadPeople(true)
  const scene = new T.Scene()
  scene.background = new T.Color('#20180f')
  const room = new T.Group()
  scene.add(room)
  const put = (piece: T.Object3D, x: number, z: number, yaw = 0) => { piece.position.set(x, 0, z); piece.rotation.y = yaw; room.add(piece) }
  put(oldHome['mei-table'](), 1.16, 2.2)
  put(oldHome['mei-tvstand'](), 3.08, 1.85, -Math.PI / 2)
  // Her chair and her, turned as old-home.ts cuts them out of the old flat.
  const [a, b, c, d] = tvSeats[0], x = (a + b) / 2, z = (c + d) / 2
  const outer = new T.Group(), inner = new T.Group()
  outer.add(inner)
  outer.rotation.y = -2.07 + Math.PI
  inner.position.set(-x, -homeY, -z)
  const chair = plasticChair('#865044')
  chair.position.set(x, homeY, z)
  chair.rotation.y = 2.07
  chair.scale.setScalar(.86)
  inner.add(chair)
  const mum = readingMum(inner as unknown as T.Scene)
  const seat = new T.Group()
  seat.add(outer)
  put(seat, 1.15, 3.35)
  const floor = new T.Mesh(new T.PlaneGeometry(5, 6).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#6d665a' }))
  floor.position.set(1.6, -.002, 2.5)
  scene.add(floor, new T.HemisphereLight('#fff1d8', '#3a2c20', 1.3))
  const sun = new T.DirectionalLight('#fff6e4', 1.3)
  sun.position.set(.2, 3, 1.2)
  sun.target.position.set(1.15, .8, 3.2)
  scene.add(sun, sun.target)
  renderer.setSize(400, 400)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(50, 1, .02, 30)

  // Step the game forward to a time. Mei stands `near` metres in front of her from `come` to `go` seconds.
  let now = 0, stay = false, visit: [number, number] | null = null
  const mei = new T.Vector3(), at = new T.Vector3()
  function step(dt: number) {
    now += dt
    const here = visit && now >= visit[0] && now < visit[1]
    scene.updateMatrixWorld(true)
    if (here) mei.set(1.55, 0, 2.55)
    else mei.set(1.15, 0, 1.4)
    if (stay) mum.model.userData.clock = 0
    mum.update(now, dt, mei, true)
  }
  // The game is played forward from zero; ask for times in order.
  function seek(time: number) {
    if (time < now - 1e-4) throw Error('seek goes forward only')
    while (now < time - 1e-4) step(Math.min(1 / 30, time - now))
    scene.updateMatrixWorld(true)
  }
  // [camera, target] from her hips, in metres: she faces -z with her right hand at +x.
  const VIEWS = {
    front: [[-.35, .75, -1.35], [0, .25, -.2], 42], side: [[1.45, .45, -.35], [0, .2, -.25], 44], left: [[-1.35, .55, -.45], [0, .2, -.25], 44],
    hands: [[.22, .78, -.62], [0, .24, -.32], 36], under: [[.42, .16, -.72], [0, .24, -.32], 36], handR: [[.5, .42, -.55], [.12, .26, -.33], 28],
    handL: [[-.5, .42, -.55], [-.12, .26, -.33], 28], face: [[.3, .55, -.85], [0, .5, -.05], 30], neck: [[.55, .62, -.45], [.05, .56, 0], 28], under2: [[-.15, .1, -.75], [-.03, .24, -.3], 34], carry: [[.75, .62, -.45], [.15, .42, -.25], 30], seat: [[.75, .55, .35], [0, .02, -.1], 34], handle: [[.75, .7, -2.45], [1.62, .33, -1.55], 36], top: [[1.45, 2.3, -1.45], [1.46, 0, -1.55], 42], chair: [[1.6, .75, .1], [0, .15, -.3], 46], fridge: [[.2, 1.2, .2], [2.6, .5, -1.6], 48], room: [[-1.0, 1.25, -1.7], [.5, .1, -.8], 58],
  } as const
  type View = keyof typeof VIEWS
  function shot(time: number, view: View) {
    seek(time)
    const [from, to, fov] = VIEWS[view]
    // The close views follow her when she is up.
    mum.model.getWorldPosition(at).setY(.47)
    // These two stand still in the room.
    if (view === 'chair' || view === 'fridge' || view === 'handle' || view === 'top') at.set(1.15, .47, 3.35)
    camera.fov = fov
    camera.position.set(...from).add(at)
    camera.lookAt(at.x + to[0], at.y + to[1], at.z + to[2])
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement
  }
  // A close look at one hand: from is the camera's offset from the middle of the palm, in the world.
  const near = new T.Vector3()
  function close(time: number, side: 'L' | 'R', from: [number, number, number], fov = 24) {
    seek(time)
    mum.person.bones[`hand${side}`].localToWorld(near.set(0, -.09, 0))
    camera.fov = fov
    camera.position.set(...from).add(near)
    camera.lookAt(near)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/jpeg', .92)
  }
  const sheet = document.createElement('canvas')
  function pair(time: number, title: string, views: View[] = ['front', 'side']) {
    sheet.width = 400 * views.length
    sheet.height = 400
    const g = sheet.getContext('2d')!
    for (const [i, view] of views.entries()) g.drawImage(shot(time, view), i * 400, 0)
    g.fillStyle = '#000a'
    g.fillRect(0, 0, sheet.width, 24)
    g.fillStyle = '#fff'
    g.font = '15px sans-serif'
    g.fillText(title, 8, 17)
    return sheet.toDataURL('image/jpeg', .85)
  }
  ready()
  Object.assign(window, { stage: {
    pair, close, seek, mum, scene, T, tier, shot: (t: number, view: View) => shot(t, view).toDataURL('image/jpeg', .92),
    size: (n: number) => renderer.setSize(n, n), visit: (from: number, to: number) => { visit = from < to ? [from, to] : null },
    stay: (on: boolean) => { stay = on },
    name: (_: number) => '', duration: 60,
  } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
