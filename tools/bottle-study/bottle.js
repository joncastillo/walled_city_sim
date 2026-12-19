import * as T from 'three'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0)
const smooth=T.MathUtils.smoothstep
const position=bone=>bone.getWorldPosition(v())

// Approach from the character's side of the bottle. The wrist stays a palm's
// length behind the fingers, with the elbow below and behind the wrist.
function grasp(person,base,height,weight){
  const b=person.bones, arm=b.armR, elbow=b.elbowR, wrist=b.handR
  if(weight<=0)return
  const shoulder=position(arm), center=base.clone().addScaledVector(up,height)
  const facing=center.clone().sub(shoulder).setY(0).normalize()
  const palm=b.gripR.position.length()
  // Tip the palm towards the shelf on a high reach so the wrist follows the forearm.
  const incline=T.MathUtils.clamp((center.y-shoulder.y+.06)*1.5,-.12,.6)
  const fingers=facing.clone().addScaledVector(up,incline).normalize()
  const wanted=center.clone().addScaledVector(facing,-.034).addScaledVector(fingers,-palm)
  const axis=wanted.clone().sub(shoulder).normalize()
  const a=elbow.position.length(), c=wrist.position.length()
  const distance=T.MathUtils.clamp(shoulder.distanceTo(wanted),Math.abs(a-c)+.001,a+c-.001)
  const along=(distance*distance+a*a-c*c)/(2*distance)
  const right=v(1,0,0).applyQuaternion(b.torso.getWorldQuaternion(new T.Quaternion()))
  const pole=v(0,-1,0).addScaledVector(right,.65).projectOnPlane(axis).normalize()
  const upper=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  const lower=axis.clone().multiplyScalar(distance).sub(upper).normalize()
  upper.normalize()
  // The rig bends the elbow about local X. Use one hinge for both bones.
  const hinge=upper.clone().cross(lower).normalize()
  const y=upper.clone().negate()
  const shoulderWorld=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(hinge,y,hinge.clone().cross(y)))
  const local=arm.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(shoulderWorld)
  arm.quaternion.slerp(local,weight)
  elbow.quaternion.slerp(new T.Quaternion().setFromAxisAngle(v(1,0,0),upper.angleTo(lower)),weight)
  const palmDirection=fingers.applyQuaternion(elbow.getWorldQuaternion(new T.Quaternion()).invert())
  wrist.quaternion.identity().slerp(new T.Quaternion().setFromUnitVectors(b.gripR.position.clone().normalize(),palmDirection),weight)
}

export function bottlePass(keeper,mei,bottle,onShelf,hold,shelfFront){
  return frame=>{
    const b=keeper.bones
    const wrist=position(b.handR)
    const shoulder=position(b.armR)
    // Keep the bottle outside the wrist even when the generated forearm is almost vertical.
    const out=wrist.clone().sub(shoulder).setY(0).normalize()
    const center=wrist.clone().addScaledVector(out,.034+b.gripR.position.length())
    const carry=center.addScaledVector(up,-.15)
    const offer=hold.clone().addScaledVector(up,-.15)
    const meiRest=mei.model.localToWorld(v(.18,.67,-.22))
    let base=onShelf.clone()
    if(frame>142 && frame<=243){
      const withdrawal=smooth(frame,142,161)
      base.x=T.MathUtils.lerp(onShelf.x,shelfFront-.065,withdrawal)
      base.y+=.045*smooth(frame,142,149)
      const clear=carry.clone()
      clear.x=Math.min(clear.x,shelfFront-.065)
      // Clear the lip at pickup height before bringing the elbow back to the ribs.
      base.lerp(clear,smooth(frame,156,184))
      base.lerp(offer,smooth(frame,219,239))
    }else if(frame>243){
      base.copy(offer).lerp(meiRest,smooth(frame,248,278))
    }
    bottle.position.copy(base)
    const pickup=smooth(frame,87,107)*(1-smooth(frame,243,258))
    // Release sideways past the bottle, before his work pose takes over.
    const retreat=base.clone().addScaledVector(out,-.14*(1-smooth(frame,108,141)+smooth(frame,244,257)))
    retreat.y-=.32*(1-smooth(frame,97,139))
    grasp(keeper,retreat,.15,pickup)
    keeper.close('R',smooth(frame,136,144)*(1-smooth(frame,242,248))*.76)
    // Mei follows the approach with her gaze before she reaches. After the
    // release she checks the bottle, then looks back up as Keung leaves.
    const anticipate=smooth(frame,188,228)*(1-smooth(frame,247,282))
    const inspect=smooth(frame,230,250)*(1-smooth(frame,277,306))
    mei.bones.torso.rotation.set(-.10*anticipate,.085*anticipate,-.035*anticipate)
    const eyes=mei.model.worldToLocal(position(mei.bones.head))
    const look=mei.model.worldToLocal(position(b.head).lerp(base.clone().addScaledVector(up,.18),inspect)).sub(eyes)
    mei.bones.head.rotation.y=T.MathUtils.clamp(Math.atan2(-look.x,-look.z),-.65,.65)
    mei.bones.head.rotation.x=T.MathUtils.clamp(Math.atan2(look.y,Math.hypot(look.x,look.z)),-.38,.26)
    mei.bones.elbowL.rotation.x=.17+.20*anticipate
    const wait=mei.model.localToWorld(v(.16,.58,-.08))
    mei.reach('R',wait)
    grasp(mei,base,.075,smooth(frame,220,242))
    mei.close('R',smooth(frame,236,244)*.72)
  }
}
