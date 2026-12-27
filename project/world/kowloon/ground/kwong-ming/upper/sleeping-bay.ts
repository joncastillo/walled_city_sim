import { about, tag } from '../../../../../../engine/tag'
import { washCorner } from '../../../../../components/plumbing/wash-corner'
import { washTile } from '../../../../../components/plumbing/wash-corner/tile'
import { exhaustFan } from '../../../../../components/household/exhaust-fan'
import * as T from 'three'
import { box, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { canvasMap } from '../../../../../materials/canvas-map'
import { squatPan, washBucket } from '../../../interiors/washroom'
import { household, roomBack, roomFront } from './households'

type Room=ReturnType<typeof household>
const glass=new T.MeshPhongMaterial({color:'#a7c3bd',transparent:true,opacity:.21,depthWrite:false})
const stripe=new T.MeshLambertMaterial({map:canvasMap(128,256,c=>{
  c.fillStyle='#d8cab0'
  c.fillRect(0,0,128,256)
  for(let i=0;i<128;i++){
    c.fillStyle=i%17<3?'#678785':i%5===0?'#a79e89':'#c4baa6'
    c.fillRect(i,0,1,256)
  }
  for(let j=0;j<256;j+=4){
    c.fillStyle='#51362422'
    c.fillRect(0,j,128,1)
  }
})})

export function sleepingBay(g:T.Group,room:Room,id:number,wood:T.Material, openShelf=false) {
  const first = g.children.length
  const {x,y,bed,side,privatePan}=room
  const center=x+side*.41
  about(g, 'home-neighbour-door-leaf', () => { box(g,[x+side*.69,y+.989,roomFront+.46],[.038,1.977,.89],wood)
  rod(g,[x+side*.69,y+.94,.096],[x+side*.61,y+.94,.096],.022,'#967146') })
  about(g, 'home-neighbour-storage', () => { if(!openShelf) for(const h of [.11,.49,.86,1.31,1.73]){
    box(g,[bed,y+h,.739],[.67,.044,.85],wood)
    for(let j=0;j<3;j++){
      const z=.487+j*.259
      if(h===.86) {
        for(let k=0;k<3;k++)
          box(g,[bed,y+h+.058+.065*k,z],[.54,.064,.217],k===1?stripe:wood)
      } else box(g,[bed,y+h+.152,z],[.57,.26,.234],['#785942','#977455','#6a6958'][(id+j)%3])
    }
  }
  for(const dz of [.31,1.168]) box(g,[bed,y+(openShelf?.978:.89),dz],[.672,openShelf?1.956:1.78,.027],wood) })
  if(!privatePan) {
    const cupboard = g.children.length
    box(g,[center,y+.49,3.87],[.63,.98,.89],wood)
    for(let i=0;i<4;i++)
      box(g,[center-side*.33,y+.14+i*.226,3.87],[.041,.192,.78],wood)
    for (const part of g.children.slice(cupboard)) tag(part, 'home-neighbour-cupboard')
    for (const part of g.children.slice(first)) part.userData.doc ??= 'home-neighbour-walls'
    return
  }
  // The toilet is its own little room: a partition to the ceiling and a door.
  about(g, 'home-toilet-door', () => {
    const plaster = '#aaa48f', wall = x + side*.02, front = 3.275
    box(g,[center,y+1.2,front],[.766,2.4,.047],plaster)
    box(g,[wall,y+1.2,(front+3.36)/2],[.047,2.4,3.36-front],plaster)
    box(g,[wall,y+1.2,(4.04+roomBack)/2],[.047,2.4,roomBack-4.04],plaster)
    box(g,[wall,y+2.2,3.7],[.047,.4,.68],plaster)
    box(g,[wall,y+1,3.7],[.032,2,.66],wood)
    for (const z of [3.36,4.04]) box(g,[wall,y+1,z],[.066,2,.035],'#4f3d2c')
    box(g,[wall-side*.03,y+1,3.95],[.025,.1,.03],'#b59a5c')
  })
  about(g, 'home-exhaust-fan', () => { exhaustFan(g,[center,y+2.262,roomBack],Math.PI,.14,id) })
  const corner=new T.Group()
  corner.userData.doc = 'home-neighbour-washtiles'
  corner.position.set(center,y,3.977)
  g.add(corner)
  box(corner,[0,.003,-.123],[.714,.006,1.042],washTile(.71,1.04,true))
  box(corner,[0,.802,-.672],[.714,1.6,.012],washTile(.71,1.6))
  box(corner,[0,.602,.406],[.714,1.2,.012],washTile(.71,1.2))
  about(corner, 'home-neighbour-washcorner', () => { washCorner(corner,[0,0,-.666],0,'carried') })
  about(corner, 'home-neighbour-squat-pan', () => { squatPan(corner,0,0) })
  about(corner, 'home-wash-bucket', () => { washBucket(corner,0,0,-.465) })
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-neighbour-walls'
}

export function cagedWindow(g:T.Group,room:Room,id:number,wall:T.Material) {
  const {x,y,width}=room
  const z=roomBack+.07
  const rail=aged(['#44645e','#7b6551','#516968','#6c7265'][id%4])
  const h=room.privatePan ? 1.27 : .97
  const half=.635
  box(g,[x,y+h/2,z],[width,h,.14],wall)
  box(g,[x,y+2.265,z],[width,.27,.14],wall)
  for(const s of [-1,1]){
    const d=width/2-half
    box(g,[x+s*(half+d/2),y+(2.13+h)/2,z],[d,2.13-h,.14],wall)
    if(id%3!==s+1) tag(box(g,[x+s*.312,y+(2.13+h)/2,z],[.603,2.09-h,.008],glass), 'home-window-cage')
  }
  about(g, 'home-window-cage', () => { for(const dx of [-.62,0,.62])
    box(g,[x+dx,y+(2.13+h)/2,z],[.032,2.13-h,.074],rail)
  for(const dy of [h,1.83,2.12])
    box(g,[x,y+dy,z-.044],[1.28,.038,.055],rail) })
  box(g,[x,y+h-.04,z-.098],[1.37,.07,.22],wall)

  const sillStart = g.children.length
  const depth=id%3===1 ? .245 : .69
  box(g,[x,y+.02,z+.07+depth/2],[width-.024,.109,depth],wall)
  about(g, 'home-window-cage', () => { for(let j=-7;j<=7;j++){
    const at=x+j*.116
    rod(g,[at,y+.07,z+depth],[at,y+2.42,z+depth],.008,rail,6)
  }
  for(const dy of [.13,.92,1.07,1.92,2.35]){
    box(g,[x,y+dy,z+depth],[width-.02,.029,.027],rail)
    for(const s of [-1,1]) box(g,[x+s*.82,y+dy,z+depth/2],[.02,.024,depth],rail)
  } })
  if(depth>.3){
    about(g, 'home-cage-laundry', () => { rod(g,[x-.82,y+1.76,z+.44],[x+.82,y+1.76,z+.44],.009,'#685849')
    for(let j=0;j<1+id%3;j++){
      const dx=(j-.5)*.42
      box(g,[x+dx,y+1.48,z+.44],[.34,.57,.024],j?stripe:'#905e4d')
    } })
  }
  for (const part of g.children.slice(sillStart)) part.userData.doc ??= 'home-neighbour-walls'
}
