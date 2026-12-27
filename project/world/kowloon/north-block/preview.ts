import { loadNoodleMachines } from '../../../components/props/noodle-machines'
import { loadTaxi } from '../../../components/vehicles/taxi'
import * as T from 'three'
import { northBlock } from './build'
import { yard } from './yard'
import { alleyBMetres, alleyWidth, crossLane, fromPlan, type Plan } from './plan'
import { loadRubbish } from '../../../components/props/rubbish'
import { loadGoods } from '../../../components/retail/goods'
import { loadProduce } from '../../../components/retail/produce'
import { loadPainted } from '../../../materials/painted'
import { loadCrowd, loadPeople } from '../../../components/characters/people'
import { shops } from './shops'
import { pointAt, stair, storeyRise } from './elevation'
import { loadShopLights } from './shop-light'
import { lightAlley, loadAlleyLight } from './alley-light'
import { loadCushions } from '../studies/hairdresser/cushions'
import { loadBarberProps } from '../shops/barber'
import { loadSalonLight, loadSurfaceLight } from '../studies/hairdresser/indirect'
import { abreast } from './shops'
import { weather } from './weather'
import { loadSignFont } from './photo-signs'
import { tier } from '../../../../engine/quality'

// ?preview=block&view=top|road|mouth|alley|alley2|cross
// Camera spots come from the traced alley, so they stay inside it when the trace is refitted.
function views(): Record<string, [number, number, number, number, number, number]> {
  const a = alleyBMetres, c = crossLane.map(fromPlan), at = (k: number) => a[Math.min(k, a.length - 1)]
  const spot = (from: Plan, to: Plan, y = 1.65): [number, number, number, number, number, number] => [from[0], y, from[1], to[0], y - .05, to[1]]
  // From the lane, a little to one side: the lane is too narrow to face a shop square on from far off.
  const front = (i: number, along = 1.5): [number, number, number, number, number, number] => {
    const s = shops[i]
    return [s.x - s.nx * 1.15 + s.tx * along, 1.6, s.z - s.nz * 1.15 + s.tz * along, s.x + s.nx * .8 - s.tx * .2, 1.25, s.z + s.nz * .8 - s.tz * .2]
  }
  return {
    top: [8, 120, 40, 8, 0, 40],
    road: [-8, 1.7, -9, 4, 3, 2],
    roadup: [-6, 1.7, -8, 8, 17, 1],
    mouth: [at(0)[0], 1.65, -3.5, at(4)[0], 1.7, at(4)[1]],
    alley: spot(at(4), at(9)),
    alley2: spot(at(12), at(18)),
    cross: spot(c[3], c[7]), // c[0] lies inside a lot
    cycle: front(0), barber: front(1), store: front(2), dentist: front(3), provisions: front(4),
    barberIn: [shops[1].x + shops[1].nx * .6, 1.5, shops[1].z + shops[1].nz * .6, shops[1].x + shops[1].nx * 3, 1, shops[1].z + shops[1].nz * 3],
    pair: front(1, 3.4),
    stair: (() => { const a = pointAt(stair.s - 3), b = pointAt(stair.s + 4); return [a.x, 1.6, a.z, b.x + b.nx * .5, 1.8, b.z + b.nz * .5] })(),
    passage: (() => { const a = pointAt(stair.s + 4 * stair.tread * 3 + 3), b = pointAt(stair.s + 12 * stair.tread + 9); return [a.x + a.nx * .45, storeyRise + 1.55, a.z + a.nz * .45, b.x + b.nx * .45, storeyRise + 1.4, b.z + b.nz * .45] })(),
    gallery: (() => { const a = pointAt(stair.s + 5), b = pointAt(stair.s + 9); return [a.x + a.nx * .5, storeyRise + 1.5, a.z + a.nz * .5, b.x + b.nx * .6, storeyRise + 1.1, b.z + b.nz * .6] })(),
    cycleIn: [shops[0].x + shops[0].nx * .5, 1.5, shops[0].z + shops[0].nz * .5, shops[0].x + shops[0].nx * 3, 1, shops[0].z + shops[0].nz * 3],
  }
}

const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// 0 in the open on the road, 1 inside an alley.
export function enclosure(x: number, z: number) {
  const d = Math.min(distTo(x, z, alleyBMetres), distTo(x, z, crossLane.map(fromPlan)))
  // Behind the road front the block is walled in, so even the wider gaps between lots stay dim.
  return (1 - .25 * sm(.6, 2.4, d)) * sm(1, 4, z)
}
function distTo(x: number, z: number, line: Plan[]) {
  let best = 1e9
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return best
}

// Low evening sun from over the road, so boards, balconies and ledges throw shadows down the city front. The block does not
// move, so the shadow map is drawn once after the shops are fitted.
function daylight(scene: T.Scene, sun: T.DirectionalLight) {
  scene.userData.exposure = 1.15
  sun.position.set(-34, 52, -30)
  sun.target.position.set(0, 8, 8)
  scene.add(sun.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 48, bottom: -48, near: 5, far: 170 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .04
  sun.shadow.autoUpdate = false
  scene.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    o.receiveShadow = true
    // The estate over the road would lay one hard slab of shade across the whole carriageway.
    const across = o.parent?.name === 'far-side'
    o.castShadow = !across && ![o.material].flat().some(m => m.transparent || m instanceof T.MeshBasicMaterial)
  })
  sun.shadow.needsUpdate = true
}

export async function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  await Promise.all([loadRubbish(), loadPainted(), loadNoodleMachines(), loadPeople(true).then(loadCrowd), loadGoods(), loadProduce(), loadSignFont(), loadTaxi()])
  const [alleyLight] = await Promise.all([loadAlleyLight(), loadShopLights(), loadCushions(), loadSurfaceLight(), loadSalonLight(), loadBarberProps()])
  scene.background = new T.Color('#8f9aa3')
  scene.fog = new T.Fog('#8f9aa3', 30, 140)
  const sky = new T.HemisphereLight('#a9b6c4', '#3b3832', 1.5)
  const fittings: Promise<void>[] = []
  const block = northBlock(fittings)
  lightAlley(block, alleyLight)
  scene.add(block, yard(), sky)
  const shopsReady = Promise.allSettled(fittings)
  const sun = new T.DirectionalLight('#ffe8c4', 1.1)
  sun.position.set(-30, 60, 20)
  scene.add(sun)
  // Daylight does not reach the floor of a 2 m lane between 12-storey walls (study-0, study-4, moma96, blue5). Sky and sun
  // fade out with how enclosed the viewer is, so the lane is lit only by tubes, doorways and shop light.
  scene.userData.enclose = (x: number, z: number) => {
    const e = enclosure(x, z)
    sky.intensity = 1.5 - 1.28 * e
    sun.intensity = 1.1 * (1 - e)
    const dim = new T.Color('#8f9aa3').multiplyScalar(1 - .55 * e)
    ;(scene.background as T.Color).copy(dim)
    ;(scene.fog as T.Fog).color.copy(dim)
  }
  // Lamps along the two lanes. Each is a real fitting on a bracket plus one light, so the colours vary and no stretch is a
  // flat green wash: pale fluorescent tubes, bare warm bulbs, light spilling from a lit window and a coloured shop sign
  // (study-0, blue5, moma96). The count is the same on Mid as before (8 on alley B, 4 on the cross lane); Low gets 3 per lane.
  const glow = (c: string) => new T.MeshBasicMaterial({ color: c })
  const bracket = new T.MeshStandardMaterial({ color: '#2b2a27', roughness: .8 })
  const fit = {
    tube: { color: '#e9f1ff', power: 2.6, reach: 6, y: 2.45 },
    bulb: { color: '#ffb868', power: 2, reach: 4.5, y: 2.3 },
    window: { color: '#ffd08a', power: 2.2, reach: 5, y: 3.3 },
    sign: { color: '#ff7a5c', power: 2, reach: 4, y: 2.7 },
    cool: { color: '#e9f1ff', power: 2.4, reach: 5.5, y: 2.5 },
  }
  scene.updateMatrixWorld(true)
  const solid: T.Object3D[] = []
  scene.traverse(o => { const m = (o as T.Mesh).material as T.Material | undefined; if ((o as T.Mesh).isMesh && m && !m.transparent) solid.push(o) })
  const ray = new T.Raycaster()
  const flickers: { light: T.PointLight, power: number, tube: T.MeshBasicMaterial, colour: T.Color, at: number }[] = []
  const lamp = (line: Plan[], k: number, kind: keyof typeof fit, side: 1 | -1) => {
    const a = line[Math.min(line.length - 2, k)], b = line[Math.min(line.length - 1, k + 1)]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len
    const f = fit[kind], wall = alleyWidth / 2 - .04
    // Lamps cross to the other wall rather than hang in front of a shop.
    if (abreast(a[0] - dz * side * wall, a[1] + dx * side * wall, .5)) side = side === 1 ? -1 : 1
    // Fixed to the wall that is actually there. Where the lane opens out there is none, so no lamp hangs in the air.
    ray.set(new T.Vector3(a[0], f.y, a[1]), new T.Vector3(-dz * side, 0, dx * side))
    ray.far = wall + .45
    const hit = ray.intersectObjects(solid, false)[0]
    if (!hit || hit.distance < wall - .35) return
    const wx = a[0] - dz * side * (hit.distance - .02), wz = a[1] + dx * side * (hit.distance - .02), yaw = Math.atan2(-dz, dx)
    const into = (m: number) => [wx + dz * side * m, wz - dx * side * m] as const
    const light = new T.PointLight(f.color, f.power, f.reach, 1.6)
    const [lx, lz] = into(.35)
    light.position.set(lx, f.y, lz)
    scene.add(light)
    const part = (g: T.BufferGeometry, m: T.Material, depth: number, y: number) => {
      const mesh = new T.Mesh(g, m)
      const [mx, mz] = into(depth)
      mesh.position.set(mx, y, mz)
      mesh.rotation.y = yaw
      scene.add(mesh)
    }
    if (kind === 'tube' || kind === 'cool') {
      part(new T.BoxGeometry(.1, .03, .03), bracket, .06, f.y)
      const tube = glow(kind === 'tube' ? '#b9d8c8' : '#b4c8d8')
      part(new T.BoxGeometry(.62, .04, .05), tube, .08, f.y)
      part(new T.BoxGeometry(.12, .03, .12), bracket, .02, f.y + .03) // the plate that holds it to the wall
      // Cream end caps, and the channel back over the tube on two stays.
      const cap = new T.MeshLambertMaterial({ color: '#cfc9b2' })
      for (const x of [-.325, .325]) part(new T.BoxGeometry(.035, .065, .065).translate(x, 0, 0), cap, .08, f.y)
      part(new T.BoxGeometry(.66, .022, .065), bracket, .08, f.y + .035)
      for (const x of [-.24, .24]) part(new T.BoxGeometry(.018, .018, .09).translate(x, 0, 0), bracket, .035, f.y + .035)
      flickers.push({ light, power: f.power, tube, colour: tube.color.clone(), at: flickers.length * 3.7 + k })
    } else if (kind === 'bulb') {
      part(new T.BoxGeometry(.02, .02, .24), bracket, .11, f.y + .06) // out from the wall to the bulb
      part(new T.BoxGeometry(.14, .2, .04), bracket, .0, f.y + .06) // wall plate
      // The flex runs up the wall from the plate, held by two clips, with a loose loop where it was joined.
      for (const [dx, dy, h] of [[.028, .42, .5], [.028, .93, .4]] as const) part(new T.CylinderGeometry(.006, .006, h, 5), bracket, dx, f.y + dy)
      part(new T.TorusGeometry(.045, .006, 4, 14), bracket, .035, f.y + .69)
      for (const dy of [.3, .98]) part(new T.BoxGeometry(.02, .016, .04), bracket, .02, f.y + dy)
      part(new T.ConeGeometry(.11, .07, 12, 1, true), bracket, .22, f.y + .075) // tin shade
      part(new T.CylinderGeometry(.022, .022, .05, 8), bracket, .22, f.y + .045) // holder
      part(new T.SphereGeometry(.04, 8, 6), glow('#fff0c8'), .22, f.y)
    } else if (kind === 'window') {
      // A lit window is a pale quad on the wall face with a dark frame.
      part(new T.PlaneGeometry(.7, .8), new T.MeshBasicMaterial({ color: '#ffd9a0', side: T.DoubleSide }), .0, f.y)
    } else {
      // A lit red box sign for a herbal tea seller, lettered on both faces.
      const board = document.createElement('canvas')
      board.width = 256
      board.height = 140
      const c = board.getContext('2d')!
      c.fillStyle = '#b8281c'; c.fillRect(0, 0, 256, 140)
      c.strokeStyle = '#ffd9a0'; c.lineWidth = 6; c.strokeRect(9, 9, 238, 122)
      c.fillStyle = '#fff0d8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 82px serif'
      c.fillText('\u{6DBC}\u{8336}', 128, 74)
      const face = new T.CanvasTexture(board)
      face.colorSpace = T.SRGBColorSpace
      part(new T.BoxGeometry(.04, .3, .55), glow('#7a1d14'), .3, f.y)
      for (const s of [-1, 1]) {
        const [mx, mz] = into(.3), mesh = new T.Mesh(new T.PlaneGeometry(.55, .3), new T.MeshBasicMaterial({ map: face }))
        mesh.position.set(mx + Math.cos(yaw) * s * .022, f.y, mz - Math.sin(yaw) * s * .022)
        mesh.rotation.y = yaw + s * Math.PI / 2
        scene.add(mesh)
      }
      part(new T.BoxGeometry(.6, .02, .02), bracket, .28, f.y + .17)
    }
  }
  const lowTier = tier === 'low'
  const alleySet: [number, keyof typeof fit, 1 | -1][] = [[15, 'cool', -1], [13, 'tube', -1], [19, 'tube', 1]] // Shop fronts have their own tubes; the lane has few.
  for (const [i, [k, kind, side]] of alleySet.entries()) lamp(alleyBMetres, k, kind, side)
  const crossLine = crossLane.map(fromPlan)
  const crossSet: [number, keyof typeof fit, 1 | -1][] = [[9, 'tube', -1]]
  for (const [i, [k, kind, side]] of crossSet.entries()) lamp(crossLine, k, kind, side)
  const far = (await import('./farside')).farSide(scene)
  const life = await (await import('./streetlife')).streetLife(scene)
  const kerbside = (await import('./furniture')).furniture(scene)
  // The plan turns the road 5.6 degrees east of alley B; the straight road-side work is turned to match.
  ;(await import('./road-bend')).bendRoad([block, far, life, kerbside], scene.userData.blockers ?? [])
  // The same test as the renderer's: phones and lower settings have no shadow or shading pass.
  if (tier === 'high' && !matchMedia('(pointer:coarse)').matches && new URLSearchParams(location.search).get('light') !== 'flat') {
    await shopsReady
    daylight(scene, sun)
  }
  // After daylight(), so it can read the exposure set for High.
  const skies = weather(scene, sky, sun, enclosure)
  const tickers = new T.Group()
  // Each tube stutters for under a second every dozen or so: a failing starter, never in step with the others.
  const flicker = (t: number) => {
    for (const f of flickers) {
      const phase = (t + f.at) % (11 + f.at % 7)
      const on = phase > .8 || Math.sin(phase * 61) + Math.sin(phase * 23) > -.2 ? 1 : .12
      f.light.intensity = f.power * on
      f.tube.color.copy(f.colour).multiplyScalar(on)
    }
  }
  tickers.userData.tickers = [(t: number, _dt: number, at: T.Vector3) => skies(t, at), flicker]
  scene.add(tickers)
  const params = new URLSearchParams(location.search)
  // Hand the scene to offline tools (the Blender reference export) when asked.
  if (params.get('debug')) (window as unknown as { __kw: unknown }).__kw = { scene, camera, T, exporter: (await import('three/addons/exporters/GLTFExporter.js')).GLTFExporter }
  camera.far = 400
  camera.updateProjectionMatrix()
  if (params.get('walk') || !params.get('view')) return (await import('./walk')).walk(scene, camera, canvas)
  const name = params.get('view') || 'mouth'
  // ?cam=x,y,z,tx,ty,tz places the camera exactly, so two builds can be compared from the same spot.
  const cam = params.get('cam')?.split(',').map(Number)
  const all = views(), v = cam && cam.length === 6 ? cam as [number, number, number, number, number, number] : all[name] || all.mouth
  camera.position.set(v[0], v[1], v[2])
  camera.lookAt(v[3], v[4], v[5])
  return (t: number) => skies(t, camera.position)
}
