import { rainLight } from '../components/weather/rain'
import { look } from '../engine-project/lighting/look'
import { lampLevel, lampLights } from '../components/street/lamp-post'
import { rainFilm } from '../materials/pools'
import * as T from 'three'

import { laneStart, northEdge, southEdge } from '../world/kowloon/survey/map'
import { rainSheet } from '../world/kowloon/studies/hairdresser/gate'
import { salon } from '../world/kowloon/shops/barber/plan'
import { daylight } from '../world/kowloon/daylight'
import { lampSwitch } from '../engine/lighting/lamps'
import { isClimbing } from '../world/kowloon/navigation'
import { underCover } from '../world/kowloon/ground/kwong-ming/tunnel-plan'

export function weather(scene: T.Scene, low: boolean) {
  const cover = salon.enabled && !salon.closed ? rainSheet(scene,salon.x+salon.advance,salon.z) : null
  const pavement = scene.getObjectByName('pavement-reflection')
  const exterior = daylight(scene, low)
  const lamps = lampSwitch(scene)
  const select = document.querySelector<HTMLSelectElement>('#weather')!
  const clock=document.querySelector<HTMLSelectElement>('#time')!
  const url=new URL(location.href)
  clock.value=url.searchParams.get('time')==='day' ? 'day' : 'night'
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
  let exposure=0, gloom=0, openLast=0
  return (time: number, pos: T.Vector3) => {
    const k = Number(amount.value) / 100
    const mode = select.value
    const night=clock.value==='night'
    lamps(!night)
    lampLevel.value = night ? 1 : 0
    for (const lamp of lampLights) { lamp.intensity = night ? look.lampLight : 0; lamp.distance = look.lampReach }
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
    fill.intensity = (hot && !night ? 0.24 * k * (1 - lane) : lightning * 0.14 * (1-lane)) + open * ((night ? look.nightFill : 1.35) + lightning * 2)
    const level = night ? T.MathUtils.lerp(2.9, 2.05, open) * look.nightExposure : T.MathUtils.lerp(2.1, .95 * look.dayExposure, open)
    exposure = exposure ? T.MathUtils.damp(exposure, level, 1.4, Math.max(0, time-previous)) : level
    scene.userData.exposure = exposure
    rainLight.value = night ? .02 + lightning * .5 : T.MathUtils.lerp(.14, .8, open)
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
