import { rainLight } from '../components/weather/rain'
import { surfaceWater } from '../components/weather/rain/surface-water'
import { look, nightLift, viewExposure } from '../engine/lighting/look'
import { outdoorExposure, rainOf } from '../engine/lighting/outdoor'
import { lampLevel, lampLights } from '../components/street/lamp-post'
import { rainFilm } from '../materials/pools'
import * as T from 'three'

import { laneStart, northEdge, southEdge } from '../world/kowloon/survey/map'
import { rainSheet } from '../world/kowloon/studies/hairdresser/gate'
import { salon } from '../world/kowloon/shops/barber/plan'
import { daylight } from '../world/kowloon/daylight'
import { lampSwitch } from '../../engine/lighting/lamps'
import { isClimbing } from '../world/kowloon/navigation'
import { openGaps, underCover } from '../world/kowloon/ground/kwong-ming/tunnel-plan'
import { roof } from '../world/kowloon/ground/kwong-ming/upper/ascent'
import { inner as meiRoof, floorY, top } from '../world/kowloon/buildings/mei-building/site'
import { gate } from '../world/kowloon/ground/tung-tau-tsuen/approach/plan'
import { road, roadLamps } from '../world/kowloon/ground/tung-tau-tsuen/shops/plan'
import { street } from '../world/kowloon/ground/south/walk/plan'
import { streetLocal } from '../world/kowloon/survey/south'
import { airAt, wind } from '../../engine/cloth'
import { windblown } from '../components/weather/windblown'

export function weather(scene: T.Scene, low: boolean, blackHorizon = false,
  surface?: (ray: T.Raycaster) => T.Intersection | undefined) {
  const cover = salon.enabled && !salon.closed ? rainSheet(scene,salon.x+salon.advance,salon.z) : null
  const gaps = openGaps()
  const contains = (area: typeof gaps[number], x: number, z: number) =>
    x >= area.west && x <= area.east && z >= area.north && z <= area.south
  const water = !low && surface ? surfaceWater(scene, surface, (x, z, y) => {
    if (y > roof.y - .4 && contains(roof, x, z)) return true
    if (y > floorY(top) - .4 && contains(meiRoof, x, z)) return true
    if (y > 2.5) return false
    if (gaps.some(gap => contains(gap, x, z))) return true
    const local = streetLocal(x, z)
    return contains(street, local.x, local.z)
  }) : null
  const pavement = scene.getObjectByName('pavement-reflection')
  const firstWeatherGroup = scene.children.length
  const exterior = daylight(scene, low, blackHorizon)
  const streetGain = outdoorExposure(scene.children.slice(firstWeatherGroup).flatMap(rainOf))
  const lamps = lampSwitch(scene)
  const roadPosition = new T.Vector3()
  const beams = roadLamps.x.map(x => {
    const beam = new T.SpotLight(look.lampTint, 0, look.lampReach, .72, .7, 2)
    beam.userData.alwaysLit = true
    beam.userData.roadLamp = true
    beam.userData.nightPower = look.lampLight
    beam.position.set(gate.x + x, roadLamps.height - .4, gate.z + roadLamps.z - roadLamps.reach)
    beam.target.position.set(beam.position.x, 0, gate.z + (road.curb + road.farCurb) / 2)
    scene.add(beam, beam.target)
    return beam
  })
  const replacesRoadPoint = (light: T.PointLight) => {
    light.getWorldPosition(roadPosition)
    return beams.some(beam => beam.position.distanceToSquared(roadPosition) < .04)
  }
  const packedRoadLamps: T.PointLight[] = []
  scene.traverse(light => {
    if (!(light instanceof T.PointLight) || lampLights.includes(light)) return
    // Earlier packs flattened these point lights without the road-lamp marker.
    const legacy = light.decay === 1.7 && light.distance === 16 && light.color.getHex() === 0xffc88c
    if ((legacy || light.userData.roadLamp) && replacesRoadPoint(light)) packedRoadLamps.push(light)
  })
  const select = document.querySelector<HTMLSelectElement>('#weather')!
  const clock=document.querySelector<HTMLSelectElement>('#time')!
  const url=new URL(location.href)
  const roofStart = url.searchParams.get('start')==='yiHokRoof'
  clock.value=(url.searchParams.get('time') ?? (roofStart ? 'day' : 'night'))==='day' ? 'day' : 'night'
  clock.onchange=()=>{
    const current=new URL(location.href)
    current.searchParams.set('time',clock.value)
    history.replaceState(null,'',current)
  }
  const amount = document.querySelector<HTMLInputElement>('#amount')!
  const fill = new T.HemisphereLight(0xffd39a, 0x6e4629, 0)
  scene.add(fill)
  const fog = scene.fog as T.FogExp2
  const ambient = scene.children.find((o) => o instanceof T.HemisphereLight) as T.HemisphereLight
  const shade = ambient.color.clone(), bounce = new T.Color('#ffc893')
  let previous=-1
  const scraps = windblown(scene, low ? 30 : 70)
  const squall = new T.Color()
  // Rain driven across the eyes: a light sheet of streaks over the picture, only out in the weather.
  const veil = document.createElement('div')
  veil.id = 'storm-veil'
  document.querySelector('main')!.before(veil)
  let exposure=0, gloom=0, openLast=0
  return (time: number, pos: T.Vector3, air?: [number, number, number]) => {
    const k = Number(amount.value) / 100
    const mode = select.value
    const night=clock.value==='night'
    lamps(!night)
    lampLevel.value = night ? 1 : 0
    for (const lamp of lampLights) lamp.intensity = night && !replacesRoadPoint(lamp) ? 24 : 0
    for (const lamp of packedRoadLamps) lamp.intensity = 0
    for (const beam of beams) beam.intensity = night ? look.lampLight : 0
    const storm = mode === 'Storm',
      hot = mode === 'Hot summer',
      mist = mode === 'Fog'
    const rain = storm ? 1 : mode === 'Rain' ? 0.45 : 0
    const lightning = storm ? Math.pow(Math.max(0, Math.cos(time * 0.78)), 130) * k : 0
    fill.color.set(night ? '#8ba4cb' : hot ? '#ffc068' : '#badaff')
    const lane = (1 - T.MathUtils.smoothstep(Math.abs(pos.x), 1.35, 3.4))
      * T.MathUtils.smoothstep(pos.z, northEdge - 2, northEdge + 1)
      * (1 - T.MathUtils.smoothstep(pos.z, southEdge, southEdge + 2))
      * (1 - T.MathUtils.smoothstep(pos.y, 2.5, 4.5))
    gloom = T.MathUtils.damp(gloom, isClimbing(pos.x, pos.z) && pos.y < 5.5 ? 1 : 0, 2.2, previous < 0 ? 9 : Math.max(0, time-previous))
    const covered = (!night && pos.x > 1.3 && pos.x < 9 && pos.z > laneStart - 5.1 && pos.z < laneStart + 1.3 && pos.y < 3) ? 1 : 0
    // Under the rooms built across the lane little of the day gets in.
    const roofed = pos.y < 1.5 ? underCover(pos.x, pos.z) : 0
    ambient.intensity = (1 - .45 * roofed) * (1 - .5 * covered) * (1 - .78 * gloom) * (night ? T.MathUtils.lerp(.015, look.nightAmbient, openLast) : T.MathUtils.lerp(.5, 1.15, openLast) - (storm ? .25 * k : 0)) * (night ? 1 - lane : 1)
    // Daylight reaches the lane after bouncing off brick and rust.
    ambient.color.copy(shade).lerp(bounce, night ? 0 : lane * .8)
    fog.density = 0.021 + k * (mist ? 0.16 : storm ? 0.036 : 0.018)
    fog.color.set(night ? '#070b10' : hot ? '#a47446' : mist ? '#90a6a5' : '#8e918c')
    if (!night && !mist) fog.density *= .55
    const open = exterior(time, pos, rain * k, hot ? k : 0, mist ? k : 0, night)
    openLast = open
    // Out in a storm the air is thick with driven water. Rooms and covered stretches stay clear.
    const out = storm ? k * Math.max(open, lane * (1 - .8 * roofed)) : 0
    if (out > 0) {
      fog.density += out * (night ? .085 : .07)
      fog.color.lerp(squall.set(night ? '#1c2530' : '#838d92'), Math.min(1, out * 1.4))
    }
    if (night && blackHorizon) fog.color.setHex(0)
    wind.force = storm ? k : 0
    if (air) airAt(air, time, pos.x, pos.z, open, out)
    scraps(time, pos, pos.y, out)
    veil.style.opacity = String(Math.min(1, out * 1.15))
    // Leaks and run-off stop when the city is baked dry.
    scene.userData.dry = hot
    fill.intensity = (hot && !night ? 0.24 * k * (1 - lane) : lightning * 0.14 * (1-lane)) + open * ((night ? look.nightFill * (1 - lane) : 1.35) + lightning * 2)
    const level = viewExposure(night, open)
    exposure = exposure ? T.MathUtils.damp(exposure, level, 1.4, Math.max(0, time-previous)) : level
    // The panel's exposure steps (city-guide.ts) scale both ways of setting the camera.
    const outside = streetGain(pos, night) * 2 ** (scene.userData.exposureStops ?? 0)
    scene.userData.rendererGain = outside * (night ? nightLift : 1)
    scene.userData.exposure = exposure * outside
    rainLight.value = night ? T.MathUtils.lerp(.035, .085, open) + lightning * .35 : T.MathUtils.lerp(.11, .58, open)
    water?.(previous < 0 ? 0 : T.MathUtils.clamp(time - previous, 0, .1), rain * k, pos)
    const target=T.MathUtils.smoothstep(rain*k,0,.33)
    rainFilm.value=previous<0 ? target : T.MathUtils.damp(rainFilm.value,target,
      target>rainFilm.value ? .9 : .12,Math.max(0,time-previous))
    // A transparent Reflector still draws a second scene. Keep it through the drying fade.
    // From a storey up the water is seen too steeply to mirror anything, so the second scene is not drawn.
    if (pavement) pavement.visible = rainFilm.value > .001 && pos.y < 2.6
    previous=time
    cover?.(rain*k)
    return rain * k
  }
}
