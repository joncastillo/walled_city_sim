import { about, tag } from '../../../../../engine/tag'
import { joinedHome } from './joined-home'
import { vinyl } from './fourth-room'
import { sideRoom } from './side-room'
import { wallFinish } from '../../../../../materials/wall-finish'
import { bunkScreen, compactKitchen } from './third-floor'
import { quilt, wallCalendar } from './flat-fabric'
import { cagedWindow, sleepingBay } from './sleeping-bay'
import { reclaimed } from '../../../../../materials/reclaimed'
import { business } from './business'
import * as T from 'three'
import { box, rod, glow, light as lamp } from '../../../../../engine/objects'
import { firstY, hall, partition } from './plan'
import { thirdDivider, corridorEdge, household, extraDepth, pitch, roomWidth, roomFront, roomBack, rowStart, rowEnd, halfDoor } from './households'

export function households(g: T.Group, floor: T.Material, base: T.Material, scene:T.Scene) {
  const first = g.children.length
  const middle = (rowStart+rowEnd)/2
  const slabStart = hall[1]
  const depth = roomBack-slabStart
  const cloth = ['#b88372', '#9cabb0', '#b2a570', '#648983', '#d3c3a4']
  const light = glow('#fff1cc', 1.6)
  for (let i=0; i<5; i++) {
    const y = firstY+i*pitch
    const plaster=i<2 ? base : wallFinish('hall',66+i,['#cfcdae','#b9c9bd','#d9caa6'][i-2],.35)
    const finish=i<2 ? floor : vinyl(i)
    if (i) {
      box(g,[middle,y-.073,-1.1],[roomWidth*2,.146,2],floor)
      box(g,[middle,y+2.48,-1.1],[roomWidth*2,.16,2],plaster)
      const spans = i === 1 ? [[rowStart,rowEnd]] : []
      for (const [left,right] of spans)
        box(g,[(left+right)/2,y+1.2,hall[0]-.07],[right-left,2.4,.14],plaster)
    }
    box(g,[middle,y-.08,(roomBack+slabStart)/2],[roomWidth*2,.16,depth],finish)
    box(g,[middle,y+2.48,(roomBack+slabStart)/2],[roomWidth*2,.16,depth],plaster)
    if(i<2) box(g,[middle,y+1.2,roomBack+.07],[roomWidth*2,2.4,.14],plaster)
    const bays = i<2 ? [0,1] : [0,1,2]
    const partitions = [rowStart+.07,rowEnd-.07]
    if(i===1) partitions.shift()
    else for(const bay of bays.slice(i===2 ? 2 : 1)) partitions.push(i===2 ? thirdDivider : rowStart+bay*(rowEnd-rowStart)/bays.length)
    for (const x of partitions)
      box(g,[x,y+1.2,(roomBack+roomFront)/2],[.14,2.4,roomBack-roomFront],plaster)
    if(i===1) sideRoom(g,scene,y,floor,plaster)
    for (const bay of bays) {
      const room=household(i,bay)
      const {x,door,bed,desk,width}=room
      const face = corridorEdge+partition/2
      const wood = reclaimed((i+bay)%4)
      if(i===2 && bay===1){
        box(g,[x,y+1.2,face],[width,2.4,partition],plaster)
        cagedWindow(g,room,i*3+bay,plaster)
        joinedHome(g,y)
        continue
      }
      for (const s of [-1,1]) {
        const a = x+s*width/2, b = door+s*halfDoor
        box(g,[(a+b)/2,y+1.2,face],[Math.abs(a-b),2.4,partition],plaster)
        box(g,[b+s*.019,y+1.006,face],[.05,1.988,.188],wood)
      }
      box(g,[door,y+2.2,face],[halfDoor*2,.4,partition],plaster)
      box(g,[door,y+2,face],[.99,.07,.18],wood)
      if (i<2) {
        business(g,i,bay)
        lamp(scene,[x,y+2.22,1.77],i?'#ffb974':'#e6f6eb',i?3.6:3,3.65)
        continue
      }
      sleepingBay(g,room,i+bay,wood,i===3)
      if(i!==2 || bay!==0) wallCalendar(g,room,i*3+bay)
      cagedWindow(g,room,i*3+bay,plaster)
      if(!room.privatePan){
        about(g, 'home-neighbour-desk', () => { box(g,[desk,y+.736,3.028+extraDepth],[.68,.05,.61],wood)
        for (const dx of [-.32,.32]) box(g,[desk+dx,y+.355,3.03+extraDepth],[.04,.71,.5],wood)
        for (let j=0;j<(i+bay)%4+1;j++)
          box(g,[desk-.14,y+.78+j*.039,3.06+extraDepth],[.25,.038,.21],cloth[(j+i)%5]).rotation.y = .09*j
        rod(g,[desk+.18,y+.765,2.94+extraDepth],[desk+.18,y+.883,2.94+extraDepth],.047,'#e6dbcd',10) })
      }
      if(i===2 && bay===0) bunkScreen(g,bed,y)
      if(i===2 && bay===2) compactKitchen(g,thirdDivider+.07,y)
      const bunk = (i+bay)%3 !== 1
      about(g, 'home-neighbour-bunk', () => { for (const dx of [-.32,.32]) for (const z of [1.24,3.18])
        rod(g,[bed+dx,y,z],[bed+dx,y+(bunk?1.83:.78),z],.022,wood,8)
      for (const lift of bunk ? [.38,1.48] : [.43]) {
        box(g,[bed,y+lift,2.21],[.69,.07,1.94],wood)
        box(g,[bed,y+lift+.078,2.21],[.68,.085,1.9],'#cbbfa5')
        box(g,[bed,y+lift+.16,2.93],[.61,.08,.33],'#e4d6ba')
        tag(quilt(g,bed,y+lift+.133,i+2*bay+Math.floor(lift),i===2 || i===3), 'home-neighbour-quilt')
      }
      if (bunk && !(i===2 && bay===0)) for (const h of [.67,.95,1.23,1.76])
        rod(g,[bed-.32,y+h,1.24],[bed+.32,y+h,1.24],.013,wood,7) })
      about(g, 'home-neighbour-tube', () => { box(g,[x,y+2.34,1.77],[.57,.055,.07],light) })
    }
  }
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-neighbour-walls'
}
