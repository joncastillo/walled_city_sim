import * as T from 'three'
import { box,light,rod,glow,random } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { back,front,partition,gap,joined,furnishings } from './home-plan'

export function home(group:T.Group,scene:T.Scene) {
  const plaster=worn('plaster',58)
  const timber='#71472b',frame='#552617'
  function wall(a:number,b:number,z:number){
    box(group,[(a+b)/2,1.55,z],[b-a,3.1,.14],plaster)
  }
  wall(-2,-.65,front)
  wall(.65,2,front)
  wall(-2,2,back)
  for(const s of [-1,1]){
    box(group,[s*2,1.55,(front+back)/2],[.14,3.1,back-front],plaster)
    box(group,[s*.671,1.13,front],[.09,2.26,.23],frame)
  }
  box(group,[0,2.69,front],[1.32,.86,.14],plaster)
  box(group,[1.29,1.1,front-.14],[1.23,2.2,.08],'#9b2c18')
  for(const x of [.997,1.58])for(const y of [.58,1.61])
    box(group,[x,y,front-.2],[.5,.91,.05],'#761f12')
  rod(group,[1.76,1,front-.17],[1.76,1,front-.33],.048,'#ddae58')
  const floor=worn('tile',32)
  floor.map!.repeat.y=2
  box(group,[0,-.055,(front+back)/2],[4,.1,back-front],floor)
  box(group,[0,3.14,(front+back)/2],[4,.1,back-front],frame)
  if(joined){
    wall(-2,gap.left,partition)
    wall(gap.right,2,partition)
    box(group,[-.9,2.58,partition],[1.04,1.04,.14],plaster)
    const r=random(74)
    for(const x of [gap.left,gap.right])for(let i=0;i<18;i++)
      box(group,[x,i*.115+.057,partition],[r()*.087,.103,.15],i%3?'#8a5538':'#c6af94')
  }else wall(-2,2,partition)

  for(const [a,b,c,d] of furnishings) {
    const x=(a+b)/2,z=(c+d)/2
    if(a>.9) {
      box(group,[x,.78,z],[b-a,.07,d-c],timber)
      for(const u of [a+.08,b-.08])for(const v of [c+.08,d-.08])
        box(group,[u,.37,v],[.075,.74,.075],frame)
      for(let i=0;i<3;i++)rod(group,[x,.82,z-.37+i*.35],[x,.894,z-.37+i*.35],.123,'#bdb68a')
    }else {
      box(group,[x,.22,z],[b-a,.38,d-c],timber)
      box(group,[x,.45,z],[b-a,.12,d-c],'#aeb8a0')
      box(group,[x,.535,c+.22],[b-a-.12,.1,.31],'#ece0be')
      box(group,[x,.55,z+.21],[b-a,.085,.48],'#873a28')
    }
  }
  for(const z of [front+1.4,back-1.44]){
    rod(group,[0,3.1,z],[0,2.36,z],.01,frame)
    rod(group,[0,2.35,z],[0,2.41,z],.137,glow('#fff2ba',2))
    light(scene,[0,2.18,z],'#ffd39e',4,3.75)
  }
}
