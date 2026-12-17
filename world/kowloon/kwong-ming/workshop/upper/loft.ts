import * as T from 'three'
import { box,light,rod,random } from '../../../../../engine/objects'
import { extension,homeY,loftY } from './plan'
import { shaft } from './loft-plan'

export function loft(g:T.Group,scene:T.Scene,slab:T.Material) {
  const [a,b,c,d]=extension
  const {right,bottom,top}=shaft
  const h=loftY-homeY
  function piece(l:number,r:number,start:number,end:number) {
    box(g,[(l+r)/2,loftY-.14,(start+end)/2],[r-l,.28,end-start],slab)
  }
  piece(right,b,c,d)
  piece(a,right,c,bottom)
  piece(a,right,top,d)
  const rng=random(901)
  for(let i=0;i<14;i++) {
    const z=bottom+(top-bottom)*(i+.5)/14
    box(g,[right-.012,loftY-.14,z],[.025+.082*rng(),.17+.09*rng(),.064],slab).rotation.z=rng()*.32
  }
  const wood='#755437'
  for (const x of [a+.077,right-.077]) {
    const rail=box(g,[x,homeY+h/2,(bottom+top)/2],[.058,Math.hypot(h,top-bottom),.061],wood)
    rail.rotation.x=Math.atan2(top-bottom,h)
    rod(g,[x,loftY-.08,top],[x,loftY+.78,top],.021,wood)
  }
  for(let i=1;i<=10;i++) {
    const t=i/10
    box(g,[(a+right)/2,homeY+t*h-.016,bottom+t*(top-bottom)],[.62,.036,.09],i%3?wood:'#957459')
  }
  box(g,[-11.071,loftY+.858,-5.1],[.365,1.716,1.04],'#61402d')
  for(const z of [-5.36,-4.84]) {
    box(g,[-11.26,loftY+.89,z],[.02,1.58,.489],'#805d42')
    rod(g,[-11.28,loftY+.81,z],[-11.28,loftY+.98,z],.012,'#aa8847')
  }
  light(scene,[-11.58,loftY+1.97,-3.69],'#ffd7a0',3.5,3)
}
