import { exploreObjects } from './surroundings'
import { staff } from '../world/kowloon/kwong-ming/workshop/staff'
import { clocks } from '../world/kowloon/kwong-ming/workshop/clocks'
import { powerCut } from '../world/kowloon/kwong-ming/workshop/power-cut'
import { coils } from '../world/kowloon/kwong-ming/workshop/coils'
import { stairTubes } from '../world/kowloon/kwong-ming/workshop/stair-tubes'
import { lightFromShops } from '../world/kowloon/kwong-ming/workshop/probes'
import { loadVermin } from '../components/animals/vermin'
import { vermin } from '../world/kowloon/kwong-ming/workshop/vermin'
import { loadCrowd, loadPeople } from '../components/characters/people'
import { neighbours } from '../game/stories/neighbours'
import { crew, work } from '../components/characters/laborer'
import { readingMum } from '../world/kowloon/kwong-ming/workshop/upper/mum'
import { dialogue } from '../game/dialogue'
import { storySession } from '../game/stories'
import { loadGoods } from '../components/retail/goods'
import { loadPainted } from '../materials/painted'
import { loadRubbish } from '../components/props/rubbish'
import { loadPork } from '../components/props/pork'
import { loadProduce } from '../components/retail/produce'
import { loadWaterCan } from '../components/household/water-can'
import { traffic } from '../world/kowloon/tung-tau-tsuen/shops/traffic'
import { lips } from '../world/kowloon/kwong-ming/workshop/upper/lips'
import { ladder } from '../world/kowloon/kwong-ming/workshop/upper/loft-plan'
import { roofPlay } from '../world/kowloon/kwong-ming/workshop/upper/roof-play'
import { roof } from '../world/kowloon/kwong-ming/workshop/upper/ascent'
import { frontage } from '../world/kowloon/south/frontage'
import { hangTowels } from '../world/kowloon/kwong-ming/workshop/towels'
import { roadHint } from '../world/kowloon/tung-tau-tsuen/approach/directions'
import { leaks } from '../world/kowloon/kwong-ming/workshop/leaks'
import * as T from 'three'
import { street } from '../world/kowloon/kwong-ming/workshop/street'
import { laneRooms } from '../world/kowloon/south/walk/lane-rooms'
import { atHome, ceilingAt, elevation, isClimbing, openAt, placeAt } from '../world/kowloon/navigation'
import { locationPhotos } from './location-photos'
import { mei } from '../components/characters/mei'
import { objectTap } from './object-tap'
import { controls } from './controls'
import { cameraBoom } from '../engine/boom'
import { startAt } from '../world/kowloon/starts'
import { weather } from './weather'
import { canvasMap } from '../materials/surfaces'

import { loadSalonLight, loadSurfaceLight } from '../world/kowloon/studies/hairdresser/indirect'
import { loadStallLight } from '../world/kowloon/south/walk/indirect'
import { loadCushions } from '../world/kowloon/studies/hairdresser/cushions'
import { salon } from '../world/kowloon/kwong-ming/workshop/salon'

export async function explore(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  low: boolean,
) {
  document.querySelector('main')!.hidden = false
  camera.layers.enable(1)
  const animateSign = new URLSearchParams(location.search).get('neon')==='off' ? null : lips(scene)
  const drive = traffic(scene, low)
  const swayTowels = hangTowels(scene)
  if (salon.enabled) await Promise.all([loadCushions(), loadSurfaceLight(), ...(low ? [] : [loadSalonLight()])])
  await Promise.all([loadWaterCan(), loadGoods(), loadProduce(), loadRubbish(), loadPork(), loadStallLight(), loadPainted(), loadPeople(true), loadVermin()])
  await loadCrowd()
  const conflicts = street(scene, low)
  if (import.meta.env.DEV) canvas.dataset.seams = String(conflicts)

  const southShops = await laneRooms(scene, low)
  const shutters = scene.getObjectByName('laundry-window')!
  let open = true, inLaundry = false
  const updateWeather = weather(scene, low)
  const updateLeaks = leaks(scene)
  const story = new URLSearchParams(location.search).get('story') !== 'off'
  document.querySelector<HTMLElement>('#objective')!.hidden = !story
  const start = startAt(new URLSearchParams(location.search).get('start'))
  const input = controls(canvas, start.yaw, 'pitch' in start && typeof start.pitch === 'number' ? start.pitch : undefined)
  const route = document.querySelector<HTMLElement>('#directions')!
  const photos = locationPhotos()
  const label = document.querySelector('h1')!
  const girl = mei({ schoolbag: false }),
    pos = girl.model.position
  pos.set(start.x, elevation(start.x, start.z, 'y' in start && typeof start.y === 'number' ? start.y : undefined) + 0.006, start.z)
  girl.model.rotation.y = start.yaw
  scene.add(girl.model)
  const objects = exploreObjects(scene,camera,girl.model)
  lightFromShops(girl.model)
  const shade = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 3, 64, 64, 64)
    g.addColorStop(0, '#080402ed')
    g.addColorStop(1, '#08040200')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const { update: attend, keeper, barber, client } = staff(scene,shade)
  const mum = readingMum(scene)
  clocks(scene)
  const blackout = powerCut(scene)
  const smoulder = coils(scene)
  const stutter = stairTubes(scene)
  const { goal, scenes, broadcast } = storySession(story, scene, camera, girl.person, keeper.model, objects, start === startAt(null))
  const speakers = {
    ...Object.fromEntries(crew.map(worker => [worker.name,worker])),
    mum,
    mei: { person: girl.person, model: girl.model },
    keeper: { person: keeper.person, model: keeper.model, attend: keeper.attend, frameHeight: .34 },
    ...(barber && { barber: { person: barber.person, model: barber.model, attend: barber.attend } }),
    ...(client && { customer: client }),
  }
  const conversations = [...scenes, ...neighbours].filter(s => Object.hasOwn(speakers, s.with))
  const talk = dialogue(camera, 'mei', speakers, conversations,
    () => !!goal?.busy || !!goal?.occupied || !!broadcast?.active || objects.busy)
  objectTap(canvas, camera, ray => {
    if (inLaundry && ray.intersectObjects(shutters.children.filter(child => child.visible)).length)
      return () => { objects.laundry(); open = !open }
    if (broadcast?.active || objects.busy) return
    if (objects.reading) return objects.pick(ray)
    if (goal && mum.model.visible && atHome(pos.x, pos.z, pos.y) && ray.intersectObject(mum.model).length)
      return talk.pick(ray) ?? goal.remember
    return goal?.pick(ray) ?? talk.pick(ray) ?? objects.pick(ray)
  })
  const scurry = vermin(scene, low)

  const play = roofPlay(scene, roof.y, shade, pos)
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
  const orbit = frontage(scene, camera, canvas)
  const behind = new T.Vector3(), facing = new T.Vector3()
  const boom = cameraBoom((x, z) => openAt(x, z, .17, pos.y))
  let ground = pos.y, floorBehind = pos.y
  return (time: number, dt: number) => {
    if (photos.open) return
    play(time, pos.y > roof.y - 2 || canvas.hasAttribute('data-orbit'))
    attend(time,dt,pos)
    for (const tick of southShops.userData.tickers ?? []) tick(time, dt, pos)
    work(time, dt, pos)
    mum.update(time, dt, pos, atHome(pos.x, pos.z, pos.y))
    scurry(time,dt,pos)
    blackout(time)
    smoulder(time)
    stutter(time, pos)
    drive.update(dt,pos)
    animateSign?.(time)
    swayTowels(time,dt)
    if (orbit(dt)) {
      talk.stop()
      updateLeaks(dt, updateWeather(time, camera.position))
      const fog = scene.fog as T.FogExp2
      fog.density *= .34
      return
    }
    const { direction, yaw, pitch, running } = input(dt)
    if (goal?.busy || objects.busy) direction.set(0,0,0)
    const walking = direction.lengthSq() > .01
    const other = talk.facing(facing)
    if (other && !walking) {
      const delta = Math.atan2(pos.x - other.x, pos.z - other.z) - girl.model.rotation.y
      girl.model.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 7))
    }
    const climbing = isClimbing(pos.x, pos.z)
    const pace = pos.y < roof.y-3 && ladder(pos.x,pos.z) ? .32 : climbing ? 1.04 : 1.82
    const step = direction.multiplyScalar(dt * pace * (running ? 1.85 : 1))
    const last = pos.clone()
    if (openAt(pos.x + step.x, pos.z, .21, pos.y) && drive.clear(pos.x+step.x,pos.z)) pos.x += step.x
    if (openAt(pos.x, pos.z + step.z, .21, pos.y) && drive.clear(pos.x,pos.z+step.z)) pos.z += step.z
    const speed = dt ? pos.distanceTo(last) / dt : 0
    pos.y = elevation(pos.x, pos.z, pos.y) + 0.006
    if (speed > 0.01) {
      const delta = Math.atan2(-step.x, -step.z) - girl.model.rotation.y
      girl.model.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16))
    }
    girl.animate(time, dt, speed)
    const place = placeAt(pos.x, pos.z, pos.y)
    photos.update(place)
    talk.update(dt, walking, place)
    inLaundry = place === 'Laundry'
    shutters.userData.slide(open, dt)
    if (label.textContent !== place) label.textContent = place
    const hint = roadHint(pos.x, pos.z, yaw)
    if (route.textContent !== hint) {
      route.textContent = hint
      route.hidden = !hint
    }
    updateLeaks(dt, updateWeather(time, pos))
    // Shorten the camera boom at walls and door frames.
    behind.set(Math.sin(yaw), 0, Math.cos(yaw))
    const lookingUp = T.MathUtils.smoothstep(-pitch, .09, .68)
    const edge = pos.y>roof.y-.1 ? T.MathUtils.smoothstep(roof.north+1.6-pos.z,0,1.1) *
      T.MathUtils.smoothstep(Math.cos(yaw),.52,.96) : 0
    const reach = T.MathUtils.lerp(2.65, .68, lookingUp)*(1-.77*edge)
    const distance = boom(pos.x, pos.z, yaw, reach, dt)
    camera.position.copy(pos).addScaledVector(behind, distance)
    const close = 1 - T.MathUtils.smoothstep(distance, 0.08, 1.75)
    // Treads change height at once. Ease the view over them.
    ground = T.MathUtils.damp(ground, pos.y, 12, dt)
    floorBehind = T.MathUtils.damp(floorBehind, elevation(camera.position.x, camera.position.z, pos.y), 9, dt)
    const slope = (floorBehind - ground) * 0.74
    camera.position.y = Math.min(
      ceilingAt(camera.position.x, camera.position.z, pos.y) - 0.12,
      floorBehind + 2.33,
      ground + T.MathUtils.lerp(1.33 + distance * pitch + close * .82, 1.49, lookingUp) + slope,
    )
    girl.model.visible = distance > .34 || camera.position.y > ground + 1.72
    camera.rotation.order = 'YXZ'
    const down = Math.atan2(camera.position.y - ground - 1.06, distance + 0.29)
    const tilt = pitch + 0.045 + Math.atan2(slope, distance + 0.12)
    camera.rotation.set(-T.MathUtils.lerp(tilt, down, close * (1 - lookingUp)*(1-edge)), yaw, 0)
    const speaking = talk.frame(walking)
    const home = atHome(pos.x, pos.z, pos.y)
    goal?.update(dt, home, speaking, place)
    broadcast?.update(dt, speaking, home, !!goal?.finished)
    objects.update(dt,place,!!(speaking || goal?.occupied || broadcast?.active),walking)
  }
}
