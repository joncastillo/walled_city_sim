import * as T from 'three'
import { bottleGrip } from './bottle-grip'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0)
const smooth=T.MathUtils.smoothstep
const position=bone=>bone.getWorldPosition(v())

// The thumb has one joint. Measure its tip from the vertices it controls.
function thumbTip(person){
  const thumb=person.bones.thumbR
  const samples=[]
  person.model.updateMatrixWorld(true)
  for(const mesh of person.model.children){
    if(!mesh.isSkinnedMesh)continue
    const index=mesh.skeleton.bones.indexOf(thumb)
    if(index<0)continue
    const {skinIndex,skinWeight}=mesh.geometry.attributes
    for(let i=0;i<skinIndex.count;i++){
      for(let j=0;j<4;j++){
        if(skinIndex.getComponent(i,j)!==index || skinWeight.getComponent(i,j)<.5)continue
        samples.push(thumb.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,v()))))
      }
    }
  }
  samples.sort((a,b)=>b.lengthSq()-a.lengthSq())
  const tip=v(), count=Math.min(8,samples.length)
  for(let i=0;i<count;i++)tip.add(samples[i])
  return count ? tip.multiplyScalar(1/count) : tip
}

// Approach from the character's side of the bottle. The wrist stays a palm's
// length behind the fingers, with the elbow below and behind the wrist.
function grasp(person,base,height,weight,wrap,thumbLocal){
  const b=person.bones, arm=b.armR, elbow=b.elbowR, wrist=b.handR
  if(weight<=0)return
  const shoulder=position(arm), center=base.clone().addScaledVector(up,height)
  const facing=center.clone().sub(shoulder).setY(0).normalize()
  const palm=b.gripR.position.length()
  // Solve to the near side of the bottle with the palm in line with the forearm.
  const a=elbow.position.length(), c=wrist.position.length()+palm
  const right=v(1,0,0).applyQuaternion(b.torso.getWorldQuaternion(new T.Quaternion()))
  const wanted=center.clone().addScaledVector(facing,-.034)
  let upper, lower, inward, tangent
  // Refine which side of the cylinder the palm touches as the elbow swings around it.
  for(let i=0;i<3;i++){
    const axis=wanted.clone().sub(shoulder).normalize()
    const distance=T.MathUtils.clamp(shoulder.distanceTo(wanted),Math.abs(a-c)+.001,a+c-.001)
    const along=(distance*distance+a*a-c*c)/(2*distance)
    const pole=right.clone().addScaledVector(up,-.45).projectOnPlane(axis).normalize()
    upper=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
    lower=axis.clone().multiplyScalar(distance).sub(upper).normalize()
    upper.normalize()
    tangent=lower.clone().setY(0).normalize()
    inward=up.clone().cross(tangent)
    wanted.copy(center).addScaledVector(inward,-.033).addScaledVector(tangent,-.018)
  }
  // The rig bends the elbow about local X. Use one hinge for both bones.
  const hinge=upper.clone().cross(lower).normalize()
  const y=upper.clone().negate()
  const shoulderWorld=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(hinge,y,hinge.clone().cross(y)))
  const local=arm.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(shoulderWorld)
  arm.quaternion.slerp(local,weight)
  elbow.quaternion.slerp(new T.Quaternion().setFromAxisAngle(v(1,0,0),upper.angleTo(lower)),weight)
  // Roll about the forearm so the thumb is uppermost on the upright bottle.
  const parent=elbow.getWorldQuaternion(new T.Quaternion())
  const thumb=b.thumbR.position.clone().setY(0).normalize()
  const vertical=up.clone().applyQuaternion(parent.invert()).setY(0).normalize()
  const roll=Math.atan2(thumb.clone().cross(vertical).y,thumb.dot(vertical))
  wrist.quaternion.setFromAxisAngle(up,roll*weight)
  if(wrap<=0)return
  // Bend the two finger links along chords of the glass, from knuckle to fingertip.
  const radial=position(b.gripR).sub(base).setY(0).normalize()
  const sign=Math.sign(radial.clone().cross(tangent).y)
  for(const [joint,child] of [[b.gripR,b.tipsR],[b.tipsR,b.endsR]]){
    const angle=sign*2*Math.asin(Math.min(1,child.position.length()/(2*.038)))
    const next=radial.clone().applyAxisAngle(up,angle)
    const direction=next.clone().sub(radial).normalize()
    const along=direction.negate()
    const across=thumb.clone(), localY=v(0,1,0)
    const rest=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across,localY,across.clone().cross(localY)))
    const world=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(up,along,up.clone().cross(along)))
    const local=joint.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(world).multiply(rest.invert())
    joint.quaternion.slerp(local,wrap)
    radial.copy(next)
  }
  // Oppose the fingers with the thumb against the near side of the glass.
  const thumbBase=position(b.thumbR)
  const surface=thumbBase.clone().sub(base).setY(0).normalize().multiplyScalar(.035).add(base)
  surface.y=T.MathUtils.clamp(thumbBase.y,base.y+.025,base.y+.167)
  const aim=surface.sub(thumbBase).normalize().applyQuaternion(wrist.getWorldQuaternion(new T.Quaternion()).invert())
  if(thumbLocal.lengthSq()>0)b.thumbR.quaternion.slerp(new T.Quaternion().setFromUnitVectors(thumbLocal.clone().normalize(),aim),wrap)

}

export function bottlePass(keeper,mei,bottle,onShelf,hold,shelfFront){
  const fitKeeper=bottleGrip(keeper), fitMei=bottleGrip(mei)
  const keeperThumb=thumbTip(keeper), meiThumb=thumbTip(mei)
  return frame=>{
    keeper.bones.thumbR.quaternion.identity()
    mei.bones.thumbR.quaternion.identity()
    const b=keeper.bones
    const wrist=position(b.handR)
    const shoulder=position(b.armR)
    // Keep the bottle outside the wrist even when the generated forearm is almost vertical.
    const out=wrist.clone().sub(shoulder).setY(0).normalize()
    const offer=hold.clone().addScaledVector(up,-.15)
    const meiRest=mei.model.localToWorld(v(.18,.67,-.22))
    let base=onShelf.clone()
    if(frame>142 && frame<=204){
      const withdrawal=smooth(frame,142,156)
      base.x=T.MathUtils.lerp(onShelf.x,shelfFront-.065,withdrawal)
      base.y+=.045*smooth(frame,142,149)
      // Offer in one sweep as soon as the bottle clears the lip.
      base.lerp(offer,smooth(frame,154,198))
    }else if(frame>204){
      base.copy(offer).lerp(meiRest,smooth(frame,205,235))
    }
    bottle.position.copy(base)
    const pickup=smooth(frame,87,107)*(1-smooth(frame,218,237))
    // Release sideways past the bottle, before his work pose takes over.
    const retreat=base.clone().addScaledVector(out,-.14*(1-smooth(frame,108,141)))
    retreat.y-=.32*(1-smooth(frame,97,139))
    const release=smooth(frame,204,220)
    retreat.lerp(shoulder.clone().add(v(.02,-.60,.08)),release)
    keeper.close('R',0)
    const keeperGrip=smooth(frame,137,142)*(1-smooth(frame,203,208))
    grasp(keeper,retreat,.15,pickup,keeperGrip,keeperThumb)
    fitKeeper(base,keeperGrip)
    // Mei follows the approach with her gaze before she reaches. After the
    // release she checks the bottle, then looks back up as Keung leaves.
    const anticipate=smooth(frame,148,185)*(1-smooth(frame,247,282))
    const inspect=smooth(frame,180,205)*(1-smooth(frame,277,306))
    mei.bones.torso.rotation.set(-.10*anticipate,.085*anticipate,-.035*anticipate)
    const eyes=mei.model.worldToLocal(position(mei.bones.head))
    const look=mei.model.worldToLocal(position(b.head).lerp(base.clone().addScaledVector(up,.18),inspect)).sub(eyes)
    mei.bones.head.rotation.y=T.MathUtils.clamp(Math.atan2(-look.x,-look.z),-.65,.65)
    mei.bones.head.rotation.x=T.MathUtils.clamp(Math.atan2(look.y,Math.hypot(look.x,look.z)),-.38,.26)
    mei.bones.elbowL.rotation.x=.17+.20*anticipate
    const wait=mei.model.localToWorld(v(.16,.58,-.08))
    mei.reach('R',wait)
    mei.close('R',0)
    const meiGrip=smooth(frame,197,203)
    grasp(mei,base,.075,smooth(frame,158,198),meiGrip,meiThumb)
    fitMei(base,meiGrip)
  }
}
