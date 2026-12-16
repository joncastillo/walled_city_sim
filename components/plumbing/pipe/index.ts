import * as T from 'three'
import { rod, box } from '../../../engine/objects'

export function pipe(length=4, radius=.055, color='#58635b') {
  const p=new T.Group()
  const shaft=(a:number,b:number,r:number,c:string)=>rod(p,[0,0,a],[0,0,b],r,c,14)
  shaft(0,length,radius,color)
  for(let z=.24;z<length-.08;z+=1.65) {
    shaft(z-.07,z+.07,radius*1.23,'#47372b')
    shaft(z-.04,z+.04,radius*1.28,color)
    box(p,[0,.09,z],[radius*.5,.18,.04],'#372922')
    for(const x of [-1,1]) box(p,[x*radius*1.24,0,z],[.02,.025,.035],'#937556')
  }
  return p
}
