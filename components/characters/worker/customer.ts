import { describe } from '../../../engine/entities'
import * as T from 'three'
import { batch, rod } from '../../../engine/objects'
import { profile } from '../profile'
import { person } from '../people'
import { oval } from './face'
import { canvasMap } from '../../../materials/canvas-map'

// A striped towel round the back and shoulders, open at the front, over the cape.
function shoulderTowel(){
  const map=canvasMap(256,64,c=>{
    c.fillStyle='#e4dfce'
    c.fillRect(0,0,256,64)
    c.fillStyle='#6c8cbb'
    for(const x of [14,62,70,128,178,186,232])c.fillRect(x,0,x%7?6:22,64)
  })
  const rings=[[1.17,.097,.098,0],[1.138,.188,.114,0],[1.085,.227,.15,0],[.98,.24,.19,-.016],[.9,.248,.212,-.038]]
  const sides=32, points:number[]=[], uv:number[]=[], faces:number[]=[]
  for(const [j,[y,w,d,z]] of rings.entries()){
    for(let i=0;i<=sides;i++){
      const a=Math.PI*(-.2+1.4*i/sides), fold=1+.025*Math.sin(17*a+j)*Math.min(1,j/2)
      points.push(w*Math.cos(a)*fold,y+.008*Math.sin(9*a)*(j===4?1:0),z+d*Math.sin(a)*fold)
      uv.push(i/sides,1-j/(rings.length-1))
      if(i&&j){
        const p=j*(sides+1)+i, up=p-sides-1
        faces.push(up-1,up,p-1,p-1,up,p)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide}))
}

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
  model.add(shoulderTowel())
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
  // Rows over the crown, so the whole head is set (study-9).
  for(const [z,y] of [[-.04,.232],[.012,.24],[.064,.222]]){
    for(const x of [-.05,0,.05]){
      rod(curlers,[x-.022,y-Math.abs(x)*.25,z],[x+.022,y-Math.abs(x)*.25,z],.021,x?'#792a21':'#837360',9)
    }
  }
  batch(curlers,true)
  curlers.position.copy(chin.position).setZ(.012)
  neck.add(curlers)
  // Only the head and neck are modelled. Lift them onto the collar.
  self.model.updateMatrixWorld(true)
  const at=chin.getWorldPosition(new T.Vector3())
  self.model.position.set(0,1.195-at.y,-.1-at.z)
  delete self.model.userData.entity
  delete self.model.userData.live
  describe(model, 'person', 'customer', ['study-9'])
  model.add(self.model)
  const visitor = new T.Vector3()
  let attention = 0
  return {model,person:self,portrait:new T.Vector3(-.49,.08,.45),update(t:number,dt:number,mei:T.Vector3){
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
