import { objectWear } from '../world/kowloon/ground/kwong-ming/object-wear'
import { look } from '../engine/lighting/look'
import { sites } from '../world/kowloon/ground/sites'
import { eyeView, walkingView } from './perspective'
import { boxDistance, detailRadius } from '../../engine/graphics-preferences'
import { distanceSetting } from './distance-setting'
import { loadWingSolids, wingSolids } from '../world/kowloon/buildings/kwong-wing/site'
import { showGpuMemory } from './graphics-setup'
import { streamingTarget } from './graphics-benchmark'
import { updateFloors } from '../../engine/scene-floor-light'
import { viewSweep } from '../../engine/view-sweep'
import { autoWalk } from '../../engine/auto-walk'
import { emptyShapes, letGo } from '../../engine/let-go'
import { forgetParts } from '../../engine/entities'
import { freeAtOnce } from '../../engine/free-memory'
import { fixtureAreaChanged } from '../../engine/fixture-shadows'
import { loadMode } from '../../engine/load-mode'
import { areasAhead, planAreas, settleAreaPlan, weigh, type Spot } from '../../engine/areas'
import { growDesktopRoom, learnRoom, roomShare } from '../../engine/device-room'
import { keepPlace, lastPlace } from '../../engine/last-place'
import { areaLimit, builtWhole, keptWhole, phoneRoom, readyRoom, worldAreas, type WorldArea } from '../world/kowloon/areas'
import { bareUpstairs, lightGraphics, phoneScenery, making, paintLimit, textureTiers, tier } from '../../engine/quality'
import { firstSteps } from '../../engine/ready-made/route-coverage'
import { reachable } from '../../engine/ready-made/spots'
import { neverMoves, readyWorld, type ReadyArea } from '../../engine/ready-made'
import { readNotices, writeNotices, type WrittenNotice } from '../world/kowloon/shops/shared/notices'
import { rememberWalls, wallsOf } from '../../engine/batch-visibility'
import { fitTextures } from '../../engine/phone-textures'
import { streetFixtures, buildingFixtures } from '../engine/fixture-lights'
import { bareBulb } from '../components/household/rest-corner'
import { clearSalonDoor } from '../engine/salon-door'
import { building, leaveBare, lightRooms, paintWallsAhead, roomsFitted, wallsPainted } from '../world/kowloon/buildings/mei-building'
import { loadRoomProps } from '../components/household/room-props'
import { loadHomeProps } from '../components/household/home-props'
import { loadTaxi } from '../components/vehicles/taxi'
import { loadTradeProps } from '../components/household/trade-props'
import { exploreObjects } from './surroundings'
import { chat } from '../game/dialogue/chat'
import { feedback } from './feedback'
import { working } from './working'
import { announce } from '../game/dialogue/language'
import { staff } from '../world/kowloon/ground/kwong-ming/staff'
import { endDays } from '../world/kowloon/studies/shops/actor'
import { clocks } from '../world/kowloon/ground/kwong-ming/clocks'
import { powerCut } from '../world/kowloon/ground/kwong-ming/power-cut'
import { keung } from '../world/kowloon/ground/kwong-ming/keung'
import { coils } from '../world/kowloon/ground/kwong-ming/coils'
import { stairTubes } from '../world/kowloon/ground/kwong-ming/stair-tubes'
import { lightFromShops } from '../world/kowloon/ground/kwong-ming/probes'
import { loadVermin } from '../components/animals/vermin'
import { vermin } from '../world/kowloon/ground/kwong-ming/vermin'
import { loadClinicCast, loadCrowd, loadPeople } from '../components/characters/people'
import { crew, work } from '../components/characters/laborer'
import { loadGoods } from '../components/retail/goods'
import { loadSaloon } from '../components/vehicles/saloon'
import { loadPainted } from '../materials/painted'
import { loadRubbish } from '../components/props/rubbish'
import { loadArt } from '../world/kowloon/studies/shops/art'
import { loadToddler } from '../world/kowloon/studies/shops/noodle2-child'
import { loadMaker } from '../world/kowloon/studies/shops/noodle2/man'
import { loadRotaryPhone } from '../world/kowloon/studies/shops/noodle2/rotary'
import { loadHelperWoman } from '../world/kowloon/studies/shops/noodle2/helper-woman'
import { loadPork } from '../components/props/pork'
import { loadProduce } from '../components/retail/produce'
import { loadWaterCan } from '../components/household/water-can'
import { loadB1Parts, releaseB1Parts } from '../components/architecture/b1-parts'
import { loadStep } from '../../engine/debug-trail'
import { stepBegin, stepCount, stepDone, stepFiles } from '../../engine/loading-steps'
import { leaveShaders } from '../../engine/old-shaders'
import { dropLattices } from '../materials/lattice-noise'
import { traffic } from '../world/kowloon/ground/tung-tau-tsuen/shops/traffic'
import { locationsCard } from './locations'
import { downloadsCard } from './downloads'
import { hangTowels } from '../world/kowloon/ground/kwong-ming/towels'
import { roadHint } from '../world/kowloon/ground/tung-tau-tsuen/approach/directions'
import { leaks } from '../world/kowloon/ground/kwong-ming/leaks'
import * as T from 'three'
import { sky, stage, northRoad, storey, street } from '../world/kowloon/ground/kwong-ming/street'
import { fabricMotion } from '../../engine/cloth'
import { laneRooms, studyArea } from '../world/kowloon/ground/south/walk/lane-rooms'
import { atHome, ceilingAt, elevation, walkingHeight, isClimbing, openAt, placeAt, useCitySurvey } from '../world/kowloon/navigation'
import { mei } from '../components/characters/mei'
import { travel } from '../components/characters/mei/travel'
import { passingPose } from '../components/characters/mei/passing'
import { nearbyPeople } from '../components/characters/people/passing'
import { passingStep, personClear } from '../../engine/passing'
import { objectTap } from '../../apps/object-tap'
import { cityGuide } from './city-guide'
import { objectInspect } from './object-inspect'
import { objectMetadata } from './object-metadata'
import { controls } from '../../apps/controls'
import { cameraBoom } from '../../engine/boom'
import { startAt, starts } from '../world/kowloon/starts'
import { bindCityVersion, experimentalCity, surveyDestination, surveyStart } from './city-version'
import { loadDecks, onDeck, roofAt } from '../world/kowloon/ground/city/roof-plan'
import { weather } from './weather'
import { canvasMap } from '../materials/surfaces'

import { loadSalonLight, loadSurfaceLight } from '../world/kowloon/studies/hairdresser/indirect'
import { loadSignFont } from '../world/kowloon/north-block/photo-signs'
import { loadStallLight } from '../world/kowloon/ground/south/walk/indirect'
import { loadCushions } from '../world/kowloon/studies/hairdresser/cushions'
import { salon } from '../world/kowloon/shops/barber/plan'
import { setMeiTime } from '../world/kowloon/mei-light'
import { loadHairdresser } from '../world/kowloon/shops/barber'
import { allAreaLight, loadAreaLight } from '../../engine/lighting/area-light'
import { mid, streetPoint } from '../world/kowloon/survey/south'
import { releaseBatches, releaseGeometry } from '../../engine/release-geometry'
import { laneAreas, laneFiles } from '../world/kowloon/ground/kwong-ming/areas'
import {
  buildPhoneCrowd, crowdPresent, phoneCrowdAreas, type PhoneCrowdArea,
} from '../world/kowloon/ground/tung-tau-tsuen/shops/phone-crowd'

export async function explore(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  low: boolean,
  progress: (value: number, label: string) => void = () => {},
  afterDraw: (capture: () => void) => void,
) {
  document.querySelector('main')!.hidden = false
  const params = new URLSearchParams(location.search)
  const survey = !making && !params.has('studyCapture') && experimentalCity(params)
  useCitySurvey(survey)
  if (survey) await loadDecks()
  if (!making) bindCityVersion(survey)
  announce()
  camera.layers.enable(1)
  // The traffic copies and merges its taxis at once, so their model comes first.
  await loadTaxi()
  const drive = traffic(scene, low, undefined, undefined, false, !making)
  hangTowels(scene)
  // A phone takes the street from the files that the release made ahead. ?ready=off builds it there, to compare.
  const desktopReady = tier !== 'low' && params.get('ready') === 'on'
  const useReady = !making && !params.has('studyCapture') && !params.has('areas') &&
    (desktopReady || lightGraphics && (!params.has('ready') || params.get('ready') === 'on'))
  const ready = useReady ? await readyWorld(tier, () => camera.far) : null
  if (ready) loadWingSolids(ready.walkSolids?.wing)
  if (useReady && phoneScenery !== 'low' && !ready) {
    throw Error('This scenery pack is unavailable. Choose Phone scenery in Graphics setup.')
  }
  // Older bookmarks can still request an export missing from this release. Build the same tier in place.
  if (useReady && desktopReady && !ready && tier === 'mid' && params.get('engine') === 'webgpu') {
    throw Error('WebGPU needs prebuilt Mid scenery. Open Graphics setup and choose Ultra or WebGL.')
  }
  // On Ultra, join the static pieces while the street goes up. Keep full
  // precision and every interior. Export and inspection tools need the originals.
  const inspect = import.meta.env.DEV && ((window as any).__noBake || (window as any).__areaExport ||
    (window as any).__inspectRoomGeometry || (window as any).__watch)
  const mergeDesktop = !ready && scene.userData.nativeWebGPU === true && tier === 'high' && loadMode === 'full' &&
    !making && !inspect && !params.has('parts') && !params.has('checkWing') && !params.has('studyCapture') && params.get('merge') !== 'late'
  if (mergeDesktop) {
    forgetParts()
    freeAtOnce(params.get('free') !== 'later')
  }
  const builtBefore = new Set(scene.children)
  // Bound simultaneous decodes on mobile, including recovery and manual tier overrides.
  async function loadGroup(group: string, loaders: (() => Promise<unknown>)[]) {
    const width = lightGraphics ? 1 : low ? 2 : loaders.length
    for (let i = 0; i < loaders.length; i += width) {
      // The loaders are named in the two lists below, in this order.
      loadStep('loading ' + group + ', from number ' + (i + 1) + ' of ' + loaders.length)
      await Promise.all(loaders.slice(i, i + width).map(load => load()))
    }
  }
  // An iPhone cannot hold the fitted rooms of Mei's building: with their part files they are about 580 MB of the
  // page while it loads. Until storeys are built on demand it gets the bare building: walls, floors and stairs.
  // Finished files bring the fitted rooms with them, so there is nothing to paint or load for those.
  if (bareUpstairs && !ready) leaveBare()
  const fitRooms = roomsFitted() && !ready
  if (fitRooms) paintWallsAhead((done, of) => {
    stepCount('walls', done, of)
    if (done === of) stepDone('walls')
  })
  // The part files only dress the fitted rooms and the stairs. The bare building draws its plain stand-ins.
  await loadGroup('street parts', ready ? [loadSurfaceLight] : [loadCushions, ...(fitRooms ? [loadB1Parts] : []), loadRoomProps, loadHomeProps, loadTradeProps, loadSurfaceLight, () => loadAreaLight(laneAreas(), laneFiles()), ...(low ? [] : [loadSalonLight])])
  progress(25, 'Loading shops and residents...')
  stepFiles(T.DefaultLoadingManager, 'goods', textureTiers())
  await loadGroup('shop goods', ready ? [loadPainted, loadVermin, loadSignFont] : [loadWaterCan, ...(lightGraphics ? [] : [loadSaloon]), loadGoods, loadProduce, loadRubbish, loadPork, loadStallLight, ...sites.flatMap(site => site.load), loadPainted, loadVermin, loadArt, loadSignFont])
  progress(38, 'Loading workshop characters...')
  stepFiles(T.DefaultLoadingManager, 'people', textureTiers())
  if (ready) for (const load of [() => loadPeople(true), loadHairdresser]) await load()
  else if (low || lightGraphics) {
    for (const load of [loadHelperWoman, loadMaker, loadHairdresser, loadToddler, loadRotaryPhone]) await load()
    await loadPeople(true)
  } else await Promise.all([loadHelperWoman(), loadMaker(), loadHairdresser(), loadToddler(), loadRotaryPhone(), loadPeople(true)])
  progress(50, 'Loading the crowd...')
  if (!ready) await loadCrowd()
  // The pavement boy and several women also use the clinic cast. Stream
  // their rigs with the first block on Low, including in a prebuilt scene.
  if (fitRooms || (!ready && !low)) await loadClinicCast()
  progress(65, 'Building the street...')
  stepFiles(T.DefaultLoadingManager)
  stepBegin('street')
  if (lightGraphics) await new Promise(resolve => setTimeout(resolve, 0))
  // On a phone the large pictures are made smaller as each part stands. All at once, at the end, the page held the
  // large and the small copies together and was closed (iPhone 14 Pro Max, 2026-12-25). The rest gives them back.
  const fits = lightGraphics && !new URLSearchParams(location.search).has('studyCapture')
  const fitPictures = async () => {
    if (!fits) return
    fitTextures(scene, 512, true, paintLimit)
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  // A phone builds only the areas around the start that it can hold. ?areas=all builds them all, to compare.
  // After a closed page she stands where she was.
  const trip = !making && params.get('walk') === 'keungReturn'
    ? (await import('../world/kowloon/ground/kwong-ming/keung/visit')).visit() : null
  const requestedStart = params.get('start')
  const address = !survey && surveyDestination(requestedStart) ? null : requestedStart
  const remembered = lastPlace()
  const start = trip?.start ?? (remembered && openAt(remembered.x, remembered.z, .21, remembered.y) ? remembered : null)
    ?? startAt(address ?? (survey ? surveyStart : null))
  // Where the feet of someone who starts there are.
  const feet = (at: typeof start) =>
    ({ x: at.x, z: at.z, y: elevation(at.x, at.z, 'y' in at && typeof at.y === 'number' ? at.y : undefined) })
  function covered(at: ReturnType<typeof feet>) { return { ...at, ceiling: ceilingAt(at.x, at.z, at.y) } }
  const byArea = !!ready || lightGraphics && !making && !params.has('studyCapture') && params.get('areas') !== 'all'
  // ?room=300 tries that many megabytes. Only the finished pieces are small enough to go past the known room.
  // A strong phone gets the rest of its room during play (learnRoom).
  const desktopRoom = phoneScenery !== 'low' ? 896 : tier === 'high' ? 2048 : 1536
  const requestedRoom = Number(params.get('memory-target'))
  const renderer = scene.userData.nativeWebGPU ? 'webgpu' : 'webgl'
  const targetRoom = phoneScenery !== 'low' ? desktopRoom : streamingTarget(requestedRoom, renderer, tier)
  const entry = desktopReady && ready ? params.get('arrival') : null
  const waitAtEntry = entry === 'wait' || entry === 'preload'
  const desktopStart = entry === 'preload' ? targetRoom || desktopRoom : Math.min(desktopRoom / 2, targetRoom || Infinity)
  const startupRoom = ready && desktopReady ? desktopStart :
    (ready ? readyRoom : phoneRoom) * Math.min(1, roomShare())
  const room = byArea ? Number(params.get('room')) || startupRoom : Infinity
  const startView = { ...covered(feet(start)), faceX: -Math.sin(start.yaw), faceZ: -Math.cos(start.yaw) }
  let structureAt: Spot = startView, jumpTarget: Spot | undefined
  const startPitch = 'pitch' in start && typeof start.pitch === 'number' ? start.pitch : undefined
  const faceY = -Math.sin(startPitch ?? 0)
  if (entry === 'preload' && ready) {
    if (Math.abs(faceY) < .55) {
      const steps: Spot[] = [startView]
      const views = firstSteps(startView, openAt, walkingHeight, (x, z, y) => steps.push(covered({ x, z, y })))
      ready.firstViews(views, steps)
      scene.userData.preloadRoute = views
    } else scene.userData.preloadRoute = [startView]
  }
  // A starting view aimed at the roofs gets some upper floors before play. Keep most of the budget for the street.
  const upwardView = { ...startView, faceY }
  const upper = ready && desktopReady && faceY > .55 ? planAreas(ready.areas.filter(area => 'box' in area &&
    area.box[1] > startView.y + 7 && (area.priority?.(upwardView) ?? Infinity) < 9), upwardView, room / 4, true) : null
  const firstUpper = new Set<WorldArea | ReadyArea>(upper?.now), streetRoom = upper ? room * .75 + upper.left : room
  // Phone packs hold scenery. Add the live pavement cast to the same
  // streaming plan, including when the pack predates the cast.
  const pavement = tier === 'low' && byArea ? phoneCrowdAreas() : []
  const areas = [...(ready?.areas ?? worldAreas), ...pavement]
  const plan = planAreas<WorldArea | ReadyArea | PhoneCrowdArea>(firstUpper.size ? areas.filter(area => !firstUpper.has(area)) : areas,
    startView, streetRoom, !!ready && desktopReady)
  if (upper) plan.now.unshift(...upper.now)
  const fit = fits && !params.has('fitlate') ? (part: T.Object3D) => fitTextures(part, 512, true, paintLimit) : undefined
  const first = ready ? plan.now.length + ' finished pieces' : plan.now.map(area => area.name).join(', ') || 'the lane alone'
  if (byArea) loadStep(`areas at the start: ${first}; room for ${Math.round(plan.left)} MB more`)
  let conflicts = 0
  if (ready) {
    scene.userData.readyMade = true
    sky(scene)
    // Running water stands in the scene itself, as the game reads where it is.
    for (const root of await ready.first()) for (const one of [...root.children]) scene.attach(one)
    rememberWalls(scene, new T.Group(), ready.walls)
    readNotices(scene, ready.notes as WrittenNotice[])
    if (ready.boxes) scene.add(ready.boxes)
    if (ready.simple) scene.add(ready.simple)
  } else {
    conflicts = await street(scene, low, progress, fit, !byArea, mergeDesktop)
    clearSalonDoor(scene, building.shop)
  }
  // The survey is shared by live and prebuilt play. Keep it out of exported
  // pieces so a tile is never loaded twice or evicted under Mei's feet.
  if (survey) {
    const { city } = await import('../world/kowloon/ground/city')
    scene.add(city())
  }
  const fitLamps = making ? undefined : streetFixtures(scene, building.shop, bareBulb,
    // Use the lane's baked light strength for the same pendants on unbaked things.
    laneAreas().flatMap(area => area.open?.more.map(one => ({ ...one, power: one.power * (area.strength ?? 1) })) ?? []),
    look.fixtureGlow)
  loadStep('street: smaller pictures')
  await fitPictures()
  if (import.meta.env.DEV) canvas.dataset.seams = String(conflicts)

  // On a phone every area is built by itself and goes in here, so that it can be let go again. The page brings in what
  // is built during play once its shaders are ready.
  const areaGroup = new T.Group(), roots = new Map<string, T.Group>(), sizes: Record<string, number> = {}
  areaGroup.name = 'later-areas'
  scene.add(areaGroup)
  let southShops: T.Group | undefined
  const buildArea = async (area: WorldArea | ReadyArea | PhoneCrowdArea) => {
    // The finished pieces are small and many.
    if (!('file' in area)) loadStep('building ' + area.name)
    let root: T.Group
    if ('residents' in area) {
      root = await buildPhoneCrowd(area)
      fit?.(root)
      releaseGeometry(root, true, true)
    } else if ('file' in area || 'alive' in area) {
      lightRooms(root = await ready!.build(area))
      if ('alive' in area) fit?.(root)
    }
    else if (area.building && area.storey) root = await storey(area.building, area.storey, low, fit)
    else if (area.id === 'north-road') root = await northRoad(low, fit)
    else if (area.id === 'south-shops') root = await studyArea(low, fit)
    else {
      southShops = root = await laneRooms(new T.Group(), low, false)
      releaseBatches(root)
      fit?.(root)
    }
    areaGroup.add(root)
    if ('file' in area) {
      if (area.box[0] < building.shop.x + building.shop.width && area.box[3] >= building.shop.x + building.shop.width - .03)
        clearSalonDoor(root, building.shop)
      fitLamps?.(root)
      neverMoves(root)
      fixtureAreaChanged(scene, area.box, root)
      if (area.essential?.(jumpTarget ?? structureAt)) root.userData.keepDrawn = true
    }
    roots.set(area.id, root)
    if ('residents' in area) crowdPresent(area, true)
    sizes[area.id] = weigh(root)
    loadStep('built ' + area.name + ', ' + Math.round(sizes[area.id]) + ' MB', !('file' in area))
  }
  const failed = (area: { name: string }, error: unknown) => console.error(area.name + ' could not be built', error)
  const settle = ready && desktopReady ? settleAreaPlan(plan, startView, entry === 'preload') : undefined
  if (byArea) for (const [i, area] of plan.now.entries()) {
    progress(76, 'Building ' + area.name + '...')
    if (ready) stepCount('street', i, plan.now.length, 'finished pieces')
    ready?.comeSoon(plan.now.slice(i, i + 6) as ReadyArea[])
    await new Promise(resolve => setTimeout(resolve, 0))
    // Without one of the finished pieces she can still walk there.
    await buildArea(area).catch(error => {
      if (!('spare' in area)) throw error
      failed(area, error)
    })
    settle?.(area, roots.has(area.id))
  } else {
    await stage('South Street shops')
    southShops = await laneRooms(scene, low)
    if (lightGraphics) releaseBatches(southShops)
    await fitPictures()
    if (lightGraphics) for (const area of worldAreas) if (area.building) await buildArea(area)
  }
  ready?.startStreaming()
  const ahead = areasAhead({ ...plan, room, build: buildArea, failed,
    arrivalRest: ready && desktopReady ? 400 : undefined,
    pollInterval: ready && desktopReady ? 80 : undefined,
    turnAhead: !!ready && desktopReady && !!scene.userData.nativeWebGPU,
    soon: ready ? areas => ready.comeSoon(areas as ReadyArea[]) : undefined, drop(area) {
    const root = roots.get(area.id)
    roots.delete(area.id)
    if (root === southShops) southShops = undefined
    if (!root) return
    if ('residents' in area) crowdPresent(area, false)
    endDays(root)
    if ('file' in area) fixtureAreaChanged(scene, area.box)
    // The finished pieces count who shows each picture (forget).
    letGo(root, !!ready && 'file' in area)
    if (ready) {
      ready.forget(root, !!scene.userData.nativeWebGPU)
      if ('file' in area) emptyShapes(root)
      leaveShaders(root, ready.isWorn)
    }
    loadStep('let go of ' + area.name, !('file' in area))
  } })
  if (ready?.boxes) distanceSetting('box-distance', 'box-distance', value => ready.setBoxDistance(boxDistance(value)))
  if (ready && desktopReady) {
    distanceSetting('detail-radius', 'radius', value => ahead.setDetailRadius(detailRadius(value)))
  }
  const learn = ready && !desktopReady && !params.has('room') ? learnRoom(ready.areas.reduce((sum, area) => sum + area.mb, 0) / readyRoom, share => {
    ahead.resize(readyRoom * share)
    loadStep('how frames keep up: room for ' + Math.round(readyRoom * share) + ' MB')
  }) : undefined
  await stage()
  releaseB1Parts()
  dropLattices()
  await wallsPainted()
  const shade = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 3, 64, 64, 64)
    g.addColorStop(0, '#080402ed')
    g.addColorStop(1, '#08040200')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  if (making) {
    await allAreaLight()
    // Phones start at night.
    setMeiTime(true)
    // Nothing that moves is added, and the far road is finished now. tools/make-ready.mjs waits for this.
    const road = scene.getObjectByName('fable-zone')
    while (road?.userData.buildNext?.()) await new Promise(resolve => setTimeout(resolve))
    const roots = scene.children.filter(child => !builtBefore.has(child)), { make } = await import('../../engine/ready-made/make')
    const spots = tier === 'low' ? reachable(Object.keys(starts).map(key => feet(startAt(key))), { open: openAt, height: walkingHeight }) : []
    const kept = keptWhole.flatMap(name => scene.getObjectByName(name) ?? [])
    Object.assign(window, { kowloonMake: (writeFile?: (name: string, file: Blob, digest: string) => Promise<void>) =>
      make(roots, wallsOf(scene), writeNotices(scene), spots, kept, text => console.info('making: ' + text), tier, writeFile, { wing: wingSolids }) })
    return () => {}
  }
  loadStep('weather, people and the first view')
  const air: [number, number, number] = [0, 0, 0]
  const updateWeather = weather(scene, low, !!ready && desktopReady, ray => objects.surface(ray))
  const updateLeaks = leaks(scene)
  const sweep = params.has('stats') && params.has('sweep') ? viewSweep() : null
  if (sweep) document.addEventListener('visibilitychange', () => sweep(performance.now(), true))
  // ?walk=meiStair,acupuncture walks her through those places by itself, to test a phone with nobody holding it.
  const walk = trip ? null : params.get('walk')?.split(',').map(key => {
    const at = startAt(key), y = elevation(at.x, at.z, 'y' in at && typeof at.y === 'number' ? at.y : undefined)
    return { x: at.x, y: y + .006, z: at.z }
  })
  const walker = walk ? autoWalk(walk, { open: openAt, height: walkingHeight }, loadStep) : null
  const matchSigns = params.get('start') === 'signs178'
  const firstPerson = walkingView(matchSigns)
  const walkLens = camera.fov
  const input = controls(canvas, start.yaw, startPitch, firstPerson)
  const map = !making && !params.has('studyCapture') && !params.has('sweep') && params.get('map')!=='off'
    ? (await import('./walking-map')).walkingMap() : null
  const route = document.querySelector<HTMLElement>('#directions')!
  const label = document.querySelector('header h1')!
  if (import.meta.env.DEV) (window as unknown as {__scene:T.Scene}).__scene = scene
  const girl = mei({ schoolbag: false }),
    pos = girl.model.position
  const roof = survey ? (await import('./roof-crossing')).roofCrossing(girl) : undefined
  const move = travel(girl.model)
  const peopleCloseBy = nearbyPeople(scene, girl.model)
  const pass = passingStep<ReturnType<typeof peopleCloseBy>[number]>()
  const posePass = passingPose(girl.person, side => girl.hands.now[side])
  const clearFixed = (x: number, z: number) => {
    const deck = roof && roofAt(pos.x,pos.z,pos.y)
    if (deck) return onDeck(pos,x,z,deck.lot)
    return openAt(x, z, .21, pos.y) && drive.clear(x, z)
  }
  pos.set(start.x, elevation(start.x, start.z, 'y' in start && typeof start.y === 'number' ? start.y : undefined) + 0.006, start.z)
  girl.model.rotation.y = start.yaw
  scene.add(girl.model)
  // Loading modes choose the scene from where she stands.
  scene.userData.walker = girl.model
  working()
  const objects = exploreObjects(scene,camera,girl.model)
  const talks = chat(scene, girl.model, objects.intersections, objects.stop)
  // A report carries the place name and the spot, so the owner can walk to it, and the thing the person clicked.
  const reportObject = feedback(() => ({ place: label.textContent || 'Kwong Ming Street', x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2),
    facing: Math.round(girl.model.rotation.y * 180 / Math.PI) }),
    { canvas, camera, scene, walker: girl.model, title: objects.title, afterDraw, nearbyDialogue: talks.nearbyDialogue })
  lightFromShops(girl.model)
  const { update: attend } = staff(scene,shade)
  clocks(scene)
  scene.add(objectWear())
  const blackout = powerCut(scene)
  const keeper = keung(scene, shade, () => girl, blackout.dead)
  if (import.meta.env.DEV && trip) scene.userData.shopVisit = () => ({ state: trip.state, ...keeper.conversation() })
  const smoulder = coils(scene)
  const firstLamp = scene.children.length
  const stutter = stairTubes(scene)
  const alignLamps = buildingFixtures(scene.children.slice(firstLamp), building.contains)
  // The guide listens for Escape last, after whatever else that key may close.
  objectInspect(canvas, camera, scene, objects.title, at => placeAt(at.x, at.z, at.y))
  const panel = cityGuide(scene, camera, input.view, map?.show)
  const inspector = objectMetadata(canvas, camera, scene, objects.surface, objects.title, reportObject, panel, objects.replay)
  objectTap(canvas, camera, ray => {
    if (inspector.active) return inspector.pick(ray)
    if (objects.busy) return
    return objects.pick(ray)
  })
  const scurry = vermin(scene, low)

  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.97, 0.64),
    new T.MeshBasicMaterial({
      map: shade,
      color: 0x000000,
      fog: false,
      opacity: .78,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.renderOrder=2
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.007
  girl.model.add(shadow)
  const behind = new T.Vector3()
  const fabric = fabricMotion(scene, girl.model, camera, low)
  let onRoof = false
  const boom = cameraBoom((x,z) => onRoof && roof ? roof.clear(x,z,pos.y) : openAt(x,z,.17,pos.y))
  let ground = pos.y, floorBehind = pos.y
  const remember = keepPlace(canvas)
  let arriving = ''
  if (params.has('stats')) Object.assign(window, { kowloonAreas: {
    all: [...worldAreas, ...pavement], room: phoneRoom, limit: areaLimit, builtWhole, sizes,
    later: plan.later.map(area => area.id), build: ahead.build, standing: ahead.standing,
    starts: Object.keys(starts).map(key => ({ key, ...feet(startAt(key)) })),
  } })
  // A place picked on the Locations card: Mei stands there at once, facing the way its link would.
  if (ready) downloadsCard(ready.files)
  const card = locationsCard(async key => {
    trip?.cancel()
    roof?.cancel()
    const to = startAt(key)
    const arrival = covered(feet(to)), absent = ahead.missing(arrival, true)
    if (absent) {
      arriving = 'Building ' + absent.name + '...'
      // The place she stands in may have to go first, so the view goes dark until the next one stands.
      canvas.style.transition = 'opacity .3s'
      canvas.style.opacity = '0'
      await new Promise(resolve => setTimeout(resolve, 320))
      jumpTarget = arrival
      try { await ahead.bring(arrival) } finally { jumpTarget = undefined }
      // Its shaders are made ready after that. The view comes back when it has begun to show.
      setTimeout(() => { arriving = canvas.style.opacity = '' }, 700)
    }
    objects.stop()
    talks.stop()
    keeper.leave()
    pos.set(to.x, feet(to).y + .006, to.z)
    girl.model.rotation.y = to.yaw
    input.face(to.yaw, 'pitch' in to && typeof to.pitch === 'number' ? to.pitch : undefined)
    ground = floorBehind = pos.y
  }, survey)
  const looks = new T.Vector3()
  let extendStreet = !!ready && desktopReady && !params.has('room')
  const profile = tier + '-' + renderer
  let memoryLimit = room
  const resizeStreet = (budget: number) => { ahead.resize(budget); showGpuMemory(budget, memoryLimit) }
  const fastStreet = extendStreet && !targetRoom ? growDesktopRoom(profile, desktopRoom, 2 * desktopRoom, resizeStreet) : null
  if (desktopReady && ready) {
    memoryLimit = extendStreet ? targetRoom || fastStreet?.ceiling || desktopRoom : room
    showGpuMemory(room, memoryLimit)
  } else showGpuMemory()
  let protectedPieces = ready?.structure(startView)
  function protectStructure(at: Spot) {
    if (!ready) return
    const next = ready.structure(at)
    if (next === protectedPieces) return
    for (const index of protectedPieces ?? []) {
      if (next?.has(index)) continue
      const root = roots.get(ready.areas[index].id)
      if (root) delete root.userData.keepDrawn
    }
    for (const index of next ?? []) {
      const root = roots.get(ready.areas[index].id)
      if (root) root.userData.keepDrawn = true
    }
    protectedPieces = next
  }
  const clip = new T.Matrix4(), view = new T.Frustum()
  const sees = (bounds: T.Box3) => view.intersectsBox(bounds)
  return (time: number, dt: number) => {
    if (objects.photoOpen) return
    camera.getWorldDirection(looks)
    const flat = Math.hypot(looks.x, looks.z) || 1
    if (desktopReady) view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem)
    const at = { x: pos.x, y: pos.y, z: pos.z, eyeY: camera.position.y, faceX: looks.x / flat, faceY: looks.y, faceZ: looks.z / flat,
      ceiling: desktopReady ? ceilingAt(pos.x, pos.z, pos.y) : undefined, sees: desktopReady ? sees : undefined }
    structureAt = at
    protectStructure(jumpTarget ?? at)
    if (extendStreet && time > 0) {
      resizeStreet(targetRoom || fastStreet?.initial || desktopRoom)
      extendStreet = false
    }
    const now = performance.now()
    // The loading screen calls us once to place the camera. Do not undo the
    // preload plan before the first frame has even reached the card.
    if (time > 0 || entry !== 'preload') ahead.update(at, now, scene.userData.arrivalRest, scene.userData.streamRecovery)
    if (time > 0) fastStreet?.update(now, ahead.full())
    learn?.(performance.now(), ahead.full(), !!scene.userData.sharpView)
    ready?.fillGaps(at, performance.now(), id => {
      const root = roots.get(id)
      return !!root?.visible && !scene.userData.waits?.(root)
    })
    updateFloors(pos.y)
    attend(time,dt,pos)
    for (const tick of southShops?.userData.tickers ?? []) tick(time, dt, pos)
    work(time, dt, pos)
    scurry(time,dt,pos)
    blackout(time)
    keeper.update(dt)
    smoulder(time)
    stutter(time, pos)
    drive.update(dt,pos)
    const { direction, yaw: heading, pitch, running } = input(dt)
    if (direction.lengthSq() > .0001) trip?.cancel()
    // Waiting for every distant mesh can stall an entire journey. Check the next area below.
    const guide = time > 0 && !objects.busy && !card.open && !arriving
      ? trip?.guide(girl.person, dt, keeper.conversation()) : undefined
    if (guide) {
      direction.set(guide.x, 0, guide.z)
      const delta = guide.yaw - heading
      input.face(heading + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 3.6)))
    }
    const led = time > 0 && !scene.userData.waitingMeshes ? walker?.(pos, dt) : undefined
    if (led) {
      direction.set(led.x, 0, led.z)
      const turn = direction.lengthSq() ? Math.atan2(-led.x, -led.z) - heading : dt * .4
      input.face(heading + Math.atan2(Math.sin(turn), Math.cos(turn)) * (direction.lengthSq() ? 1 - Math.exp(-dt * 4) : 1))
    }
    if (matchSigns) {
      const near = Math.hypot(pos.x-start.x, pos.z-start.z)
      const target = firstPerson() ? T.MathUtils.lerp(32, walkLens, T.MathUtils.smoothstep(near,.03,1.1)) : walkLens
      if (camera.fov !== target) { camera.fov = target; camera.updateProjectionMatrix() }
    }
    const sample = time > 0 ? sweep?.(performance.now(), document.hidden, !!scene.userData.waitingMeshes) : undefined
    if (sample) Object.assign(window, { kowloonSweep: sample.results })
    const yaw = heading + (sample?.offset ?? 0)
    // She waits at the edge of an area that does not stand yet.
    let absent = ahead.missing({ x: pos.x + direction.x, z: pos.z + direction.z, y: pos.y })
    const paused = objects.busy || card.open || !!map?.open || !!panel.page || !!arriving || !!absent
    const crossing = roof?.advance(dt,paused)
    if (paused || crossing) direction.set(0,0,0)
    const walking = direction.lengthSq() > .01
    const climbing = !(roof && roofAt(pos.x,pos.z,pos.y)) && isClimbing(pos.x, pos.z)
    const step = move(direction, dt, running && !guide, climbing)
    const last = pos.clone()
    const nearby = walking && !climbing ? peopleCloseBy() : []
    const passing = pass(pos, step, dt, nearby, clearFixed)
    const nextX = pos.x + step.x
    if (step.x && clearFixed(nextX, pos.z) && personClear(pos, nextX, pos.z, nearby)) pos.x = nextX
    const nextZ = pos.z + step.z
    if (step.z && clearFixed(pos.x, nextZ) && personClear(pos, pos.x, nextZ, nearby)) pos.z = nextZ
    if (waitAtEntry) ahead.clearEntry()
    if (crossing) {
      pos.copy(crossing.point)
      girl.model.rotation.y = crossing.yaw
      // On the lower landing the old bearing would put the camera inside the wall.
      if (crossing.descending && crossing.view===1 && !firstPerson()) input.face(crossing.front+.34,.24)
    }
    const nextY = crossing?.point.y ?? walkingHeight(pos.x, pos.z, pos.y)
    if (!crossing && waitAtEntry && ready && !pos.equals(last) && placeAt(pos.x, pos.z, nextY) !== placeAt(last.x, last.z, last.y)) {
      const destination = covered({ x: pos.x, z: pos.z, y: nextY })
      for (const index of ready.structure(destination, true) ?? []) {
        const piece = ready.areas[index]
        if (roots.has(piece.id) || !ahead.waitForEntry(piece, destination, at)) continue
        absent = piece
        pos.copy(last)
        break
      }
    }
    const speed = dt ? pos.distanceTo(last) / dt : 0
    pos.y = absent && !crossing ? last.y : nextY
    if (time > 0 && !crossing && (!trip || trip.state === 'cancelled')) {
      remember(performance.now(), { x: pos.x, y: pos.y, z: pos.z, yaw: heading, pitch })
    }
    const rain = updateWeather(time, pos, air)
    girl.animate(time, dt, speed * (1-(crossing?.weight ?? 0)), air)
    posePass(speed > .03 && !guide && !led ? passing : undefined, dt)
    shadow.visible = !crossing || crossing.weight<.1
    if (crossing) roof?.pose(crossing,dt)
    trip?.act(girl.person)
    // After everyone has moved, so that a turned head and moving lips stay.
    talks.update(dt)
    fabric(time)
    const place = crossing && !crossing.done ? (crossing.up ? 'Rooftop ladder' : 'Roof crossing') : placeAt(pos.x, pos.z, pos.y)
    map?.update(pos.x, pos.z, pos.y, yaw, place, now)
    if (label.textContent !== place) label.textContent = place
    const aloft = crossing || (roof && roofAt(pos.x,pos.z,pos.y))
    const hint = arriving || (absent ? 'Building ' + absent.name + '...' : aloft ? '' : roadHint(pos.x, pos.z, yaw))
    if (route.textContent !== hint) {
      route.textContent = hint
      route.hidden = !hint
    }
    updateLeaks(dt, rain)
    alignLamps()
    // Smooth the height change on stairs in both views.
    ground = T.MathUtils.damp(ground, pos.y, 12, dt)
    if (firstPerson()) {
      floorBehind = ground
      eyeView(camera, girl.model, ground, yaw, pitch, aloft ? Infinity : ceilingAt(pos.x, pos.z, pos.y))
      inspector.update()
      objects.update(dt,place,false,walking)
      return
    }
    // Shorten the camera boom at walls and door frames.
    behind.set(Math.sin(yaw), 0, Math.cos(yaw))
    const lookingUp = T.MathUtils.smoothstep(-pitch, .09, .68)
    const edge = 0
    // Looking overhead should not push the camera out through a doorway.
    const reach = T.MathUtils.lerp(2.65, .68, lookingUp) * (1-T.MathUtils.smoothstep(-pitch,.68,1.05))
    onRoof = !!aloft
    const distance = boom(pos.x, pos.z, yaw, reach, dt)
    camera.position.copy(pos).addScaledVector(behind, distance)
    const close = 1 - T.MathUtils.smoothstep(distance, 0.08, 1.75)
    floorBehind = T.MathUtils.damp(floorBehind, aloft ? pos.y : elevation(camera.position.x, camera.position.z, pos.y), 9, dt)
    const slope = (floorBehind - ground) * 0.74
    camera.position.y = Math.min(
      aloft ? Infinity : ceilingAt(camera.position.x, camera.position.z, pos.y) - 0.12,
      floorBehind + 2.33,
      ground + T.MathUtils.lerp(1.33 + distance * pitch + close * .82, 1.49, lookingUp) + slope,
    )
    girl.model.visible = distance > .34 || camera.position.y > ground + 1.72
    camera.rotation.order = 'YXZ'
    const down = Math.atan2(camera.position.y - ground - 1.06, distance + 0.29)
    const tilt = pitch + 0.045 + Math.atan2(slope, distance + 0.12)
    camera.rotation.set(-T.MathUtils.lerp(tilt, down, close * (1 - lookingUp)*(1-edge)), yaw, 0)
    trip?.frame(camera, pos, keeper.conversation())
    if (crossing) roof?.frame(camera,crossing)
    inspector.update()
    objects.update(dt,place,false,walking)
  }
}
