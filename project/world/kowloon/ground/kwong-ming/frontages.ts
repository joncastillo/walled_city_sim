import { cleared } from './demolish'
import { tag, about } from '../../../../../engine/tag'
import { notice } from '../../shops/shared/notices'
import { thresholdWear } from './threshold-wear'
import { paper } from '../../../../components/signs/notice'
import { dogEar, pasteSmear } from '../../../../components/signs/pasted-paper'
import { westCrate, projections, repairDoor, wellZ, workshop } from './plan'
import { wallFinish } from '../../../../materials/wall-finish'
import { repairPlaster } from './head-leak'
import { provisions } from '../../shops/provisions'
import { gate } from '../../studies/hairdresser/gate'
import { hairdresser } from '../../studies/hairdresser'
import { salon } from '../../shops/barber/plan'
import { northEdge, southEdge, wallDepth } from '../../survey/map'
import * as T from 'three'
import { box, glow, light, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
import { cementWear, paintedWear, doorwayWear, doorwayDebris, patchedWear, stainedWear, tiledStrip, washedWear } from './wall-wear'
import { repairFrame } from './door-frame'
import { returnWear } from './pier-wear'
import { washstand } from './washstand'
import { wellEntry, door, fascia, floorY, frontReturn, lot } from '../../buildings/kwong-wing/site'
import { barredDoor, rollerShutter } from './metalwork'
import { foldGate } from './fold-gate'
import { hungTube } from '../../../../components/household/hung-tube'

export function frontages(g: T.Group, scene:T.Scene, wall: T.Material, tiles: T.Material, shutter: T.Material) {
  about(g, 'lane-threshold', () => thresholdWear(g,salon.enabled && !salon.closed))
  if (salon.enabled) {
    const study = hairdresser(salon.advance)
    const shutterFrame=new T.Group()
    shutterFrame.position.x=salon.advance
    gate(shutterFrame,salon.closed)
    study.add(shutterFrame)
    study.position.set(salon.x, 0, salon.z)
    g.add(study)
  }
  washstand(g,scene)
  const [, , start, end] = westCrate
  const contact = new T.Vector4((start + end) / 2, (end - start) / 2, .077, .68)
  const crateWall = wallFinish('cement', 21, '#a49a89', 1.04, contact)
  const washed = wallFinish('tile', 94, '#a8b4ad', .48)
  const stained = wallFinish('plaster', 106, '#baa78c', 1.32)
  const patched = wallFinish('cement', 14, '#aca597', .91)
  // The plaster a walker stands against at the repair doorway: the lane's finish with pits and lifted paint in relief.
  const openingHeight = 2.1
  const doorPlaster = repairPlaster(repairDoor[0], repairDoor[1], openingHeight, workshop.front)
  let doorPier!: T.Mesh
  for (const [side, a, b, finish, id] of [
    [-1, 4, southEdge - wallDepth, tiles, 'lane-wall-tiles'],
    [1, 2.54, 4.4, washed, 'lane-wall-washed-tiles'],
    [1,4.4,southEdge-wallDepth,stained, 'lane-wall-stained'],
    [1, repairDoor[1], workshop.partition, doorPlaster, 'lane-wall-plaster'],
    // the east junction has no side wall to close the corner, so this one runs to it
    [1, northEdge + .006, -7, patched, 'lane-wall-patched'],
  ] as const)
  {
    const piece = about(g, id, () => box(g, [side * 1.6, 1.7, (a + b) / 2], [0.2, 3.4, b - a], finish))
    if (id === 'lane-wall-plaster') doorPier = piece
    if (id === 'lane-wall-patched') patchedWear(piece)
    if (id === 'lane-wall-stained') stainedWear(piece)
    if (id === 'lane-wall-tiles') tiledStrip(piece)
    if (id === 'lane-wall-washed-tiles') washedWear(piece)
  }

  about(g, 'lane-wall-cement', () => {
    const x = lot.east + fascia.depth / 2, high = floorY(1)
    box(g, [x, high / 2, (door.to + lot.south) / 2], [fascia.depth, high, lot.south - door.to], crateWall)
    const north = box(g, [x, high / 2, (frontReturn + door.from) / 2], [fascia.depth, high, door.from - frontReturn], crateWall)
    cementWear(north, z => north.position.z - z)
    box(g, [x, (high + fascia.head) / 2, (door.from + door.to) / 2],
      [fascia.depth, high - fascia.head, door.to - door.from], crateWall)
  })

  // The way into the repair stall, cut through the back of the bay: its north jamb, head and step.
  about(g, 'lane-wall-plaster', () => {
    const [from, to] = repairDoor
    const jamb = box(g, [1.6, 1.7, (-7 + from) / 2], [.2, 3.4, from + 7], doorPlaster)
    const head = box(g, [1.6, (3.4 + openingHeight) / 2, (from + to) / 2], [.2, 3.4 - openingHeight, to - from], doorPlaster)
    doorwayWear(doorPier, jamb, head)
    box(g, [1.6, .039, (from + to) / 2], [.2, .078, to - from], patched)
    repairFrame(g, from, to)
    doorwayDebris(g, from, to)
  })

  // Return each changed building line to the next facade, leaving the alley open.
  about(g, 'lane-wall-return', () => {
    box(g,[-1.04,1.665,-.05],[.14,3.33,.1],wall)
    box(g,[1.07,3.235,-5.01],[.2,.19,1.06],wall)
  })
  about(g, 'lane-wall-return', () => {
    // The street mouth follows the traced passage, between the two occupied lots.
    const { west, east, north, south, jamb, head, lintel } = wellEntry
    const x = (west + east) / 2, length = east - west, width = south - north
    for (const z of [north + jamb/2, south - jamb/2])
      box(g,[x,head/2,z],[length,head,jamb],washed)
    box(g,[x,head+lintel/2,wellZ],[length,lintel,width],stained)
    box(g,[x,-.052,wellZ],[length,.112,width-2*jamb],patched)
    box(g,[east-.07,2.983,wellZ],[.14,.83,width],stained)
    // Return the southern jamb to the squared wall of Mei's lot.
    box(g,[x,1.282,(south+cleared.north)/2],[length,2.564,cleared.north-south],patched)
  })
  const poster = paper(false)
  poster.position.set(-1.4965,1.37,-11.6)
  poster.rotation.y = Math.PI/2
  poster.rotateZ(-.055)
  pasteSmear(poster,.29,.346,2)
  dogEar(poster,.29,.346,4,.0045,.55)
  notice(g,poster,'poster-door-private','No trespassing. Premises under management of the Special Duties Office.',.29,.346)
  g.add(tag(poster, 'poster-door-private'))
  const warning = paper(true)
  // Keep clear of the toilet wall at z = -5.95.
  warning.position.set(-1.4965,1.93,-11.64)
  warning.rotation.y = Math.PI/2
  warning.rotateZ(.035)
  pasteSmear(warning,.46,.28,1)
  notice(g,warning,'poster-door-ratbait','Warning. Poisonous rat bait has been laid nearby.',.46,.28)
  g.add(tag(warning, 'poster-door-ratbait'))

  const returnWall=wallFinish('exterior',38,'#928b79',.86)
  projections.forEach(({side,z,width,depth,height},i)=>{
    // The bay just north of the south junction is flush: a blank stretch of lane wall that carries the painted sign.
    if(i===0) {
      paintedWear(about(g, 'lane-wall-painted', () => box(g,[side*1.45,1.57,z],[.1,3.14,width+.124],returnWall)))
      return
    }
    const bay = new T.Group()
    bay.position.x=-side*depth
    g.add(bay)
    const x=side*(1.5-depth/2)
    const first = g.children.length
    for(const end of [-1,1])
      returnWear(g, box(g,[x-side*.004,1.57,z+end*(width/2+.031)],[depth-.008,3.14,.062],returnWall), side, end, depth)
    box(g,[x,(3.14+height)/2,z],[depth,3.14-height,width],returnWall)
    box(g,[x-side*.004,.039,z],[depth-.008,.078,width-.009],patched)
    for (const part of g.children.slice(first)) tag(part, 'lane-wall-return')
    const lamp=hungTube(Math.min(1.2,width-.3),0,.02)
    lamp.position.set(side*.5,height-.1,z)
    g.add(tag(lamp, 'lane-tube-light'))
    // Two arms carry it from the wall over the bay.
    for (const s of [-1, 1]) { const at = z + s * Math.min(1.2, width - .3) * .36
      tag(rod(g, [side * .5, height - .09, at], [side * (1.5 - depth + .01), height + .04, at], .007, patched), 'lane-tube-light') }
    // The gate closes only the south part of this bay; the rest is the repair stall's way in.
    if(i===1) about(bay, 'lane-fold-gate', () => foldGate(bay,side,(repairDoor[1]+z+width/2)/2-.03,height,z+width/2+.06-repairDoor[1],0))
    else if(i<2) about(bay, 'lane-shutter', () => rollerShutter(bay,side,z,height,width,shutter))
    else about(bay, 'lane-barred-door', () => barredDoor(bay,side,z,width,i-2))
  })
  provisions(g,washed,patched)
  const number = enamel('1 / F', 0.74, 0.22, '#e0d6ae', '#2b3432', 0.6)
  number.position.set(-1.46, 2.83, -1.1)
  number.rotation.y = Math.PI / 2
  g.add(tag(number, 'lane-sign-first-floor'))
}
