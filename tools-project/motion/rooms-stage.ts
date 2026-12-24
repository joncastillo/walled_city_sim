// One of the people in Mei's building, in the pieces of their own room, for filming their motion (rooms-shot.mjs).
// ?room=dumpling-maker&kind=pincher1&nth=0. Time is played forward from zero in steps; ask for times in order.
import * as T from 'three'
import { loadPeople, loadCrowd, loadClinicCast } from '../../components/characters/people'
import { loadRoomProps } from '../../components/household/room-props'
import { loadHomeProps } from '../../components/household/home-props'
import { loadTradeProps } from '../../components/household/trade-props'
import { loadWaterCan } from '../../components/household/water-can'
import { loadPainted } from '../../materials/painted'
import { stand } from '../../world/kowloon/interiors/furnishing'
import { loadTradeDrafts } from '../../components/household/trade-drafts'
import { detailHome } from '../../components/interiors/home-details'

const rooms = import.meta.glob('../../world/kowloon/buildings/mei-building/rooms/*/index.ts')

async function open() {
  // The people play on the clock of the page, which is ours to set.
  let now = 0
  performance.now = () => now * 1000
  await Promise.all([loadRoomProps(), loadHomeProps(), loadTradeProps(), loadWaterCan(), loadPainted(), loadTradeDrafts()])
  await loadPeople(true)
  await loadCrowd()
  await loadClinicCast()
  const query = new URLSearchParams(location.search)
  const module = await rooms['../../world/kowloon/buildings/mei-building/rooms/' + query.get('room') + '/index.ts']() as Record<string, any>
  const fitting = Object.values(module).find(x => x?.items)
  const kind = query.get('kind')!
  const mine = fitting.items.filter((x: any[]) => x[0] === kind)[+(query.get('nth') || 0)]
  const scene = new T.Scene()
  scene.background = new T.Color('#3a342c')
  const room = new T.Group()
  scene.add(room)
  // Their neighbours within reach, and the furniture round them.
  stand(room, 0, fitting.items.filter((x: any[]) => Math.hypot(x[1] - mine[1], x[2] - mine[2]) < +(query.get('near') || 1.6)))
  detailHome(room.children.filter(c => c.userData.furnishing))
  const who = room.children.filter(c => c.userData.furnishing === kind).find(c => Math.hypot(c.position.x - mine[1], c.position.z - mine[2]) < .01)!
  const floor = new T.Mesh(new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#6d665a' }))
  floor.position.set(mine[1], -.003, mine[2])
  scene.add(floor, new T.HemisphereLight('#fff1d8', '#3a2c20', 1.5))
  const sun = new T.DirectionalLight('#fff6e4', 1.4)
  sun.position.set(mine[1] + 1, 3, mine[2] + 2)
  sun.target.position.set(mine[1], .8, mine[2])
  scene.add(sun, sun.target)
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(400, 400)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(45, 1, .02, 30)

  // [camera, target, lens] in the person's own space: they face +z with their right hand at -x.
  const VIEWS: Record<string, [number[], number[], number]> = {
    front: [[0, 1.45, 1.9], [0, .9, .2], 45], quarter: [[-1.3, 1.5, 1.3], [0, .9, .2], 45],
    side: [[-1.8, 1.2, .25], [0, .85, .25], 45], left: [[1.8, 1.2, .25], [0, .85, .25], 45],
    hands: [[-.3, 1.3, .95], [0, .88, .32], 34], top: [[0, 1.9, .55], [0, .8, .32], 42],
    close: [[-.22, 1.2, .72], [0, .86, .3], 30], under: [[.25, .98, .85], [0, .86, .3], 30],
    over: [[-.55, 1.75, -.3], [0, .95, .4], 46], over2: [[.65, 1.65, -.15], [0, .95, .4], 46],
    cooka: [[.7, 1.5, .12], [.05, 1.08, .34], 34], cookb: [[-.62, 1.6, .08], [.05, 1.08, .34], 34],
    wok: [[.55, 1.4, .5], [.22, .97, .32], 40],
    taste: [[-.75, 1.55, .55], [.0, 1.42, .12], 36],
    cup: [[-.95, 1.25, .75], [-.08, .98, .25], 36],
    book: [[-.55, .85, .0], [0, .34, .28], 38], book2: [[.5, .6, .75], [0, .34, .28], 38],
    lap: [[-.75, 1.15, .75], [-.1, .66, .24], 32], fist: [[-.7, 1.25, .75], [-.13, 1.03, .27], 24],
    face: [[-.2, 1.35, 1.05], [0, 1.25, .1], 28], feet: [[-1.3, .8, 1.3], [0, .25, .2], 45],
    back: [[-1.0, 1.7, -1.1], [0, .85, .3], 48],
  }
  const bones = () => {
    const found: Record<string, T.Object3D> = {}
    who.traverse(o => { if ((o as T.Bone).isBone) found[o.name] ??= o })
    return found
  }
  const step = (dt: number) => {
    now += dt
    who.traverse(o => { if (o instanceof T.SkinnedMesh) (o.onBeforeRender as () => void)() })
  }
  function seek(time: number) {
    if (time < now - 1e-4) throw Error('seek goes forward only')
    while (now < time - 1e-4) step(Math.min(1 / 30, time - now))
  }
  function shot(view: string, offset?: number[]) {
    const [from, to, fov] = VIEWS[view]
    camera.fov = fov
    who.updateMatrixWorld(true)
    camera.position.copy(who.localToWorld(new T.Vector3(...from)))
    const target = who.localToWorld(new T.Vector3(...to))
    if (offset) target.add(new T.Vector3(...offset)), camera.position.add(new T.Vector3(...offset))
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement
  }
  const sheet = document.createElement('canvas')
  // Rows of views at each time, left to right.
  function sheetOf(times: number[], views: string[], cell = 400) {
    sheet.width = cell * times.length
    sheet.height = cell * views.length
    const g = sheet.getContext('2d')!
    times.forEach((time, i) => {
      seek(time)
      views.forEach((view, row) => g.drawImage(shot(view), i * cell, row * cell, cell, cell))
      g.fillStyle = '#000a'
      g.fillRect(i * cell, 0, 90, 22)
      g.fillStyle = '#fff'
      g.font = '15px sans-serif'
      g.fillText(time.toFixed(2) + ' s', i * cell + 6, 16)
    })
    return sheet.toDataURL('image/jpeg', .85)
  }
  // Positions of the named joints in the person's space, each 30th of a second.
  function track(from: number, to: number, names: string[]) {
    const out: number[][][] = [], b = bones(), v = new T.Vector3()
    seek(from)
    for (let t = from; t < to; t += 1 / 30) {
      seek(t)
      who.updateMatrixWorld(true)
      out.push(names.map(n => who.worldToLocal(b[n].getWorldPosition(v)).toArray().map(x => +x.toFixed(4))))
    }
    return out
  }
  // Height of the first furniture below a point in the person's space, for placing things on tables.
  const drop = (x: number, z: number, from = 1.3) => {
    const solid: T.Object3D[] = []
    room.children.filter(c => c !== who).forEach(c => c.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) solid.push(o) }))
    who.updateMatrixWorld(true)
    const at = who.localToWorld(new T.Vector3(x, from, z))
    const hit = new T.Raycaster(at, new T.Vector3(0, -1, 0)).intersectObjects(solid, false)[0]
    return hit ? +hit.point.y.toFixed(4) : null
  }
  Object.assign(window, { stage: { drop, sheetOf, seek, track, shot: (t: number, view: string) => { seek(t); return shot(view).toDataURL('image/jpeg', .92) }, size: (n: number) => renderer.setSize(n, n) } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
