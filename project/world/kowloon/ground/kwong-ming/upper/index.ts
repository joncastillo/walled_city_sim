import { about, tag } from '../../../../../../engine/tag'
import { homeCage } from './home-cage'
import { homeExtras } from './home-extras'
import { vinyl } from './fourth-room'
import { rearUnits } from './floor-data'
import { rearRooms } from './rear-plan'
import { furnishRear } from './rear-furniture'
import { pitch, rowStart, rowEnd, sharedLevels } from './households'
import { core, extension, toiletX } from './plan'
import { homes } from './ascent'
import { homeY, homeCeiling } from './plan'
import { sharedToilet } from '../shared-toilet'
import { closedFrontage } from './business'
import { panelDoor } from '../../../../../components/architecture/panel-door'
import * as T from 'three'
import { fromSky } from '../../../../../../engine/lighting/day-sources'
import { box, glow, light, rod } from '../../../../../../engine/objects'
import { enamel } from '../../../../../components/signs/enamel'
import { aged } from '../../../../../materials/oxidation'
import { worn } from '../../../../../materials/surfaces'
import { wallFinish } from '../../../../../materials/wall-finish'
import {
  firstCeiling, firstY, flat, flatDoor, hall, hallEnd, jambLip, laundry,
  laundryDoor, nextFlight, partition, secondCeiling, secondY, type Footprint,
} from './plan'
import { flatFurniture, laundryFurniture } from './rooms'
import { households } from './household-row'
import { things } from './things'
import { conversion } from './conversion'
import { roofStairs } from './roof-stairs'
import { glazing } from './glazing'
import { lightwells } from './lightwells'

export function upper(g: T.Group, scene: T.Scene, entry: number, concrete: T.Material) {
  const first = g.children.length
  const plaster = wallFinish('hall',65,undefined,.4)
  const flatTile = worn('tile', 29)
  const laundryTile = worn('tile', 77)
  const iron = aged('#536258')
  const earth = aged('#684d3a')
  const { start, end } = nextFlight

  function volume([a, b, c, d]: Footprint, low: number, high: number, finish: T.Material) {
    box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
  }

  function surface(area: Footprint, floor: number, ceiling: number, finish: T.Material) {
    volume(area, floor - 0.19, floor, finish)
    volume(area, ceiling, ceiling + 0.17, plaster)
  }

  function longWall(a: number, b: number, z: number, y: number, ceiling: number) {
    volume([a, b, z, z + partition], y, ceiling, plaster)
  }

  function doorway(a: number, b: number, wallZ: number, y: number, ceiling: number, [l, r]: [number, number]) {
    const top = y + 2.04
    longWall(a, l, wallZ, y, ceiling)
    longWall(r, b, wallZ, y, ceiling)
    longWall(l, r, wallZ, top, ceiling)
    const finish = y === firstY ? earth : iron
    about(g, 'home-doorframe', () => { const trimBase = top - 0.006
    const jambOffset = 0.022 - jambLip
    for (const x of [l - jambOffset, r + jambOffset]) {
      box(g, [x, (y + trimBase) / 2, wallZ + partition / 2], [0.044, trimBase - y - .004, partition + 0.044], finish)
    }
    box(g, [(l + r) / 2, trimBase + 0.026, wallZ + partition / 2], [r - l + 0.088, 0.052, partition + 0.044], finish) })
  }

  function windowWall(a: number, b: number, wallZ: number, floor: number, ceiling: number,
    left: number, right: number, sill: number, height: number, warm: boolean) {
    const low = floor + sill, high = low + height
    const face = wallZ + partition / 2
    longWall(a, left, wallZ, floor, ceiling)
    longWall(right, b, wallZ, floor, ceiling)
    longWall(left, right, wallZ, floor, low)
    longWall(left, right, wallZ, high, ceiling)
    const w = right - left
    const x = (left + right) / 2
    const finish = warm ? earth : iron
    const outside = warm ? -1 : 1
    about(g, warm ? 'home-window-flat' : 'home-window-laundry', () => { glazing(g, x, (low + high) / 2, face, w, height, !warm, scene)
    for (let i = 0; i < 6; i++) {
      const end = left + (i * w) / 5
      box(g, [end, (low + high) / 2, face], [0.036, height, 0.035], finish)
    }
    for (const y of [low + 0.023, (low + high) / 2, high - 0.023])
      box(g, [x, y, face], [w, 0.046, 0.047], finish)
    box(g, [x, low - 0.019, face], [w + 0.13, 0.054, 0.32], finish) })
    fromSky(light(scene, [x, low + height * 0.8, face + outside * 0.23],
      warm ? '#e5c998' : '#9edce3', warm ? 1.8 : 3.2, warm ? 2.6 : 3.8))
  }

  about(g, 'home-corridor', () => { surface([start, entry, ...hall], firstY, firstCeiling, concrete) })
  households(g, concrete, plaster, scene)
  for (let i=2; i<5; i++)
    light(scene, [-10.11, firstY+1.96+i*nextFlight.steps*nextFlight.rise, 1.31], '#ffdaa7', 5, 3.8)
  for (const [level, rooms] of rearRooms.entries()) {
    if (level===2) continue
    const y = firstY+level*pitch, top = y+2.4
    const left = level===3 ? flat[0] : extension[0]
    const back = flat[2], front = hall[0]-partition
    volume([left,flat[1],back,hall[0]],y-.15,y,level ? vinyl(level) : concrete)
    volume([left,flat[1],back,front],top,top+.13,plaster)
    if (level!==3) volume([left-partition,left,back,front],y,top,plaster)
    volume([flat[1],flat[1]+partition,back,front],y,top,plaster)
    if (rooms.length===2) volume([extension[1],flat[0],back,front],y,top,plaster)
    let edge=left-partition
    const openings=rooms.length ? rooms : [rearUnits.wide]
    for(const [i,unit] of openings.entries()){
      const end=i===openings.length-1 ? flat[1]+partition : flat[0]
      const [a,b,sill,height]=unit.window
      windowWall(edge,end,back-partition,y,top,a,b,sill,height,true)
      edge=end
    }
    if (level===3) longWall(rowStart,extension[0]-partition,front,y,top)
    rooms.forEach(({left,right,door},i) => {
      const a = i ? left-partition : level===3 ? extension[1] : rowStart
      doorway(a,i===rooms.length-1 ? rowEnd : right,front,y,top,[door-.46,door+.46])
      furnishRear(g,scene,level,y,left,right)
    })
  }
  // The corridor from the stair head to the rooms, on each floor with rooms.
  about(g, 'home-corridor', () => { for (let level = 0; level < homes; level++) {
    const y = firstY + level*pitch, top = y + 2.4
    volume([rowEnd, core.west, ...hall], y - .15, y, concrete)
    volume([rowEnd, core.west, ...hall], top, top + .13, plaster)
    longWall(rowEnd, core.west, hall[1], y, top)
    // The shared toilet brings its own front wall.
    if (!sharedLevels.includes(level)) longWall(rowEnd, core.west, hall[0] - partition, y, top)
    // Only 2 / F carries on past the rooms, to the laundry.
    if (level !== 1) volume([rowStart - partition, rowStart, ...hall], y, top, plaster)
  } })
  about(g, 'home-red-door', () => { closedFrontage(g) })
  for(const level of sharedLevels){
    const finish=level===1?'#786045':level===3?'#5c7064':'#744434'
    about(g, 'home-shared-toilet', () => {
      // Turned so that its door faces south into the corridor.
      const turned = new T.Group()
      turned.position.set(toiletX + 1.1 * .85, 0, hall[0])
      turned.scale.z = .85
      turned.rotation.y = Math.PI/2
      g.add(turned)
      sharedToilet(turned,plaster,0,firstY+level*pitch,-1.1,finish)
    })
  }
  doorway(start, entry, hall[0] - partition, homeY, homeCeiling, flatDoor)
  const leaf = panelDoor(flatDoor[1] - flatDoor[0], 2.03, '#a43624', '#7e231b')
  leaf.position.set(flatDoor[1] + .06 + (flatDoor[1] - flatDoor[0])/2, homeY, hall[0] + .063)
  g.add(tag(leaf, 'home-front-door'))
  about(g, 'home-flat-floor', () => { surface(flat, homeY, homeCeiling, flatTile) })
  volume([flat[1], flat[1] + partition, flat[2], hall[0] - partition], homeY, homeCeiling, plaster)
  conversion(g, scene, flatTile, concrete)
  windowWall(flat[0] - partition, flat[1] + partition, flat[2] - partition,
    homeY, homeCeiling, -10.45, -8.11, .73, 1.39, true)
  homeCage(g)
  homeExtras(g)

  volume([hallEnd-partition, hallEnd, ...hall], secondY, secondCeiling, plaster)
  surface([hallEnd, start, ...hall], secondY, secondCeiling, concrete)
  longWall(hallEnd, start, hall[0] - partition, secondY, secondCeiling)
  doorway(hallEnd, start, hall[1], secondY, secondCeiling, laundryDoor)
  about(g, 'home-laundry-room', () => { surface(laundry, secondY, secondCeiling, laundryTile) })
  volume([end, end + partition, hall[1] + partition, laundry[3]], secondY, secondCeiling, plaster)
  roofStairs(g, concrete)
  volume([hallEnd - partition, hallEnd, hall[1] + partition, laundry[3]], secondY, secondCeiling, plaster)
  windowWall(hallEnd - partition, end + partition, laundry[3],
    secondY, secondCeiling, -19.14, -16.95, 0.96, 1.18, false)

  const tube = glow('#d5f2d4', 1.2)
  for (const [x, y, z] of [[-10.83, 4.98, -1.44], [-18.21, 7.72, -0.72]]) {
    about(g, 'home-corridor-tube', () => { box(g, [x, y + 0.08, z], [0.94, 0.13, 0.13], iron)
    rod(g, [x - 0.41, y, z], [x + 0.41, y, z], 0.027, tube) })
    light(scene, [x, y - 0.18, z], '#b7dec7', 1.8, 3.6)
  }
  about(g, 'home-corridor-cable', () => { rod(g, [entry - 0.06, 5.08, -0.88], [start + 0.08, 5.08, -0.88], 0.018, earth)
  for (const x of [-7.8, -8.98, -10.56, -12.48])
    box(g, [x, 5.08, -0.859], [0.038, 0.078, 0.079], iron) })
  const number = enamel('2 / F', 0.51, 0.22, '#beb79a', '#2d3e39', 0.7)
  number.position.set(start - .5, secondY + 1.92, hall[0] + 0.02)
  g.add(tag(number, 'home-floor-number'))
  flatFurniture(g, scene, homeCeiling)
  laundryFurniture(g)
  lightwells(g, scene)
  things(g)
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-walls'
}
