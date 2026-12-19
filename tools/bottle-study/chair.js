import * as T from 'three'
import { footsteps } from './footsteps'

const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const up = v(0,1,0)
const smooth = T.MathUtils.smoothstep

// Use vertices weighted to the pelvis to measure the underside of the seated keeper.
function cushionOffset(keeper) {
  const {bones,model}=keeper
  model.updateMatrixWorld(true)
  const hip=bones.hips.getWorldPosition(v())
  let bottom=Infinity
  for(const mesh of model.children){
    if(!mesh.isSkinnedMesh)continue
    const indices=mesh.geometry.getAttribute('skinIndex'), weights=mesh.geometry.getAttribute('skinWeight')
    const index=mesh.skeleton.bones.indexOf(bones.hips)
    if(index<0)continue
    for(let i=0;i<indices.count;i++){
      let weight=0
      for(let j=0;j<4;j++)if(indices.getComponent(i,j)===index)weight+=weights.getComponent(i,j)
      if(weight<.55)continue
      const p=mesh.getVertexPosition(i,v()).applyMatrix4(mesh.matrixWorld)
      if(Math.abs(p.x-hip.x)<.14 && Math.abs(p.z-hip.z)<.14)bottom=Math.min(bottom,p.y)
    }
  }
  if(!Number.isFinite(bottom))throw Error('Missing keeper seat-contact vertices')
  return hip.y-bottom
}

// Solve two leg segments around the knee direction in the generated take.
function plant(bones, side, target, forward, flat) {
  const thigh=bones['hip'+side], shin=bones['knee'+side], foot=bones['ankle'+side]
  const start=thigh.getWorldPosition(v()), original=shin.getWorldPosition(v())
  const footRotation=foot.getWorldQuaternion(new T.Quaternion())
  const delta=target.clone().sub(start), axis=delta.clone().normalize()
  const a=shin.position.length(), b=foot.position.length()
  const dist=T.MathUtils.clamp(delta.length(),Math.abs(a-b)+.001,a+b-.0001)
  const along=(dist*dist+a*a-b*b)/(2*dist)
  const pole=original.sub(start).projectOnPlane(axis)
  if(pole.lengthSq()<.001 || pole.dot(forward)<0)pole.copy(forward).projectOnPlane(axis)
  const knee=start.clone().addScaledVector(axis,along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,a*a-along*along)))
  for(const [bone,child,end] of [[thigh,shin,knee],[shin,foot,target]]){
    const from=bone.getWorldPosition(v())
    const actual=child.getWorldPosition(v()).sub(from).normalize()
    const wanted=end.clone().sub(from).normalize()
    const turn=new T.Quaternion().setFromUnitVectors(actual,wanted).multiply(bone.getWorldQuaternion(new T.Quaternion()))
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(turn))
  }
  const level=new T.Quaternion().setFromAxisAngle(up,Math.atan2(-forward.x,-forward.z))
  foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(footRotation.slerp(level,flat)))
}

export function chairContacts(chair,keeper,scale,frames) {
  const {bones}=keeper
  chair.updateMatrixWorld(true)
  const ray=new T.Raycaster(chair.localToWorld(v(0,1,0)),v(0,-1,0))
  const seat=ray.intersectObject(chair,true)[0].point
  const front=new T.Box3().setFromObject(chair).max.z
  const sole=bones.ankleL.getWorldPosition(v()).y
  const steps=footsteps(frames,scale)
  let seatedHeight
  return (frame,points)=>{
    if(seatedHeight===undefined)seatedHeight=seat.y+cushionOffset(keeper)
    const stand=frame<98 ? smooth(frame,0,46) : 1-smooth(frame,319,348)
    const near=frame<98 ? 1-smooth(frame,46,60) : smooth(frame,300,314)
    const facing=v(0,0,-1).applyQuaternion(bones.hips.getWorldQuaternion(new T.Quaternion())).setY(0).normalize()
    const original=bones.hips.position.y
    const standZ=front+.16
    bones.hips.position.z=T.MathUtils.lerp(points[0].z,T.MathUtils.lerp(seat.z,standZ,frame<98 ? stand : 1-smooth(frame,315,345)),near)
    bones.hips.position.x=T.MathUtils.lerp(points[0].x,seat.x,near)
    bones.hips.position.y=T.MathUtils.lerp(original,T.MathUtils.lerp(seatedHeight,.975*scale,stand),near)
    if(frame>=310){
      // Fold over the feet before lowering, then straighten once the seat carries his weight.
      const hinge=smooth(frame,310,330)*(1-smooth(frame,341,359))
      const upright=new T.Quaternion().setFromAxisAngle(up,Math.atan2(-facing.x,-facing.z))
      const pitch=new T.Quaternion().setFromAxisAngle(v(1,0,0),-.48*hinge-.045)
      const target=bones.torso.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(upright).multiply(pitch)
      bones.torso.quaternion.slerp(target,smooth(frame,310,322))
    }
    const steadied=v(0,0,1)
    const forward=facing.lerp(steadied,near).normalize()
    const legs=['L','R'].map((side,i)=>{
      const target=steps[i][frame].clone()
      target.y+=sole
      // Keep shoes outside the chair as the keeper comes alongside or turns back.
      if(Math.abs(target.x-seat.x)<.27 && Math.abs(target.z-seat.z)<front+.09)target.z=front+.09
      target.lerp(v(seat.x+(i===0?.10:-.10)*scale,sole,standZ+.015),near)
      return {side,target}
    })
    // A fixed support foot limits the height the pelvis can reach.
    for(const {side,target} of legs){
      const hip=bones['hip'+side].getWorldPosition(v())
      const length=bones['knee'+side].position.length()+bones['ankle'+side].position.length()-.001
      const horizontal=(target.x-hip.x)**2+(target.z-hip.z)**2
      const limit=target.y+Math.sqrt(Math.max(0,length*length-horizontal))
      bones.hips.position.y-=Math.max(0,hip.y-limit)
    }
    for(const {side,target} of legs)plant(bones,side,target,forward,near)
  }
}
