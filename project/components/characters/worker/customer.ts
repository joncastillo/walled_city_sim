import { describe, onlyBody } from '../../../../engine/entities'
import * as T from 'three'
import { batch, rod } from '../../../../engine/objects'
import { profile } from '../profile'
import { setRoller } from '../../props/hair-curler'
import { ownHeads, person } from '../people'
import { oval } from './face'
import { canvasMap } from '../../../materials/canvas-map'

// Extra rings between each pair, so the cloth is fine enough to drape.
type Ring=[number,number,number,number?]
function fine(rings:Ring[],n=4){
  const out:[number,number,number,number][]=[]
  for(let j=0;j+1<rings.length;j++){
    const [a,b]=[rings[j],rings[j+1]]
    for(let k=0;k<n;k++) out.push([0,1,2,3].map(c=>(a[c]??0)+((b[c]??0)-(a[c]??0))*k/n) as [number,number,number,number])
  }
  const [y,w,d,z=0]=rings[rings.length-1]
  out.push([y,w,d,z])
  return out
}
// A striped towel round the back and shoulders, open at the front, over the cape.
function shoulderTowel(){
  const map=canvasMap(256,64,c=>{
    c.fillStyle='#e4dfce'
    c.fillRect(0,0,256,64)
    c.fillStyle='#6c8cbb'
    for(const x of [14,62,70,128,178,186,232])c.fillRect(x,0,x%7?6:22,64)
  })
  const rings=fine([[1.17,.097,.098,0],[1.138,.188,.114,0],[1.085,.227,.15,0],[.98,.24,.19,-.016],[.9,.248,.212,-.038]])
  const sides=72, points:number[]=[], uv:number[]=[], faces:number[]=[]
  for(const [j,[y,w,d,z]] of rings.entries()){
    for(let i=0;i<=sides;i++){
      const a=Math.PI*(-.2+1.4*i/sides), fold=1+.025*Math.sin(17*a+j)*Math.min(1,j/8)
      points.push(w*Math.cos(a)*fold,y+.008*Math.sin(9*a)*(j===rings.length-1?1:0),z+d*Math.sin(a)*fold)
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

// A shoulder, elbow and wrist in the customer's space.
export type ClothArm=[T.Vector3,T.Vector3,T.Vector3]

// Push cloth that an arm would pierce out over it, tenting a little around it. Rays run level from the spine.
function drapeOver(geometry:T.BufferGeometry,balls:{at:T.Vector3,r:number}[],over:number){
  const at=geometry.getAttribute('position') as T.BufferAttribute
  for(let i=0;i<at.count;i++){
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i)+.03
    const out=Math.hypot(x,z)||1, ux=x/out, uz=z/out
    let gain=0
    for(const {at:q,r} of balls){
      const qx=q.x, qz=q.z+.03, along=qx*ux+qz*uz
      if(along+r+over-out<=gain) continue
      // Cloth hangs further below an arm than it climbs above it.
      const dy=(q.y-y)*(q.y>y?.5:1.15)
      const off=Math.hypot(qx-along*ux,qz-along*uz,dy)
      const weight=1-T.MathUtils.smoothstep(off,r*.9,r*3.2)
      gain=Math.max(gain,(along+r+over-out)*weight)
    }
    // A layer on top keeps further off where the cloth is pulled hard, or the one under shows through it.
    if(over>.01&&gain>0) gain+=Math.min(.025,gain*.5)
    if(gain>0) at.setXYZ(i,x+ux*gain,y,z-.03+uz*gain)
  }
}

// Seated silhouette under a cape, with feet on a 22 cm footplate.
// face: another customer's (components/characters/faces), for the second salon.
export function customer(face?:string){
  const model=new T.Group()
  const self=person('customer', { face }, face ? undefined : ownHeads.customer)
  const {head:neck,chin}=self.bones
  const cloth='#b68c8a'
  for(const s of [-1,1]){
    rod(model,[s*.09,.669,-.277],[s*.09,.286,-.389],.061,'#3e3536')
    oval(model,[s*.09,.268,-.419],[.064,.047,.103],'#392420')
  }
  batch(model,true)
  // The cape, collar and towel are one soft body, so it can breathe, shrug and settle.
  const body=new T.Group()
  profile(body,cloth,fine([
    [1.16,.082,.083],[1.124,.178,.101],[1.079,.213,.134],
    [.958,.223,.172,-.016],[.819,.235,.223,-.055],
    [.76,.23,.284,-.095],[.692,.225,.278,-.122],
    [.538,.211,.164,-.274],[.498,.201,.124,-.322],
  ]),.048,72)
  profile(body,'#d2ceb4',fine([
    [1.18,.084,.087],[1.156,.118,.1],[1.126,.192,.11],[1.08,.221,.15],
  ]),.025,48)
  batch(body,true)
  body.add(shoulderTowel())
  model.add(body)
  const cloths: {geometry:T.BufferGeometry, rest:Float32Array}[] = []
  body.traverse(o=>{
    if(o instanceof T.Mesh){
      // Rewritten as the customer moves, so the low tiers must not free its arrays.
      o.geometry.userData.live=true
      cloths.push({geometry:o.geometry,rest:Float32Array.from(o.geometry.getAttribute('position').array)})
    }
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
  // A point on the hair in the head bone's space, looking out along (x, y - .1, z) from the skull.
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
  // Each roller lies flat to the head where it is wound, its root hair running down to the scalp.
  // across: from the middle parting over to the side. back: from the crown down toward the nape.
  function roller(across:number,back:number,sideways:boolean,colour:string){
    const s=Math.sin(across), c=Math.cos(across)
    const out=new T.Vector3(s,c*Math.cos(back),c*Math.sin(back))
    // Its axis runs down over the side of the head, or from front to back above the ear.
    const axis=sideways ? new T.Vector3(c,-s*Math.cos(back),-s*Math.sin(back)) : new T.Vector3(0,-Math.sin(back),Math.cos(back))
    const at=seat(out.x,out.y+.1,out.z)
    const way=at.clone().sub(skull).normalize()
    const up=way.clone().addScaledVector(axis,-way.dot(axis)).normalize()
    const one=setRoller(colour,.042,.0162,.019)
    one.position.copy(at).addScaledVector(way,.006)
    one.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,up,axis.clone().cross(up)))
    return one
  }
  const red='#792a21', buff='#837360', degrees=Math.PI/180
  // The whole head is set (study-9): a row from the brow over the crown to the nape, a column each side of it,
  // and two rollers lying along the head above each ear.
  for(const [i,back] of [-34,-11,12,35,58,82].entries()) curlers.add(roller(0,back*degrees,true,i%3?red:buff))
  // The one the barber winds in the salon (salon-day.ts) is kept apart, so it can be hidden until it is wound.
  let last!:T.Group
  for(const side of [-1,1]){
    for(const [i,back] of [-25,6,37,67].entries()){
      const one=roller(side*37*degrees,back*degrees,true,(i+side+3)%3?red:buff)
      if(side===1&&i===1) last=one
      else curlers.add(one)
    }
    for(const [i,back] of [-13,70].entries()) curlers.add(roller(side*66*degrees,back*degrees,false,i?red:buff))
  }
  batch(curlers,true)
  neck.add(curlers,last)
  // Only the head and neck are modelled. Lift them onto the collar.
  self.model.updateMatrixWorld(true)
  const at=chin.getWorldPosition(new T.Vector3())
  self.model.position.set(0,1.195-at.y,-.1-at.z)
  onlyBody(self.model)
  describe(model, 'person', 'customer', ['study-9'])
  model.add(self.model)
  const headRest = self.model.position.clone()
  const balls: {at:T.Vector3,r:number}[] = []
  // Call after pose() and after the arms are placed.
  function drape(arms:ClothArm[]){
    let n=0
    const ball=(a:T.Vector3,b:T.Vector3,k:number,r:number)=>{
      balls[n]??={at:new T.Vector3(),r:0}
      balls[n].at.lerpVectors(a,b,k)
      balls[n++].r=r
    }
    for(const [shoulder,elbow,wrist] of arms){
      for(let i=0;i<=8;i++) ball(shoulder,elbow,i/8,.05)
      // Stop short of the wrist, where the hand comes out.
      for(let i=1;i<=10;i++) ball(elbow,wrist,i*.084,.05-.016*i/10)
    }
    balls.length=n
    for(const [i,{geometry}] of cloths.entries()){
      // The towel lies on top of the cape.
      drapeOver(geometry,balls,i===cloths.length-1?.014:.004)
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
    }
  }
  // Turn the head and move the cape. Angles in radians: pitch up, yaw to the client's left, roll.
  // Lift, sway and lean are metres at the shoulders, fading to nothing at the lap.
  // Where the shoulders have got to, so the arms can go with them.
  const shoulders = {lift:0, sway:0, lean:0, twist:0}
  function pose({pitch=-.05, yaw=0, roll=0, breath=0, lift=0, sway=0, lean=0, twist=0, knees=0}: ClientPose){
    Object.assign(shoulders, {lift:lift+.003*breath, sway, lean, twist})
    for(const {geometry,rest} of cloths){
      const at=geometry.getAttribute('position') as T.BufferAttribute
      for(let i=0;i<at.count;i++){
        const x=rest[i*3], y=rest[i*3+1], z=rest[i*3+2]
        const w=T.MathUtils.smoothstep(y,.72,1.15)
        // The chest fills most, a little below the shoulders.
        const chest=Math.max(0,1-Math.abs(y-.98)/.22)
        const wide=x*(1+.012*breath*chest), deep=z-.006*breath*chest*(z<0?1:0), cos=Math.cos(twist*w), sin=Math.sin(twist*w)
      // The knees shift under the lap of the cape.
      const lap=1-T.MathUtils.smoothstep(y,.52,.82)
      at.setXYZ(i, wide*cos+deep*sin+sway*w+knees*lap, y+(lift+.003*breath)*w, deep*cos-wide*sin+lean*w)
      }
      at.needsUpdate=true
    }
    // A head bowed low also glides forward and up, or the chin would sink into the collar.
    const bowed=Math.max(0,-.05-pitch)
    self.model.position.set(headRest.x+sway, headRest.y+lift+.003*breath+.075*bowed, headRest.z+lean-.11*bowed)
    // The neck takes part of every turn, as a real one does.
    self.bones.neck.rotation.set(pitch*.3, yaw*.3+twist*.6, roll*.3)
    neck.rotation.set(pitch*.7, yaw*.7+twist*.4, roll*.7)
  }
  const visitor = new T.Vector3()
  let attention = 0, turned = 0
  return {model,person:self,pose,drape,shoulders,lastRoller:last,portrait:new T.Vector3(-.49,.08,.45),update(t:number,dt:number,mei:T.Vector3){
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
export type ClientPose = {pitch?:number, yaw?:number, roll?:number, breath?:number, lift?:number, sway?:number, lean?:number, twist?:number, knees?:number}
