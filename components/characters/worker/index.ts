import * as T from 'three'
import { profile } from '../profile'
import { batch, box, rod } from '../../../engine/objects'
import { person } from '../people'
import { oval } from './face'

// Local feet at zero, facing -Z. Seated version fits a 55 cm stool.
export function worker(seated:boolean){
  const model=new T.Group()
  const skin=seated ? '#ad7554' : '#b87c57'
  const shirt=seated ? '#566f68' : '#ddd1b9'
  const pants=seated ? '#342f38' : '#302e2b'
  const hips=seated ? .606 : .906
  const body=new T.Group()


  profile(body,pants,[[.09,.143,.108],[.042,.158,.122],[-.049,.151,.107],[-.075,.108,.068]],.015)
  profile(body,shirt,[
    [.56,.063,.065],[.514,.194,.096],[.457,.195,.112],
    [.379,.169,.126,-.013],[.242,.15,.113],[.136,.154,.118],
    [.108,.161,.124],[.081,.143,.106],
  ],.032)
  profile(body,pants,[[.103,.146,.112],[.069,.145,.112]])
  for(const s of [-1,1]){
    box(body,[s*.05,.51,-.085],[.066,.094,.014],shirt).rotation.z=-s*.55
    const leg=new T.Group()
    leg.position.x=s*.09
    model.add(leg)
    if(seated) rod(leg,[0,hips,0],[0,.538,-.286],.078,pants)
    const h=seated ? .555 : hips
    const offset=seated ? -.282 : s*.047
    profile(leg,pants,[[h,.079,.084,offset],[.49,.071,.075,offset],
      [.454,.066,.073,offset-.01],[.28,.063,.062,offset],[.108,.062,.064,offset],
      [.083,.067,.068,offset]],.028,14)
    oval(leg,[0,.053,offset-.047],[.068,.053,.128],'#282421')
  }
  for(let i=0;i<4;i++)oval(body,[0,.16+i*.091,-.121],[.005,.005,.005],'#c6b590')
  batch(model,true)
  batch(body,true)
  body.position.y=hips
  model.add(body)
  const self=person(seated ? 'keeper' : 'barber')
  const {head}=self
  head.position.set(0,.618,-.012)
  body.add(head)
  const arms=[-1,1].map(s=>{
    const arm=new T.Group()
    arm.position.set(s*.194,.46,0)
    body.add(arm)
    const elbow=seated ? -.11 : -.212
    const elbowY=seated ? -.225 : -.151
    oval(arm,[0,-.078,elbow*.34],[.069,.145,.074],shirt).rotation.x=.52
    rod(arm,[0,-.137,elbow*.53],[0,-.177,elbow*.72],.073,shirt)
    rod(arm,[0,-.162,elbow*.62],[0,elbowY,elbow],.045,skin)
    const forearm=new T.Group()

    rod(forearm,[0,0,0],[-s*.104,0,-.232],.031,skin)
    oval(forearm,[-s*.121,0,-.268],[.038,.025,.058],skin).rotation.y=s*.39
    oval(forearm,[-s*.146,.015,-.258],[.012,.012,.031],skin).rotation.y=s*.55
    if(seated && s===-1){
      const slip=new T.Group()
      slip.position.set(.146,.008,-.303)
      slip.rotation.x=.39
      forearm.add(slip)
      box(slip,[0,0,0],[.088,.002,.139],'#e1ce9d')
      for(let j=0;j<5;j++)box(slip,[0,.0015,.041-j*.018],[.072,.001,.002],'#70594a')
    }
    if(!seated && s===1){
      box(forearm,[-.177,.014,-.266],[.154,.008,.012],'#382c23')
      for(let j=0;j<16;j++)rod(forearm,[-.247+j*.005,.014,-.268],[-.247+j*.005,.014,-.294],.0015,'#382c23',4)
    }
    batch(forearm,true)
    forearm.position.set(0,elbowY,elbow)
    arm.add(forearm)
    return forearm
  })
  const local=new T.Vector3()
  let attending=false
  function update(t:number,dt:number,target:T.Vector3){
    model.worldToLocal(local.copy(target))
    const looks=self.talking || attending || (local.lengthSq()<2.8**2 && local.z<.17)
    const turn=looks ? T.MathUtils.clamp(Math.atan2(-local.x,-local.z),attending ? -1.9 : -1,attending ? 1.9 : 1) : 0
    head.rotation.y=T.MathUtils.damp(head.rotation.y,turn-body.rotation.y,5,dt)
    head.rotation.x=T.MathUtils.damp(head.rotation.x,looks ? -.12 : -.33,4,dt)
    body.rotation.y=T.MathUtils.damp(body.rotation.y,attending ? turn*.42 : 0,4,dt)
    body.rotation.x=-.115+.009*Math.sin(2.3*t)
    self.update(t,dt)
    const pace=seated ? 1.7 : 2.6
    arms.forEach((arm,i)=>{
      arm.rotation.x=(seated ? .62 : .76)+.086*Math.sin(t*pace+i)
      arm.rotation.y=.11*Math.sin(t*pace*.65+i)
    })
  }
  return {model,update,person:self,attend(on:boolean){attending=on}}
}
