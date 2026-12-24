// The altar room's worshippers and the brush makers' bench on their own, well lit, for judging their motion up
// close at any moment. Benches, stools and mats are plain blocks at the room's heights. Driven by rooms-shot.mjs.
import * as T from 'three'
import { loadCrowd, loadPeople } from '../../components/characters/people'
import { altar } from '../../components/characters/room-people/altar'
import { brushmakers } from '../../components/characters/room-people/brushes'

async function open() {
  await loadPeople()
  await loadCrowd()
  const scene = new T.Scene()
  scene.background = new T.Color('#5a5148')
  scene.add(new T.HemisphereLight('#fff6e8', '#6a5a4a', 2))
  const sun = new T.DirectionalLight('#fff6e4', 2)
  sun.position.set(2, 4, 3)
  scene.add(sun)
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(600, 600)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(40, 1, .03, 30)
  const block = (to: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color, roughness: .9 }))
    mesh.position.set(x, y, z)
    to.add(mesh)
  }
  // Each set stands far from the other so neither shows behind.
  const people: Record<string, T.Object3D> = {}
  const set = (at: number) => { const g = new T.Group(); g.position.x = at; scene.add(g); block(g, 2.6, -.05, 1.5, 9, .1, 7, '#77706a'); return g }
  const place = (to: T.Group, key: string, make: () => T.Object3D, x: number, z: number, turn = 0) => {
    const o = make()
    o.position.set(x, 0, z)
    o.rotation.y = turn
    to.add(o)
    people[key] = o
  }
  const shrine = set(0)
  place(shrine, 'w1', altar.worshipper1, 1.96, 1.42, Math.PI)
  place(shrine, 'w2', altar.worshipper2, 1.11, 1.4, Math.PI)
  place(shrine, 'w3', altar.worshipper3, 1.53, 1.44, Math.PI)
  place(shrine, 'at', altar.attendant, 2.8, 1.35, Math.PI)
  const works = set(40)
  place(works, 'b1', brushmakers.brushmaker1, 2.6, .42)
  place(works, 'b2', brushmakers.brushmaker2, 3.25, .42)
  place(works, 'b3', brushmakers.brushmaker3, 4.05, .42)
  place(works, 'b4', brushmakers.brushmaker4, 4.75, .42)
  place(works, 'b5', brushmakers.brushmaker5, 2.05, 1, Math.PI / 2)
  for (const x of [3, 4.45]) block(works, x, .73, .95, 1.45, .045, .6, '#6b4a32')
  for (const [x, z] of [[2.6, .42], [3.25, .42], [4.05, .42], [4.75, .42], [2.05, 1]]) block(works, x, .34, z, .28, .06, .28, '#5a4030')

  // Cameras as [right of them, up, ahead of them] from the point looked at, the point likewise from their feet.
  const VIEWS = {
    body: [[1.3, .5, 1.3], [0, .75, .15], 36], front: [[0, .45, 1.7], [0, .75, .1], 34], side: [[1.9, .2, .15], [0, .7, .15], 34],
    hands: [[.35, .4, .5], [0, .9, .28], 34], lhands: [[-.45, .35, .4], [0, .9, .28], 34], high: [[.15, .8, .35], [0, .82, .32], 36],
    lside: [[-1.8, .2, .2], [0, .7, .2], 34], palmL: [[-.45, .12, .35], [-.12, 1.05, .25], 24], palmR: [[.45, .25, .35], [.12, 1.1, .25], 24], under: [[.25, -.2, .45], [0, 1.05, .28], 30],
    bowl: [[-.5, .03, .1], [-.04, 1.08, .28], 22], strike: [[.1, .35, .45], [0, 1.1, .28], 24],
    fist: [[.45, .2, .5], [.13, .74, .22], 18], fistIn: [[-.4, .25, .4], [.13, .74, .22], 18],
    desk: [[.5, .55, .75], [0, .85, .33], 36], top: [[0, .8, .3], [0, .8, .34], 40],
    cradleA: [[-.45, .28, .45], [-.08, .87, .32], 24], cradleB: [[-.45, .28, .45], [-.08, .87, .32], 24], shear: [[.45, .3, .45], [.08, .9, .32], 26], cup: [[.5, .12, .5], [.1, 1.15, .14], 26],
    head: [[.5, .2, .9], [0, 1.2, .05], 26], low: [[.55, .25, .6], [0, .2, .42], 40],
  } as const
  let clock = 1000000
  performance.now = () => clock
  function shot(t: number, who: string, view: keyof typeof VIEWS) {
    clock = t * 1000
    const g = people[who], [from, to, fov] = VIEWS[view]
    scene.updateMatrixWorld(true)
    const q = g.getWorldQuaternion(new T.Quaternion()), base = g.getWorldPosition(new T.Vector3())
    const at = (v: readonly number[]) => new T.Vector3(-v[0], v[1], v[2]).applyQuaternion(q)
    camera.position.copy(base).add(at(to)).add(at(from))
    camera.lookAt(base.add(at(to)))
    camera.fov = fov
    camera.updateProjectionMatrix()
    // Twice: the pose is set as the skins are about to be drawn, and the things held follow it.
    renderer.render(scene, camera)
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/jpeg', .9)
  }
  Object.assign(window, { stage: { shot, people } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
