import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire, type XYZ } from '../../../engine/objects'

const skin='#db9160', hair='#211b1b', red='#bf3022', blue='#303d48', canvas='#d5912d'
function joint(parent:T.Group,...pos:XYZ) {
  const g=new T.Group()
  parent.add(g)
  g.position.set(...pos)
  return g
}
function oval(g:T.Group,pos:XYZ,size:XYZ,color:string) {
  const m=new T.Mesh(new T.SphereGeometry(1,20,16),paint(color))
  m.position.set(...pos)
  m.scale.set(...size)
  g.add(m)
  return m
}
function rounded(g:T.Group,pos:XYZ,size:XYZ,r:number,color:string) {
  const m=new T.Mesh(new RoundedBoxGeometry(...size,3,r),paint(color))
  g.add(m)
  m.position.set(...pos)
  return m
}

function headOf(body:T.Group) {
  const head=joint(body,0,.535,0)
  oval(head,[0,0,-.013],[.135,.158,.134],skin)
  oval(head,[0,.04,.018],[.15,.166,.153],hair)
  oval(head,[0,-.03,.074],[.14,.13,.097],hair)
  oval(head,[0,-.028,-.145],[.016,.014,.012],skin)
  wire(head,[[-.021,-.067,-.132],[0,-.071,-.133],[.021,-.067,-.132]],.003,'#823f31')
  const eyes=[],tails=[]
  for(const s of [-1,1]) {
    oval(head,[s*.13,-.022,0],[.021,.034,.02],skin)
    eyes.push(oval(head,[s*.052,-.006,-.137],[.012,.014,.007],hair))
    oval(head,[s*.052,.025,-.137],[.025,.004,.005],hair)
    oval(head,[s*.058,.103,-.096],[.088,.061,.061],hair).rotation.z=s*.35
    const tail=joint(head,s*.124,-.037,.087)
    oval(tail,[0,0,0],[.036,.032,.034],red)
    oval(tail,[s*.032,-.072,.017],[.043,.086,.04],hair).rotation.z=s*.38
    tails.push(tail)
  }
  return {head,eyes,tails}
}
function bag(g:T.Group) {
  rounded(g,[0,.232,.121],[.284,.31,.139],.048,canvas)
  rounded(g,[0,.16,.194],[.244,.127,.059],.024,'#a45822')
  rounded(g,[0,.297,.191],[.277,.145,.042],.019,'#efb444')
  wire(g,[[-.055,.37,.11],[-.04,.42,.098],[.04,.42,.098],[.055,.37,.11]],.013,'#603620')
  for(const s of [-1,1]) {
    wire(g,[[s*.12,.095,.08],[s*.126,.21,-.078],[s*.112,.385,-.043],[s*.104,.4,.08]],.018,'#61351c')
    box(g,[s*.084,.209,.221],[.032,.136,.014],'#69381d')
    box(g,[s*.084,.21,.231],[.04,.022,.008],'#e6bc75')
  }
  box(g,[0,.31,.214],[.078,.038,.006],'#eee1bb')
  for(let i=-1;i<2;i++) box(g,[i*.018,.31,.218],[.011,.015,.002],'#594f45')
}

// Local forward is -Z. Pivots are in metres relative to the hips.
export function mei() {
  const model=new T.Group(), body=joint(model,0,.62,0)
  const {head,eyes,tails}=headOf(body)
  rod(body,[0,.35,0],[0,.46,0],.056,skin)
  rounded(body,[0,.19,0],[.3,.394,.19],.087,red)
  rounded(body,[0,.012,0],[.29,.155,.2],.065,blue)
  bag(body)
  const limbs=[-1,1].map(s=>{
    const arm=joint(body,s*.162,.324,0)
    arm.rotation.z=s*.105
    oval(arm,[0,-.058,0],[.067,.107,.075],red)
    rod(arm,[0,-.12,0],[0,-.335,-.035],.039,skin)
    oval(arm,[0,-.351,-.044],[.043,.065,.039],skin)
    const hip=joint(body,s*.084,0,0)
    rod(hip,[0,0,0],[0,-.188,0],.081,blue,18)
    rod(hip,[0,-.185,0],[0,-.273,0],.054,skin)
    const knee=joint(hip,0,-.266,0)
    oval(knee,[0,-.026,0],[.054,.075,.054],skin)
    rod(knee,[0,-.016,0],[0,-.245,0],.044,skin)
    rod(knee,[0,-.18,0],[0,-.286,0],.047,'#eee1bb')
    rounded(knee,[0,-.286,-.033],[.116,.093,.205],.04,red)
    rounded(knee,[0,-.333,-.033],[.12,.032,.21],.014,'#d3c6a3')
    return {s,arm,hip,knee}
  })
  let phase=0,weight=0
  function animate(time:number,dt:number,speed:number) {
    weight=T.MathUtils.damp(weight,Math.min(1,speed),14,dt)
    phase+=speed*dt*6
    body.position.y=.62+.026*Math.abs(Math.sin(phase))*weight+.003*Math.sin(time*3)
    head.rotation.y=.1*Math.sin(time*1.4)
    eyes.forEach(e=>e.scale.y=time%3.6<.106?.002:.014)
    tails.forEach(t=>t.rotation.x=.27*Math.cos(phase*2)*weight)
    for(const {s,arm,hip,knee} of limbs) {
      const stride=s*Math.sin(phase)*weight
      hip.rotation.x=.59*stride+.1*weight
      knee.rotation.x=-.78*Math.max(0,s*Math.cos(phase))*weight-.06
      arm.rotation.x=-.52*stride+.04
    }
  }
  return {model,animate}
}
