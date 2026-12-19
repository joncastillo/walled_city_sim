import * as T from 'three'
import { batch, rod } from '../../../engine/objects'
import { profile } from '../profile'
import { person } from '../people'
import { oval } from './face'

// Seated silhouette under a cape, with feet on a 22 cm footplate.
export function customer(){
  const model=new T.Group()
  const self=person('customer')
  const {head:neck,chin}=self.bones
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
  curlers.position.copy(chin.position).setZ(.012)
  neck.add(curlers)
  // Only the head and neck are modelled. Lift them onto the collar.
  self.model.updateMatrixWorld(true)
  const at=chin.getWorldPosition(new T.Vector3())
  self.model.position.set(0,1.195-at.y,-.1-at.z)
  model.add(self.model)
  const visitor = new T.Vector3()
  let attention = 0
  return {model,person:self,portrait:new T.Vector3(-.49,.08,.45),update(t:number,dt:number,mei:T.Vector3){
    self.idle(t, .45)
    // Mostly still, with a slow glance to either side now and then.
    const glance=Math.sin(t*.23)**9+Math.sin(t*.31+2)**11
    attention = T.MathUtils.damp(attention, self.talking ? 1 : 0, 5, dt)
    neck.rotation.x=-.05+.03*Math.sin(t*.4)+.05*glance + attention*(.08 + .032*Math.sin(t*4))
    model.worldToLocal(visitor.copy(mei))
    const turn = self.talking || (visitor.lengthSq() < 3.24 && visitor.z < .2)
      ? T.MathUtils.clamp(Math.atan2(-visitor.x,-visitor.z),-.79,.79) : .34*glance
    neck.rotation.y=T.MathUtils.damp(neck.rotation.y,turn,3,dt)
    self.update(t,dt)
  }}
}
