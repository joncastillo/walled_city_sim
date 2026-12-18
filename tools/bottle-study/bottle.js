import * as T from 'three'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0)
const smooth=T.MathUtils.smoothstep
const position=bone=>bone.getWorldPosition(v())

function pointBone(bone,child,to){
  const from=position(bone)
  const actual=position(child).sub(from).normalize()
  const wanted=to.clone().sub(from).normalize()
  const world=new T.Quaternion().setFromUnitVectors(actual,wanted).multiply(bone.getWorldQuaternion(new T.Quaternion()))
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(world))
}

// Approach from the character's side of the bottle. The wrist stays a palm's
// length behind the fingers, with the elbow below and behind the wrist.
function grasp(person,base,height,weight){
  const b=person.bones, arm=b.armR, elbow=b.elbowR, wrist=b.handR
  if(weight<=0)return
  const shoulder=position(arm), center=base.clone().addScaledVector(up,height)
  const facing=center.clone().sub(shoulder).setY(0).normalize()
  const palm=b.gripR.position.length()
  const wanted=center.clone().addScaledVector(facing,-(.034+palm))
  const target=position(wrist).lerp(wanted,weight)
  const axis=target.clone().sub(shoulder).normalize()
  const a=elbow.position.length(), c=wrist.position.length()
  const distance=T.MathUtils.clamp(shoulder.distanceTo(target),Math.abs(a-c)+.001,a+c-.001)
  const along=(distance*distance+a*a-c*c)/(2*distance)
  const pole=v(0,-1,0).addScaledVector(facing,-.6).projectOnPlane(axis).normalize()
  const bend=shoulder.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  pointBone(arm,elbow,bend)
  pointBone(elbow,wrist,target)
  const tip=position(wrist).add(facing)
  pointBone(wrist,b.gripR,tip)
}

export function bottlePass(keeper,mei,bottle,onShelf,hold){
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
      base.lerp(carry,smooth(frame,142,155))
      base.lerp(offer,smooth(frame,219,239))
    }else if(frame>243){
      base.copy(offer).lerp(meiRest,smooth(frame,248,278))
    }
    bottle.position.copy(base)
    const pickup=smooth(frame,87,107)*(1-smooth(frame,243,258))
    // Release sideways past the bottle, before his work pose takes over.
    const retreat=base.clone().addScaledVector(out,-.14*(1-smooth(frame,108,141)+smooth(frame,244,257)))
    grasp(keeper,retreat,.15,pickup)
    keeper.close('R',smooth(frame,136,144)*(1-smooth(frame,242,248))*.76)
    const wait=mei.model.localToWorld(v(.16,.58,-.08))
    mei.reach('R',wait)
    grasp(mei,base,.075,smooth(frame,220,242))
    mei.close('R',smooth(frame,236,244)*.72)
  }
}
