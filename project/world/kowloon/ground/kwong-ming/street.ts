import { sites, mountSites, storeyInside } from '../sites'
import type { Storeyed } from '../../../../../engine/storeys'
import { rememberWalls, wallPanels } from '../../../../../engine/batch-visibility'
import { countWhileBuilding, loadStep } from '../../../../../engine/debug-trail'
import { nameWords, stepCount, stepNow, stepsDrawn } from '../../../../../engine/loading-steps'
import { lightGraphics, tier } from '../../../../../engine/quality'
import { loadMode } from '../../../../../engine/load-mode'
import { releaseGeometry, packBatchPositions } from '../../../../../engine/release-geometry'
import { tag, about, docOf } from '../../../../../engine/tag'
import { notice } from '../../shops/shared/notices'
import { rubbishPile } from '../../../../components/props/rubbish'
import { wallAdverts } from './wall-adverts'
import { creditSigns } from './credit-signs'
import { doctorBills } from './doctor-bills'
import { barriers } from './barriers'
import { pierWear } from './pier-wear'
import { laneStudies } from './lane-studies'
import { laneSurfaces } from './lane-surfaces'
import { lanePieces } from './walls-pieces'
import { laneFloor } from './lane-floor'
import { groundPieces, wetLane } from './ground-pieces'
import { tips } from './plan'
import { lightFromShops } from './probes'
import { pavementLight } from './indirect'
import { laneAreas } from './areas'
import { applyAreaLight } from '../../../../../engine/lighting/area-light'
import { salonKey } from '../../studies/hairdresser/indirect'
import { riser } from '../../../../components/plumbing/pipe/riser'
import { wasteStack } from '../../../../components/plumbing/pipe/stack'
import { laneHeight } from './grade'
import { weatherGround, weatherWalls } from './lane-grime'
import { joinGround } from './ground-join'
import { pavingSteps } from './paving-steps'
import { noodleFront } from '../../shops/noodle'
import { overhangs } from './overhangs'
import { tunnels } from './tunnels'
import { massing } from './massing'
import { waterRuns, pipeReturns, waterValves } from './end-runs'
import { waterWear } from './water-main-wear'
import { feeds, hangPipe, wiring } from './wiring'
import { tangles } from './tangles'
import { fallenServices } from './fallen-services'
import { heavyWiring } from './heavy-wiring'
import { northServices } from './north-services'
import { directions } from './directions'
import { servicePassage } from './postman'
import { electrical } from './electrical'
import { approach } from '../tung-tau-tsuen/approach'
import { roadside, roadsideSteps } from '../tung-tau-tsuen/shops'
import { gate } from '../tung-tau-tsuen/approach/plan'
import { salon } from '../../shops/barber/plan'
import { salonMirror } from '../../studies/hairdresser/mirror'
import { shopShadows } from './lighting'
import { checkSeamBoxes, seamBoxes, type SeamBox } from '../../../../../engine/check-seams'
import { frontages } from './frontages'
import { junctions } from './crossings'
import { cleared, demolish } from './demolish'
import * as T from 'three'
import { batch, box, light, random, stagedBatches } from '../../../../../engine/objects'
import { pipe } from '../../../../components/plumbing/pipe'
import { enamel, pressed } from '../../../../components/signs/enamel'
import { worn } from '../../../../materials/surfaces'
import { northEdge, southEdge } from '../../survey/map'
import { paving } from '../../../../materials/wet'
import { subgrade } from '../../../../materials/subgrade'
import { noodleShop } from '../../shops/noodle'
import { crateDetail } from './crate-detail'
import { litterScrap } from './litter-scrap'
import { alleySix } from './alley-six'
import { alleySixFloor } from './alley-six-floor'
import { laneDrift } from './lane-drift'
import { repairShift } from './plan'
import { repairStall } from '../../shops/repair'
import { westCrate } from './plan'

function crateSlat(
  shell: T.Group, finish: T.Material, color: T.Color, length: number,
  height: number, thickness: number, wear: () => number,
) {
  const geometry = new T.BoxGeometry(length, height, thickness, 6, 1, 1)
  const positions = geometry.attributes.position
  const tones = Array.from({ length: 7 }, () => 0.78 + wear() * 0.27)
  const edges = Array.from({ length: 7 }, () => wear() ** 2 * 0.012)
  const colors: number[] = []
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const segment = Math.round((x / length + 0.5) * 6)
    const top = y > 0
    positions.setY(i, y + (top ? -edges[segment] : edges[6 - segment] * 0.4))
    const tone = tones[segment] * (top ? 1.08 : 0.78)
    colors.push(color.r * tone, color.g * tone, color.b * tone)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const slat = new T.Mesh(geometry, finish)
  shell.add(slat)
  return slat
}

// Give the browser a chance to reclaim discarded source meshes during construction.
const yieldStreet = () => new Promise<void>(resolve => setTimeout(resolve, 0))

// The parts of the building work, in order, for the loading screen.
const stages = ['ground and shop fronts', 'Kwong Wing', 'wires and lane services', 'junctions', 'roadside', 'lane surfaces and ground',
  "Mei's building", 'lane pieces', 'lane light', 'merging objects', 'South Street shops'] as const
// Without a name, all are done.
export async function stage(name?: typeof stages[number]) {
  if (name) loadStep('street: ' + name)
  stepCount('street', name ? stages.indexOf(name) : stages.length, stages.length, name)
  await stepsDrawn()
}

// Batch each narrated object separately to keep its name.
async function batchNamed(shell: T.Group, low: boolean, stages?: ReturnType<typeof stagedBatches>) {
  const copies = lightGraphics || !!stages
  const parts = new Map<string, T.Group>()
  const named: [T.Mesh, string][] = []
  const users = new Map<T.BufferGeometry, string | null>()
  // A moving object or an instance may share a static shape even in the last merge.
  if (!copies) shell.traverse(o => {
    if (o.userData.live || o instanceof T.InstancedMesh)
      o.traverse(child => { if (child instanceof T.Mesh) users.set(child.geometry, null) })
  })
  shell.updateMatrixWorld(true)
  shell.traverse(o => {
    for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.live) return
    if (!(o instanceof T.Mesh)) return
    const id = docOf(o)
    if (id) named.push([o, id])
    if (copies || o instanceof T.InstancedMesh) return
    // Each name is merged by itself, which moves its shapes. One that stands under a second name needs a copy there,
    // or it is moved twice: the pegs on the washing lines, which also lie in the peg tin.
    const user = users.get(o.geometry)
    if (user === undefined) users.set(o.geometry, id ?? '')
    else if (user !== (id ?? '')) o.geometry = new T.BufferGeometry().copy(o.geometry)
  })
  users.clear()
  let last = performance.now(), moved = 0
  for (const [mesh, id] of named) {
    if (stages && ++moved % 1024 === 0 && performance.now() - last > 24) {
      await yieldStreet()
      last = performance.now()
    }
    let part = parts.get(id)
    if (!part) parts.set(id, part = tag(new T.Group(), id))
    // attach() would rebuild position, turn and scale, which drops the shear of the approach runs
    // and leaves their walls in steps. Carry the whole matrix across instead.
    mesh.matrix.copy(mesh.matrixWorld)
    mesh.matrixAutoUpdate = false
    mesh.removeFromParent()
    part.add(mesh)
  }
  // The groups now own these meshes. Let each batch release its inputs.
  named.length = 0
  // Keep separate storeys and runs of pipe out of one large bounding box.
  // A storey must also be its own batch before it can unload on its own.
  const section = lightGraphics || loadMode !== 'full' ? (center: T.Vector3, mesh: T.Mesh) => {
    const floor = center.y > 2.68 ? '/floor' + Math.floor((center.y - 2.68) / 2.72) : ''
    const doc = docOf(mesh)
    return doc === 'pipe' || doc === 'lane-litter' ? floor + '/run' + Math.floor(center.z / 4) : floor
  } : undefined
  // Later stretches can reuse the very same source geometry.
  batch(shell, true, section, copies, stages)
  for (const [id, part] of parts) {
    if (performance.now() - last > (copies ? 40 : 150)) {
      if (lightGraphics) await yieldStreet()
      else {
        await stepNow('merging objects: ' + nameWords(id))
      }
      last = performance.now()
    }
    batch(part, true, section, copies, stages)
    if (low && tier === 'low') releaseGeometry(part, lightGraphics, lightGraphics)
    shell.add(part)
  }
}

// Only the finished batches have fixed world transforms. Live children such as workers and fans still update normally.
// A phone also stores where their corners are in half the space.
function settle(root: T.Object3D) {
  root.updateMatrixWorld(true)
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.partsOwner !== o.uuid || o.children.length) return
    for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.live) return
    if (lightGraphics) packBatchPositions(o)
    o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false
  })
}

// A phone cannot hold the street's 150,000 separate meshes until the end: the page is closed while they are built
// (docs/architecture.md, Loading modes). Full WebGPU also joins finished stretches to limit peak memory.
// Left for the end is whatever a later step still has to find mesh by mesh: the lane, for its light map, and Mei's
// lot, which is cleared before her building goes up. A building or a run of wires that only touches the lane gives up
// every piece that stands clear of it, so one corner does not keep thousands of pieces apart until the end.
// These stay in one piece: demolish() takes a shop canopy whole, and groundPieces() takes the drain covers off the shell.
const keptWhole = new Set(['lane-overhang', 'lane-drain-cover'])
function mergeAsBuilt(shell: T.Group, low: boolean, fit?: (part: T.Object3D) => void) {
  const lane = laneAreas().flatMap(area => area.inside.map(box => box.clone().expandByScalar(.2)))
  let waiting = [...lane,
    new T.Box3(new T.Vector3(cleared.west, -Infinity, cleared.north), new T.Vector3(cleared.east, Infinity, cleared.south))]
  const merged: T.Group[] = [], panels: ReturnType<typeof wallPanels> = [], boxes: SeamBox[] = []
  const stages = lightGraphics ? undefined : stagedBatches()
  // The debug totals include finished stretches even while they are out of
  // the way of the remaining construction and the lane light map.
  const building = new T.Group().add(shell)
  const bounds = new T.Box3()
  let seen = 0
  const waits = (object: T.Object3D) => bounds.setFromObject(object).isEmpty() || waiting.some(box => box.intersectsBox(bounds))
  // Moves the pieces of an object that stand clear into the stretch, where they stand and under the name they had.
  function takeClear(object: T.Object3D, stretch: T.Group) {
    if (object.userData.live || object instanceof T.InstancedMesh || keptWhole.has(object.userData.doc)) return
    if (!(object instanceof T.Mesh) || object.children.length) {
      for (const child of [...object.children]) takeClear(child, stretch)
      return
    }
    if (waits(object)) return
    object.userData.doc ??= docOf(object)
    object.matrix.copy(object.matrixWorld)
    object.matrixAutoUpdate = false
    stretch.add(object)
  }
  return {
    panels, boxes, building,
    // A combined bounding box can cross the lot or the lane even though
    // every piece stands clear. Only test the original pieces that waited.
    setAside() {
      if (merged.length) building.add(...merged)
      seen = 0
    },
    // Merges what was added to the shell since the last call and stands clear of the places that wait.
    async now() {
      shell.updateMatrixWorld(true)
      const stretch = new T.Group()
      for (const child of shell.children.slice(seen)) {
        if (waits(child)) takeClear(child, stretch)
        else stretch.add(child)
      }
      if (stretch.children.length) {
        shell.add(stretch)
        panels.push(...wallPanels(stretch))
        if (import.meta.env.DEV) for (const box of seamBoxes(stretch)) boxes.push(box)
        await batchNamed(stretch, low, stages)
        // Not left for the end, where it all comes on top of the most the page ever holds.
        settle(stretch)
        fit?.(stretch)
        merged.push(stretch)
      }
      seen = shell.children.length
    },
    // Call once Mei's building stands. Nothing on her lot has to wait now, so only the lane is left for the end.
    async lotBuilt() {
      waiting = lane
      this.setAside()
      await this.now()
      this.setAside()
    },
    // The last merge takes only what waited.
    async rest() {
      await batchNamed(shell, low, stages)
      if (stages) {
        let last = performance.now()
        for (const _ of stages.finish()) if (performance.now() - last > 24) {
          await yieldStreet()
          last = performance.now()
        }
      }
      if (merged.length) shell.add(...merged)
    },
  }
}

// The inside of one storey of a building, for when the street was built with only its shell.
export async function storey(building: Storeyed, n: number, low: boolean, fit?: (part: T.Object3D) => void) {
  const root = new T.Group()
  root.add(storeyInside(building, n))
  await yieldStreet()
  await batchNamed(root, low)
  settle(root)
  fit?.(root)
  return root
}

// The road by itself, for when the street was built without it. A part a frame, so that play goes on meanwhile.
export async function northRoad(low: boolean, fit?: (part: T.Object3D) => void) {
  const root = new T.Group(), road = new T.Group(), lights: T.Object3D[] = []
  road.position.set(gate.x, 0, gate.z)
  root.add(road)
  for (const _ of roadsideSteps(road)) await new Promise(resolve => setTimeout(resolve, 30))
  root.updateMatrixWorld(true)
  for (const child of [...road.children]) if (child instanceof T.Light) { root.attach(child); root.remove(child); lights.push(child) }
  await batchNamed(root, low)
  settle(root)
  fit?.(root)
  if (lights.length) root.add(...lights)
  return root
}

export async function street(scene: T.Scene, low: boolean, progress?: (percent: number, label: string) => void,
  fit?: (part: T.Object3D) => void, withRoad = true, mergeDesktop = false) {
  const shell = new T.Group()
  // ?merge=late keeps the single final merge for comparisons.
  const mergePhone = lightGraphics && new URLSearchParams(location.search).get('merge') !== 'late'
  const early = mergePhone || mergeDesktop ? mergeAsBuilt(shell, low, fit) : null
  countWhileBuilding(early?.building ?? shell)
  await stage('ground and shop fronts')
  // Opaque subgrade keeps the sky out of subpixel cracks between adjacent slabs.
  // Drawn after the floors over it, so that its parallax march runs only where it can be seen.
  about(shell, 'lane-ground', () => { box(shell, [0, -0.23, 0], [112, 0.18, 240], subgrade()).renderOrder = 1 })
  const r = random(44),
    iron = '#353b35',
    rust = '#6a3f2b'
  const wall = worn('plaster', 45),
    tiles = worn('tile', 21),
    shutter = worn('shutter', 48)
  const floor = paving(scene, low, northEdge, southEdge)
  pavementLight(floor)
  weatherGround(floor)
  floor.name='kwong-ming-pavement'
  tag(floor, 'lane-pavement')
  about(shell, 'lane-steps', () => pavingSteps(shell))
  noodleShop(shell, scene, low)
  repairStall(shell, scene, { shift: repairShift, signWall: .85 })
  frontages(shell, scene, wall, tiles, shutter)
  if (salon.enabled) scene.add(salonMirror(salon.x, salon.z, low))
  if (salon.enabled) {
    const baked = !low && new URLSearchParams(location.search).get('bake') !== 'off'
    light(scene, [-2.87, 1.99, 2.16], '#ffe6bd', baked ? .68 : 3.85, 3.35)
    if (baked) salonKey(scene)
  }
  for (const side of [-1, 1]) {
    const runs = side === 1 ? [4.72, 2.34, -4.38, -7.42] : [4.02, 0.15, -6.08, -9.95]
    for (const z of runs) {
      const shift = [2.34,-4.38,0.15,4.02].includes(z) ? .53 : 0
      pierWear(shell, about(shell, 'lane-wall-pier', () => box(shell, [side * (1.41-shift), 1.63, z], [0.16, 3.26, 0.18], wall)), side, z)
      const drain = riser(3.345, z > 2 ? '#875031' : '#645b49', z)
      drain.position.set(side * (1.33-shift), -.015, z)
      if (side === 1) drain.rotation.y = Math.PI
      shell.add(tag(drain, 'pipe'))
      if (z === -6.08 || z === 4.72 || z === -4.38) {
        const at = z === 4.72 ? 4.38 : z === -6.08 ? -6.31 : z === -4.38 ? -4.155 : z
        const meter = tag(electrical(shell, side, at), 'meter')
        if (side > 0) meter.position.x = z === 4.72 ? 1.405 : .87
        else meter.position.x=-1.405
        about(shell, 'wires', () => feeds(shell, side, at, meter.position.x))
      }
    }
    if (side<0) for(const [i,{x,y,radius,finish}] of waterRuns.entries()){
      const p = pipe(20, radius, finish)
      p.position.set(x,y,-12)
      hangPipe(p, radius, 3.31)
      about(shell, 'lane-water-main', () => { pipeReturns(shell,i); waterValves(shell,i); waterWear(shell,i) })
      shell.add(tag(p, 'lane-water-main'))
    }
  }
  // Photographs in City of Darkness show iron waste stacks entering broken gullies and tipped rubbish.
  // Their positions here are inferred.
  for (const [side, z, radius, sweep] of [[1, 2.8, .068, 0], [1, 6.74, .074, 0], [-1, 6.68, .074, .6]]) {
    const drop = wasteStack(3.36, radius, side * sweep)
    drop.position.set(side * 1.49, 0, z)
    if (side > 0) drop.rotation.y = Math.PI
    shell.add(tag(drop, 'lane-waste-stack'))
  }
  for (const { side, z, length, depth } of tips) {
    const pile = rubbishPile(length, depth, r)
    pile.position.set(side * 1.48, 0, z)
    if (side > 0) pile.rotation.y = Math.PI
    shell.add(tag(pile, 'lane-rubbish'))
  }
  noodleFront(shell,tiles,wall,rust)
  overhangs(shell, wall)
  await early?.now()
  const mount = mountSites(shell, scene, low, lightGraphics, async () => { await early?.now(); await yieldStreet() })
  await stage('Kwong Wing')
  const roots = await mount('standing')
  await early?.now()
  await stage('wires and lane services')
  about(shell, 'wires', () => wiring(shell, r))
  tangles(shell)
  fallenServices(shell)
  about(shell, 'wires', () => heavyWiring(shell))
  northServices(shell, scene, low)
  wallAdverts(shell)
  barriers(shell)

  servicePassage(shell, scene)
  directions(shell,salon.enabled)
  // The second plate's wording is inferred: the workshop sells wholesale and retail.
  const [header, trade] = ([['\u751f\u8a18\u88fd\u9eb5\u5ee0', -2.47], ['\u6279\u767c\u96f6\u552e', -3.53]] as const).map(([text, z], i) => {
    const plate = pressed(enamel(text, .8, 0.26, '#d6cdb5', i ? '#7a2318' : '#251e18', 0), .02, 5 + i)
    plate.position.set(.878, 2.32, z)
    plate.rotation.y = -Math.PI / 2
    about(shell, 'lane-sign-sang-kee', () => box(shell,[.928,2.33,z],[.059,.3,.84],rust))
    return plate
  })
  notice(shell,header,'lane-sign-sang-kee','Sang Kee Noodle Factory',.8,.26)
  shell.add(tag(header, 'lane-sign-sang-kee'), tag(trade, 'lane-sign-sang-kee'))
  const [a, b, c, d] = westCrate
  const crateWidth = b - a
  const crateLength = d - c
  const crateX = (a + b) / 2
  const crateZ = (c + d) / 2
  const boardThickness = 0.018
  const wear = random(73)
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  const firstCrate = shell.children.length
  for (const [level, palette] of [
    ['#3f6254', '#506956', '#415e52', '#597361'],
    ['#86422d', '#aa593d', '#93482f', '#b16a4b'],
  ].entries()) {
    const finish = level === 0 ? '#364638' : '#653c29'
    const base = level * 0.34
    box(shell, [crateX, base + 0.047, crateZ], [crateWidth - 0.038, 0.022, crateLength - 0.038], finish)
    for (const x of [a + 0.037, b - 0.037])
      for (const z of [c + 0.037, d - 0.037])
        box(shell, [x, base + 0.17, z], [0.04, 0.34, 0.04], finish)

    const rows = level === 0 ? [0.078, 0.151, 0.224, 0.295] : [0.074, 0.144, 0.216, 0.296]
    for (const [row, center] of rows.entries()) {
      const height = [0.058, 0.042, 0.055, 0.068][row]
      for (const x of [a + boardThickness / 2, b - boardThickness / 2]) {
        const color = new T.Color(palette[row]).multiplyScalar(x < crateX ? 1 : 0.83)
        const board = crateSlat(shell, wood, color, crateLength, height, boardThickness, wear)
        board.position.set(x, base + center, crateZ)
        board.rotation.y = Math.PI / 2
      }
      for (const z of [c + boardThickness / 2, d - boardThickness / 2]) {
        const color = new T.Color(palette[row]).multiplyScalar(0.89)
        const board = crateSlat(shell, wood, color, crateWidth - 0.036, height, boardThickness, wear)
        board.position.set(crateX, base + center, z)
      }
    }
  }
  crateDetail(shell, westCrate, .68)
  for (const part of shell.children.slice(firstCrate)) tag(part, 'lane-crates')
  const firstScrap = shell.children.length
  // Each scrap rests on the paving as built, or floats where the paving dips below the standing water.
  const down = new T.Raycaster(), from = new T.Vector3(), straight = new T.Vector3(0, -1, 0)
  floor.updateMatrixWorld()
  const rest = (x: number, z: number) => {
    const step = laneHeight(x, z)
    if (step > 0) return step + .008
    down.set(from.set(x, 1, z), straight)
    return Math.max(.003, down.intersectObject(floor, false)[0]?.point.y ?? 0) + .0015
  }
  // Nothing is left lying over the gully at the foot of the steps.
  const clear = (x: number, z: number) => Math.hypot(x - .88, z + 6.81) < .42 ? z + .8 : z
  for (let i = 0; i < 88; i++) {
    const x = (r() > 0.5 ? 1 : -1) * (0.48 + r() * 0.85)
    const z = r() * 19 - 11
    const scrap = litterScrap(
      shell, i, [x, rest(x, z), clear(x, z)],
      [0.05 + r() * 0.12, 0.035 + r() * 0.1],
      ['#908469', rust, iron, '#626451'][i % 4],
    )
    scrap.rotation.y = r() * 6
    scrap.rotation.z = r() * 0.07
  }
  // Little knots where the wash water has pushed things together by the walls.
  const drift = random(512)
  for (let k = 0; k < 22; k++) {
    const side = k % 2 ? 1 : -1, cz = -6.6 + k * .6 + drift() * .5, cx = side * (.62 + drift() * .4)
    for (let n = 0; n < 6; n++) {
      const x = cx + (drift() - .5) * .22, z = clear(x, cz + (drift() - .5) * .34)
      const scrap = litterScrap(shell, k * 6 + n + 100, [x, rest(x, z) + n * .0006, z], [.035 + drift() * .08, .025 + drift() * .065], '')
      scrap.rotation.y = drift() * 6
    }
  }
  for (const part of shell.children.slice(firstScrap)) tag(part, 'lane-litter')
  laneDrift(shell, rest)
  await early?.now()
  await stage('junctions')
  shopShadows(scene, low)
  junctions(shell, scene, wall)
  joinGround(shell, floor, southEdge)
  approach(shell)
  await early?.now()
  await stage('roadside')
  if (withRoad) {
    const road = new T.Group()
    roadside(road, scene)
    road.position.set(gate.x, 0, gate.z)
    for (const child of [...road.children]) if (child instanceof T.Light) scene.attach(child)
    shell.add(road)
  }
  await early?.now()
  await stage('lane surfaces and ground')
  await stepNow('lane surfaces: worn walls')
  weatherWalls(shell)
  await stepNow('lane surfaces: things along the lane')
  laneStudies(shell, scene)
  await stepNow('lane surfaces: walls and floor')
  laneSurfaces(shell)
  laneFloor(shell)
  await stepNow('lane surfaces: wet ground')
  wetLane(shell, floor)
  await stepNow('lane surfaces: ground pieces')
  groundPieces(shell)
  early?.setAside()
  demolish(shell)
  await stepNow('buildings around the lane')
  massing(shell, roots)
  tunnels(shell, floor)
  alleySix(shell, rest)
  alleySixFloor(shell, rest)
  await early?.now()
  if (lightGraphics) {
    progress?.(68, 'Building apartments...')
    await yieldStreet()
  }
  await stage("Mei's building")
  await mount('cleared')
  await stage('lane pieces')
  lanePieces(shell)
  // After the lot is demolished and rebuilt, so neither plate is taken with the old shell.
  creditSigns(shell)
  doctorBills(shell)
  await early?.lotBuilt()
  if (lightGraphics) {
    progress?.(71, 'Grouping street objects...')
    await yieldStreet()
  }
  for (const site of sites) site.register?.(scene)
  rememberWalls(scene, shell, early?.panels)
  if (import.meta.env.DEV) {
    const inspection = (window as Window & {
      __inspectRoomGeometry?: (buildings: Map<string, T.Group>) => void
    }).__inspectRoomGeometry
    if (inspection) {
      inspection(roots)
      return 0
    }
  }
  const conflicts = import.meta.env.DEV ? checkSeamBoxes([...(early?.boxes ?? []), ...seamBoxes(shell)], floor) : 0
  // Before the meshes are merged; the lane's lamps still hang in the scene and the shell.
  await stage('lane light')
  applyAreaLight(laneAreas(), shell, ...scene.children)
  await stage('merging objects')
  if (early) await early.rest()
  else if (!(import.meta.env.DEV && (window as any).__noBake)) await batchNamed(shell, low)
  loadStep('street: merged')
  if (!low) lightFromShops(shell)
  if (!low) {
    floor.receiveShadow = true
    shell.traverse(mesh => {
      mesh.castShadow = true
      mesh.receiveShadow = true
    })
  }
  settle(shell)
  countWhileBuilding(null)
  scene.add(shell)
  sky(scene)
  return conflicts
}

// What the street stands under, also where it comes from finished files.
export function sky(scene: T.Scene) {
  scene.add(new T.HemisphereLight(0xaccdd8, 0xaa8e6a, 0.44))
  scene.background = new T.Color('#152925')
  scene.fog = new T.FogExp2('#334d4d', 0.083)
}
