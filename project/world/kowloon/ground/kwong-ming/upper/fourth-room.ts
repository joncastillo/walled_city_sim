import { conditionFor } from '../../../condition'
import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { reclaimed } from '../../../../../materials/reclaimed'
import { wallFan } from '../../../../../components/household/wall-fan'
import { crt } from '../../../../../components/household/crt'
import type { household } from './households'
import { posters } from './joined-home'
import { quilt } from './flat-fabric'
import { bowl } from './dining'

const floors=new Map<number,T.Material>()
export function vinyl(id:number){
  if(!floors.has(id)){
    const map=canvasMap(512,512,c=>{
      const r=random(888+id)
      c.fillStyle='#776d5b'
      c.fillRect(0,0,512,512)
      for(let j=0;j<16;j++) for(let i=0;i<16;i++){
        c.fillStyle=(i+j)%2?'#a59274':id%2?'#998466':'#968f78'
        c.fillRect(i*32,j*32,31,31)
      }
      for(let i=0;i<32000;i++){
        c.fillStyle=i%2?'#e3d5ac42':'#4939294a'
        c.fillRect(512*r(),512*r(),.3+2*r(),1)
      }
    })
    floors.set(id,new T.MeshStandardMaterial({map,roughness:.69}))
  }
  return floors.get(id)!
}

function set(g:T.Group,x:number,y:number,z:number,side:number){
  const tv=crt(0, conditionFor(83, 'home'))
  tv.position.set(x,y,z)
  tv.rotation.y=-side*1.49
  g.add(tv)
  wire(g,[[x,y+.16,z],[x+side*.246,y+.096,z],[x+side*.243,y-.19,z+.26],
    [x+side*.23,y-.32,z+.316]],.005,'#26251e')
  box(g,[x+side*.25,y-.32,z+.316],[.045,.091,.062],'#d7c392')
}

function paperbacks(g:T.Group,x:number,y:number,z:number,n:number){
  for(let i=0;i<n;i++){
    const shade=['#93473b','#536464','#d6ac75','#6b7050'][i%4]
    const book=box(g,[x,y+.014+i*.029,z],[.216,.027,.164],shade)
    book.rotation.y=.25*Math.sin(i*5)
    box(g,[x,y+.014+i*.029,z],[.219,.017,.165],'#ccc09c').rotation.y=book.rotation.y
  }
}

function cooker(g:T.Group,x:number,y:number,z:number){
  box(g,[x,y+.049,z],[.33,.098,.36],'#577475')
  rod(g,[x,y+.098,z],[x,y+.127,z],.117,'#35342b')
  rod(g,[x,y+.127,z],[x,y+.291,z],.141,'#8b866e',22)
  rod(g,[x,y+.291,z],[x,y+.306,z],.147,'#aca486',22)
  rod(g,[x,y+.306,z],[x,y+.337,z],.03,'#342f28')
  for(let i=0;i<3;i++) bowl(g,x,y+.027*i,z+.296)
}

export function fourthRoom(g:T.Group,room:ReturnType<typeof household>,bay:number,wood:T.Material){
  const {bed:x,y,side:s}=room
  about(g, 'home-fourth-shelves', () => { for(const h of [.12,.757,1.393,1.966]) box(g,[x,y+h,.74],[.569,.038,.82],wood) })
  about(g, 'home-rice-cooker', () => { cooker(g,x,y+.776,.545) })
  if(bay!==2) about(g, 'home-neighbour-tv', () => set(g,x,y+1.412,.712,s))
  else about(g, 'home-paperbacks', () => paperbacks(g,x,y+1.414,.67,9))
  about(g, 'home-paperbacks', () => paperbacks(g,x,y+.141,.85,bay+4))
  const fan=wallFan()
  fan.position.set(x,y+1.83,-.68)
  g.add(tag(fan, 'home-wall-fan'))
  const handle=x-s*.26
  about(g, 'home-broom', () => { rod(g,[handle,y+.11,.285],[handle+s*.1,y+1.23,.246],.012,'#91704a')
  for(let i=-6;i<=6;i++)
    rod(g,[handle,y+.192,.279],[handle+i*.017,y+.01,.264],.012,'#b39253',5) })
  about(g, 'home-paper-fan', () => { for(let i=-6;i<=6;i++)
    rod(g,[x,y+2.01,.61],[x+Math.sin(i*.19)*.18,y+2.04+.17*Math.cos(i*.19),.61],
      .013,i%3?'#ccad75':'#aa5347',5) })
  about(g, 'home-curtain', () => { if(bay===0) for(let i=0;i<9;i++)
    box(g,[x-s*.389,y+1.43,2.4+i*.085],[.028,.93,.086],i%2?'#758774':'#70806e').rotation.y=i%2?.37:-.37
  if(bay===0) for(const z of [2.36,3.24])
    rod(g,[x-s*.389,y+1.897,z],[x-s*.389,y+2.57,z],.006,'#665846')
  if(bay===0) rod(g,[x-s*.389,y+1.897,2.345],[x-s*.389,y+1.897,3.26],.012,wood) })
}

export function queenRoom(g:T.Group,y:number,left:number,right:number){
  const prints=new T.Group()
  prints.position.set(left+.014,y,-2.81)
  prints.rotation.y=Math.PI/2
  posters(prints,0,0)
  g.add(prints)
  const x=left+1.066
  const wood=reclaimed(2)
  box(g,[x,y+.179,-4.89],[2.06,.358,1.55],wood)
  box(g,[x,y+.447,-4.89],[2.03,.178,1.52],'#c5b796')
  for(const z of [-5.26,-4.54]) box(g,[left+.309,y+.6,z],[.413,.122,.61],'#b9ae91')
  const cover=quilt(g,x,y+.551,3,true)
  cover.position.set(x+.234,y+.547,-4.89)
  cover.rotation.order='YXZ'
  cover.rotation.y=Math.PI/2
  cover.scale.set(2.1,1.36,1)
  box(g,[right-.247,y+.391,-3.19],[.47,.782,1.53],wood)
  set(g,right-.249,y+.782,-3.44,1)
  paperbacks(g,right-.249,y+.783,-2.91,5)
  box(g,[left+.225,y+.4,-3.04],[.43,.8,1.296],wood)
  cooker(g,left+.219,y+.8,-3.26)
  const fan=wallFan()
  fan.position.set(left+.035,y+1.81,-4.81)
  fan.rotation.y=Math.PI/2
  g.add(fan)
  rod(g,[left+.02,y+2.019,-4.06],[right,y+2.019,-4.06],.013,'#6e5633')
  for(let i=0;i<16;i++)
    box(g,[left+.08+i*.064,y+1.182,-4.061],[.075,1.68,.021],i%2?'#8b7463':'#97846c').rotation.y=i%2?.51:-.51
}
