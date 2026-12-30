// The clinic, the operating room and the brush works with only their furniture and people, for looking at
// their motion close up. Driven by rooms.mjs. Time is set by hand, so any moment of a loop can be drawn.
import * as T from 'three'
import { configureTextures, startsLow, tier } from '../../../engine/quality'
import { releaseGeometry } from '../../../engine/release-geometry'
import { loadClinicCast, loadCrowd, loadPeople } from '../../components/characters/people'
import { loadB1Parts } from '../../components/architecture/b1-parts'
import { loadRoomProps } from '../../components/household/room-props'
import { loadTradeProps } from '../../components/household/trade-props'
import { loadHomeProps } from '../../components/household/home-props'
import { loadPainted } from '../../materials/painted'
import { stand } from '../../world/kowloon/interiors/furnishing'
import { clinic } from '../../world/kowloon/buildings/mei-building/rooms/clinic'
import { operatingRoom } from '../../world/kowloon/buildings/mei-building/rooms/operating-room'
import { brushWorkshop } from '../../world/kowloon/buildings/mei-building/rooms/brush-workshop'

let clock = 0
performance.now = () => clock * 1000
const WANTED = {
  clinic: [clinic, ['doctor', 'childpatient', 'waiting', 'examtable', 'consultdesk', 'swivelchair', 'stool']],
  operating: [operatingRoom, ['surgeon', 'nurse', 'patient', 'chair', 'optable', 'trolley', 'oplamp', 'ivstand', 'screen']],
  brush: [brushWorkshop, ['brushtester']],
} as const
const BONES = ['hips', 'torso', 'neck', 'head', 'armL', 'elbowL', 'handL', 'armR', 'elbowR', 'handR',
  'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR'] as const

async function open() {
  const renderer = new T.WebGLRenderer({ antialias: !startsLow(), preserveDrawingBuffer: true })
  const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext)
  await loadPeople()
  await loadCrowd()
  await loadClinicCast()
  await loadB1Parts()
  await Promise.all([loadRoomProps(), loadTradeProps(), loadHomeProps(), loadPainted()])
  renderer.setSize(800, 800)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(40, 1, .03, 30)
  const rooms: Record<string, { scene: T.Scene, people: Record<string, T.Object3D> }> = {}
  for (const [key, [room, wanted]] of Object.entries(WANTED)) {
    const scene = new T.Scene()
    scene.background = new T.Color('#4a4640')
    scene.add(new T.HemisphereLight('#fff6e8', '#4a3c30', 2))
    const sun = new T.DirectionalLight('#fff6e4', 1.4)
    sun.position.set(2, 3, 2.4)
    scene.add(sun)
    const floor = new T.Mesh(new T.PlaneGeometry(8, 10).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#777166', roughness: .9 }))
    scene.add(floor)
    const people: Record<string, T.Object3D> = {}
    for (const item of room.items) {
      if (!(wanted as readonly string[]).includes(item[0])) continue
      try { stand(scene, 0, [item]) } catch (error) { console.log(String(error)); continue }
      const g = scene.children.filter(o => o.userData.furnishing).at(-1)!
      people[item[0]] = g
    }
    rooms[key] = { scene, people }
  }

  // On Mid the game frees static vertex data before nearby portraits arrive.
  if (new URLSearchParams(location.search).has('release')) releaseGeometry(rooms.operating.scene)

  // Run the room from a little before the wanted moment, so eased things have settled.
  let last: string | null = null
  function seek(key: string, time: number) {
    const { scene } = rooms[key]
    if (last !== key || time < clock || time - clock > 2) {
      clock = Math.max(0, time - 1.2)
      last = key
    }
    do {
      clock = Math.min(time, clock + 1 / 30)
      renderer.render(scene, camera)
    } while (clock < time - 1e-6)
    scene.updateMatrixWorld(true)
  }
  // Every skin must be drawn whatever the camera sees, or people out of view would stop.
  for (const { scene } of Object.values(rooms)) scene.traverse(o => { if (o instanceof T.SkinnedMesh) o.frustumCulled = false })

  const world = (o: T.Object3D) => o.getWorldPosition(new T.Vector3())
  function boneOf(g: T.Object3D, name: string) {
    let found: T.Object3D | undefined
    g.traverse(o => { if (!found && o instanceof T.Bone && o.name === name) found = o })
    return found!
  }
  function shot(key: string, time: number, view: { position: number[], target: number[], fov?: number }, label = '') {
    seek(key, time)
    camera.position.fromArray(view.position)
    camera.lookAt(new T.Vector3().fromArray(view.target))
    camera.fov = view.fov ?? 40
    camera.updateProjectionMatrix()
    renderer.render(rooms[key].scene, camera)
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = 800
    const pen = sheet.getContext('2d')!
    pen.drawImage(renderer.domElement, 0, 0)
    pen.font = '20px sans-serif'
    pen.fillStyle = '#fff'
    pen.fillText(label || key + ' ' + time.toFixed(1) + ' s', 8, 24)
    return sheet.toDataURL('image/jpeg', .9)
  }
  // World places of the joints, the palms and the knuckles of everyone in a room.
  function probe(key: string, time: number) {
    seek(key, time)
    return Object.fromEntries(Object.entries(rooms[key].people).map(([name, g]) => {
      const out: Record<string, number[]> = {}
      for (const b of [...BONES, 'gripL', 'gripR', 'endsL', 'endsR', 'thumbL', 'thumbR']) {
        const bone = boneOf(g, b)
        if (bone) out[b] = world(bone).toArray().map(v => +v.toFixed(4))
      }
      return [name, out]
    }))
  }
  // Height of the first furniture surface under each point of a room (people are not counted).
  function heights(key: string, points: number[][]) {
    seek(key, 0)
    const solid: T.Object3D[] = []
    rooms[key].scene.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) solid.push(o) })
    const ray = new T.Raycaster()
    return points.map(([x, z]) => {
      ray.set(new T.Vector3(x, 2, z), new T.Vector3(0, -1, 0))
      const hit = ray.intersectObjects(solid, false)[0]
      return hit ? [+hit.point.y.toFixed(3), hit.object.name] : null
    })
  }
  ready()
  Object.assign(window, { stage: { shot, probe, seek, heights, rooms, T, tier } })
}
open().catch(error => Object.assign(window, { stageError: String(error?.stack ?? error) }))
