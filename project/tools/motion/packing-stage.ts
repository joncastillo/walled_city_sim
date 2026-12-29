// The packing shop and its workers, for filming their motion (film.mjs --stage packing).
import * as T from 'three'
import { configureTextures, startsLow, tier } from '../../../engine/quality'
import { loadArt } from '../../world/kowloon/studies/shops/art'
import { packing, packingFigures } from '../../world/kowloon/studies/shops/packing'

async function open() {
  // The people are posed from the page clock, so the stage sets it.
  let clock = 0
  performance.now = () => clock * 1000
  const renderer = new T.WebGLRenderer({ antialias: !startsLow(), preserveDrawingBuffer: true })
  const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext)
  await Promise.all([loadArt(), packingFigures()])
  const scene = new T.Scene()
  scene.background = new T.Color('#20180f')
  const { group } = packing()
  scene.add(group)
  scene.add(new T.HemisphereLight('#fff1d8', '#3a2c20', 1.3))
  const sun = new T.DirectionalLight('#fff6e4', .9)
  sun.position.set(.4, 3, 1)
  scene.add(sun)
  renderer.setSize(400, 400)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(50, 1, .03, 30)
  const skins: T.SkinnedMesh[] = []
  group.traverse(o => { if (o instanceof T.SkinnedMesh) skins.push(o) })
  // [from, to, lens] in the shop's own metres: the open front faces +z.
  const VIEWS = {
    wrapper: [[-.72, 1.05, .91], [.02, .62, .01], 56],
    glance: [[-.46, 1.18, .66], [-.076, .99, .04], 34],
    twist: [[.157, 1.049, .45], [.31, .73, .04], 31],
    front: [[0, 1.7, .5], [-.4, .7, -2.6], 55], table: [[.55, 1.55, -.75], [-.35, .8, -2.05], 48],
    packa: [[.5, 1.3, -1.25], [-.2, .82, -1.72], 36], packb: [[.5, 1.3, -2.75], [-.18, .82, -2.22], 36],
    handsa: [[.3, 1.2, -1.45], [-.05, .84, -1.7], 26], handsb: [[.3, 1.2, -2.5], [-.05, .84, -2.22], 26],
    stoop: [[-1.25, 1.35, -2.0], [0, .6, -3.0], 46], stoopside: [[-1.35, 1.0, -3.1], [.1, .55, -3.05], 50],
    sacks: [[.62, 1.45, -2.75], [-.15, .45, -3.65], 52], sackfront: [[.55, 1.1, -3.75], [-.1, .5, -3.55], 55], sackback: [[-.65, 1.5, -4.35], [.05, .4, -3.55], 55],
    steady: [[-.1, 1.6, -3.95], [-1.1, 1.0, -2.9], 55], rails: [[-.45, 1.55, -3.3], [-1.15, 1.15, -2.85], 40],
    head: [[.0, 2.0, -1.9], [-1.05, 1.85, -2.7], 40],
    row: [[.55, 1.25, -1.0], [.12, .78, -1.36], 30], rowb: [[-.05, 1.45, -2.5], [.27, .75, -2.1], 36], basket: [[-.55, 1.0, -.85], [-.2, .45, -1.34], 40], slip: [[-.05, 1.35, -3.0], [-.62, 1.08, -3.5], 30], side: [[.66, 1.25, -2.0], [-.2, .85, -1.95], 55],
    talk: [[.55, 1.55, -2.2], [-.65, 1.0, -3.4], 50], climb: [[.55, 1.4, -1.5], [-.95, 1.0, -2.9], 46],
    ladder: [[-.4, 1.5, -1.3], [-1.05, 1.0, -2.8], 46], rungs: [[-.3, 1.0, -2.1], [-1.05, .6, -2.75], 36],
  } as const
  type View = keyof typeof VIEWS
  function draw(view: View) {
    const [from, to, fov] = VIEWS[view]
    camera.fov = fov
    camera.position.set(...from)
    camera.lookAt(...to)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return renderer.domElement
  }
  function seek(time: number) {
    clock = time
    for (const skin of skins) {
      // A portrait also checks its distance to the camera on the first draw.
      const material = Array.isArray(skin.material) ? skin.material[0] : skin.material
      skin.onBeforeRender(renderer, scene, camera, skin.geometry, material, group)
    }
  }
  function shot(time: number, view: View) {
    seek(time)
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
  const photo = (t: number, view: View) => shot(t, view).toDataURL('image/jpeg', .9)
  // The close view starts the portrait fetch. Wait for the fitted head before filming.
  const head = skins.find(mesh => mesh.userData.face === 'wrapping-girl')
  if (!head) throw Error('Missing candy wrapper')
  const initial = head.geometry, limit = Date.now() + 30000
  shot(0, 'wrapper')
  while (head.geometry === initial) {
    if (Date.now() > limit) throw Error('The candy wrapper portrait did not load')
    await new Promise(resolve => setTimeout(resolve, 30))
  }
  shot(0, 'wrapper')
  ready()
  Object.assign(window, { stage: { seek, draw, pair, shot: photo, name: () => '', group, scene, T, tier } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
