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
  batch(model,true)
  // The cape, collar and towel are one soft body, so it can breathe, shrug and settle.
  const body=new T.Group()
  profile(body,cloth,[
    [1.16,.082,.083],[1.124,.178,.101],[1.079,.213,.134],
    [.958,.223,.172,-.016],[.819,.235,.223,-.055],
    [.76,.23,.284,-.095],[.692,.225,.278,-.122],
    [.538,.211,.164,-.274],[.498,.201,.124,-.322],
  ],.048,32)
  profile(body,'#d2ceb4',[
    [1.18,.084,.087],[1.156,.118,.1],[1.126,.192,.11],[1.08,.221,.15],
  ],.025)
  batch(body,true)
  body.add(shoulderTowel())
  model.add(body)
  const cloths: {geometry:T.BufferGeometry, rest:Float32Array}[] = []
  body.traverse(o=>{
    if(o instanceof T.Mesh) cloths.push({geometry:o.geometry,rest:Float32Array.from(o.geometry.getAttribute('position').array)})
  })
  // Each roller sits on the hair itself: found by looking out from the middle of the skull.
  self.model.updateMatrixWorld(true)
  const skull=chin.position.clone().add(new T.Vector3(0,.1,.07))
  const hair: T.Vector3[] = []
  self.model.traverse(o=>{
    if(!(o instanceof T.SkinnedMesh) || !/Head|Strands/.test(o.name)) return
    for(let i=0;i<o.geometry.getAttribute('position').count;i+=3){
      const at=neck.worldToLocal(o.localToWorld(o.getVertexPosition(i,new T.Vector3()))).sub(skull)
      hair.push(at)
    }
  })
  function seat(x:number,y:number,z:number){
    const way=new T.Vector3(x,y-.1,z).normalize()
    let reach=0
    for(const at of hair){
      const along=at.dot(way)
      if(along>reach && along*along>.975*at.lengthSq()) reach=along
    }
    return way.multiplyScalar((reach||.11)+.008).add(skull)
  }
  const curlers=new T.Group()
  function roller(x:number,y:number,z:number,dx:number,dz:number,size:number,colour:string){
    const at=seat(x,y,z)
    rod(curlers,[at.x-dx,at.y,at.z-dz],[at.x+dx,at.y,at.z+dz],size,colour,9)
    rod(curlers,[at.x-.68*dx,at.y,at.z-.68*dz],[at.x+.68*dx,at.y,at.z+.68*dz],size+.002,'#30211e',9)
  }
  for(let row=0;row<2;row++){
    for(let i=0;i<6;i++){
      const a=(i-2.5)*.72
      roller(.089*Math.sin(a),.14+row*.056,.092*Math.cos(a),.022*Math.cos(a),-.022*Math.sin(a),.019,(i+row)%3?'#792a21':'#837360')
    }
  }
  // Rows over the crown, so the whole head is set (study-9).
  for(const [z,y] of [[-.045,.25],[.012,.25],[.065,.23]]){
    for(const x of [-.05,0,.05]) roller(x,y-Math.abs(x)*.25,z,.021,0,.018,x?'#792a21':'#837360')
  }
  batch(curlers,true)
  neck.add(curlers)
  // Only the head and neck are modelled. Lift them onto the collar.
  self.model.updateMatrixWorld(true)
  const at=chin.getWorldPosition(new T.Vector3())
  self.model.position.set(0,1.195-at.y,-.1-at.z)
  delete self.model.userData.entity
  delete self.model.userData.live
  describe(model, 'person', 'customer', ['study-9'])
  model.add(self.model)
  const headRest = self.model.position.clone()
  // Turn the head and move the cape. Angles in radians: pitch up, yaw to the client's left, roll.
  // Lift, sway and lean are metres at the shoulders, fading to nothing at the lap.
  function pose({pitch=-.05, yaw=0, roll=0, breath=0, lift=0, sway=0, lean=0}: ClientPose){
    for(const {geometry,rest} of cloths){
      const at=geometry.getAttribute('position') as T.BufferAttribute
      for(let i=0;i<at.count;i++){
        const x=rest[i*3], y=rest[i*3+1], z=rest[i*3+2]
        const w=T.MathUtils.smoothstep(y,.72,1.15)
        // The chest fills most, a little below the shoulders.
        const chest=Math.max(0,1-Math.abs(y-.98)/.22)
        at.setXYZ(i, x*(1+.012*breath*chest)+sway*w, y+(lift+.003*breath)*w, z-.006*breath*chest*(z<0?1:0)+lean*w)
      }
      at.needsUpdate=true
      geometry.computeBoundingSphere()
    }
    // A head bowed low also glides forward and up, or the chin would sink into the collar.
    const bowed=Math.max(0,-.05-pitch)
    self.model.position.set(headRest.x+sway, headRest.y+lift+.003*breath+.075*bowed, headRest.z+lean-.11*bowed)
    // The neck takes part of every turn, as a real one does.
    self.bones.neck.rotation.set(pitch*.3, yaw*.3, roll*.3)
    neck.rotation.set(pitch*.7, yaw*.7, roll*.7)
  }
  const visitor = new T.Vector3()
  let attention = 0, turned = 0
  return {model,person:self,pose,portrait:new T.Vector3(-.49,.08,.45),update(t:number,dt:number,mei:T.Vector3){
    // Mostly still, with a slow glance to either side now and then.
    const glance=Math.sin(t*.23)**9+Math.sin(t*.31+2)**11
    attention = T.MathUtils.damp(attention, self.talking ? 1 : 0, 5, dt)
    model.worldToLocal(visitor.copy(mei))
    const turn = self.talking || (visitor.lengthSq() < 3.24 && visitor.z < .2)
      ? T.MathUtils.clamp(Math.atan2(-visitor.x,-visitor.z),-.79,.79) : .34*glance
    turned = T.MathUtils.damp(turned,turn,3,dt)
    pose({pitch:-.05+.03*Math.sin(t*.4)+.05*glance + attention*(.08 + .032*Math.sin(t*4)), yaw:turned, breath:Math.sin(t*1.4)})
    self.update(t,dt)
  }}
}
export type ClientPose = {pitch?:number, yaw?:number, roll?:number, breath?:number, lift?:number, sway?:number, lean?:number}
