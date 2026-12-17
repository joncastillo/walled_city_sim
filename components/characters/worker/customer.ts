import * as T from 'three'
import { batch, rod } from '../../../engine/objects'
import { profile } from '../profile'
import { face, oval } from './face'

// Seated silhouette under a cape, with feet on a 22 cm footplate.
export function customer(){
  const model=new T.Group()
  const skin='#bc8564'
  const {head,eyes}=face(skin,false)
  const cloth='#b68c8a'
  for(const s of [-1,1]){
    rod(model,[s*.09,.669,-.277],[s*.09,.286,-.389],.061,'#3e3536')
    oval(model,[s*.09,.268,-.419],[.064,.047,.103],'#392420')
  }
  profile(model,cloth,[
    [1.16,.082,.083],[1.124,.178,.101],[1.079,.213,.134],
    [.958,.223,.172,-.016],[.819,.235,.223,-.055],
    [.76,.23,.284,-.095],[.692,.225,.278,-.122],
    [.538,.211,.164,-.274],[.498,.201,.124,-.322],
  ],.048,32)
  profile(model,'#d2ceb4',[
    [1.18,.084,.087],[1.156,.118,.1],[1.126,.192,.11],[1.08,.221,.15],
  ],.025)
  rod(model,[0,1.117,0],[0,1.239,0],.056,skin)
  batch(model,true)
  const curlers=new T.Group()
  for(let row=0;row<2;row++){
    for(let i=0;i<6;i++){
      const a=(i-2.5)*.72
      const x=.089*Math.sin(a), z=.092*Math.cos(a)
      const y=.126+row*.054
      const dx=.025*Math.cos(a),dz=-.025*Math.sin(a)
      rod(curlers,[x-dx,y,z-dz],[x+dx,y,z+dz],.023,(i+row)%3?'#792a21':'#837360',9)
      rod(curlers,[x-.68*dx,y,z-.68*dz],[x+.68*dx,y,z+.68*dz],.025,'#30211e',9)
    }
  }
  batch(curlers,true)
  head.add(curlers)
  head.position.set(0,1.189,-.009)
  model.add(head)
  return {model,update(t:number){
    head.rotation.x=-.076+.026*Math.sin(t*.81)
    head.rotation.y=.062*Math.sin(t*.65)
    for(const eye of eyes)eye.scale.y=.004*(1-.97*Math.max(0,Math.sin(t*1.66))**250)
  }}
}
