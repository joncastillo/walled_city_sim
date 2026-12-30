import { align, mid, streetPoint, streetLocal } from './survey/south'
import { cloudCover } from '../../components/weather/clouds'
import * as T from 'three'
import { light } from '../../../engine/objects'
import { daySources } from '../../../engine/lighting/day-sources'
import { gate, points } from './ground/tung-tau-tsuen/approach/plan'
import { road } from './ground/tung-tau-tsuen/shops/plan'
import { street } from './ground/south/walk/plan'

import { roof } from './ground/kwong-ming/upper/ascent'
import { inner as meiRoof, floorY, top } from './buildings/mei-building/plan'
import { laneHeight } from './ground/kwong-ming/grade'
import { openGaps } from './ground/kwong-ming/tunnel-plan'
import { look } from '../../engine/lighting/look'
import { rainfall } from '../../components/weather/rain'
import { roadSky } from './ground/kwong-ming/lane-water'

export function daylight(scene: T.Scene, low: boolean, blackHorizon = false) {
  // Drops in proportion to the length of each gap, so splitting a gap at a covered stretch adds none.
  const laneRain = openGaps().map(area => rainfall(scene, Math.ceil((low ? 1.6 : 5.6) * (area.south - area.north)),
    area, false, laneHeight, false))
  const northRain = points.slice(1).map((b,i) => {
    const a = points[i]
    const span = a.z-b.z
    const group = new T.Group()
    group.matrixAutoUpdate = false
    group.matrix.makeTranslation(a.x,0,a.z)
    group.matrix.elements[8] = (a.x-b.x)/span
    scene.add(group)
    const shower = rainfall(group, Math.ceil(span*(low ? 2 : 6)),
      { west: -.64, east: .64, north: -span+.16, south: -.22 })
    return { shower, min: b.z-12, max: a.z+12 }
  })
  const onRoof = new T.Group()
  onRoof.position.y = roof.y
  scene.add(onRoof)
  const rooftopRain = rainfall(onRoof, low ? 410 : 1450, roof)
  const meiRoofHeight = floorY(top)
  const aboveMei = new T.Group()
  aboveMei.position.y = meiRoofHeight
  scene.add(aboveMei)
  const meiRooftopRain = rainfall(aboveMei, low ? 240 : 840, meiRoof)
  const southRain = new T.Group()
  align(southRain)
  scene.add(southRain)
  const rain = rainfall(southRain, low ? 160 : 540, { ...street, north: street.north+1, south: street.south-1 })
  const southSun = streetPoint(16,mid)
  const roadside = rainfall(scene, 3200, {
    west: gate.x + road.west, east: gate.x + road.east,
    north: gate.z + road.farCurb, south: gate.z + road.curb,
  })
  let north = false, above = false
  const sun = new T.DirectionalLight('#ffe9cc', 0)
  sun.target.position.set(16, 1, 8)
  sun.position.set(24, 25, 14)
  sun.castShadow = !low
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 54 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.025
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target)
  const southLight=light(scene, [street.west, 2.5, mid], '#d6eaff', 8, 6)
  align(southLight)
  const northLight=light(scene, [gate.x, 2.5, gate.z - 0.85], '#d2ecff', 22, 9)
  southLight.userData.sky = northLight.userData.sky = true
  const clouds=cloudCover(scene)
  const windows = daySources(scene)
  const shadedSky=new T.Color('#53616a')
  const sky = scene.background as T.Color
  const fog = scene.fog as T.FogExp2
  return (time: number, pos: T.Vector3, wet: number, summer: number, mist: number, night=false) => {
    const atRoad = pos.z < gate.z + 12
    const atRoof = pos.x < roof.east+1 && pos.y > roof.y-2.7
    if (north !== atRoad || above !== atRoof) {
      above = atRoof
      north = atRoad
      sun.target.position.set(north ? gate.x : southSun.x, 1, north ? gate.z - 6 : southSun.z)
      if (above) sun.target.position.set(roof.west+5,roof.y,-1)
      sun.position.copy(sun.target.position).add(new T.Vector3(8, 24, north ? -10 : 6))
      sun.shadow.needsUpdate = true
    }
    const local = streetLocal(pos.x,pos.z)
    const approach = above ? 1 - T.MathUtils.smoothstep(pos.x, roof.east, roof.east+5)
      : north ? 1 - T.MathUtils.smoothstep(pos.z, gate.z, gate.z + 11)
      // Towers close over the passage: daylight only arrives at its mouth.
      : T.MathUtils.smoothstep(local.x, street.west - .4, street.west + 1.8)
    const open = approach * (1 - T.MathUtils.smoothstep(above || north ? pos.z : local.z, street.south, street.south + 1.7))
    northLight.intensity=night ? look.nightNorth : 22
    southLight.intensity=night ? look.nightSouth : 2.2
    windows(night ? 0 : 1)
    roadSky.value = night ? .3 : 1
    sky.set(night ? blackHorizon ? '#000000' : '#070c16' : summer ? '#a8d5f4' : wet > 0.5 ? '#7f93a2' : '#b7c4ca')
    clouds(time,wet,mist,approach>.01 || pos.y>12,night)
    sun.intensity = night ? 0 : open * (summer ? 2.9 + summer : 2.6 - wet) * look.sun
    fog.color.lerp(sky, approach * 0.83)
    fog.density = T.MathUtils.lerp(fog.density, (night ? 0.002 + wet * 0.007 : 0.001 + wet * 0.003) + mist * 0.14, approach)
    rooftopRain(time, above ? wet : 0)
    const onMeiRoof = pos.y > meiRoofHeight - .3 && pos.x > meiRoof.west - 1 && pos.x < meiRoof.east + 1
    meiRooftopRain(time, onMeiRoof ? wet : 0)
    const nearLane = Math.abs(pos.x) < 6 && pos.y < 4 && pos.z > -15 && pos.z < 10
    for (const shower of laneRain) shower(time, nearLane ? wet : 0)
    rain(time, !north && pos.x > -5 ? wet : 0)
    for (const {shower, min, max} of northRain)
      shower(time, pos.z > min && pos.z < max && pos.y < 4 ? wet : 0)
    roadside(time, north ? wet : 0)
    if(nearLane && !night){
      const shade=(1-T.MathUtils.smoothstep(Math.abs(pos.x),1.3,4))*
        T.MathUtils.smoothstep(pos.z,-13,-10)*(1-T.MathUtils.smoothstep(pos.z,6.8,9))
      sky.lerp(shadedSky,shade*.83*(1-T.MathUtils.smoothstep(pos.y,2.5,4)))
    }
    return open
  }
}
