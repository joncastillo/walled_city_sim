// Pin the supporting shoe to a rung. The other foot and opposite hand move together.
import { MathUtils, Vector3 } from 'three'
import { hands } from '../room-people/hands'
import type { mei } from './index'

const { smoothstep, lerp, clamp } = MathUtils

export function ladderPose(girl:ReturnType<typeof mei>) {
  const { model, bones } = girl.person
  const grip = hands(model,girl.person)
  const feet = [new Vector3(),new Vector3()], palm = new Vector3()
  return (phase:number,rungs:number,base:number,top:number,weight:number,dt:number) => {
    if (weight<=0) return
    const step = Math.floor(phase), t = phase-step, left = step%2===0
    const carry = smoothstep(t,.06,.9), swing = Math.sin(carry*Math.PI)
    const body = bones.hips
    const shift = Math.cos(phase*Math.PI)
    body.position.x = lerp(body.position.x,.026*shift,weight)
    body.position.y = lerp(body.position.y,.492-.021*swing,weight)
    bones.torso.rotation.x = lerp(bones.torso.rotation.x,-.16,weight)
    bones.neck.rotation.x-=.25*weight
    bones.head.rotation.x-=.11*weight
    model.updateMatrixWorld(true)
    const foot = model.position.y-base
    // The rails lean in by 24 cm over their full height.
    const depth = (height:number) => -.284-.24*(height-foot)/(top-base)
    for (const side of ['L','R'] as const) {
      const sign = side==='L' ? -1 : 1, moving = (side==='L')===left
      const at = clamp(step,0,rungs)
      const rung = moving ? lerp(Math.max(0,at-1),Math.min(rungs,step+1),carry) : at
      const height = rung*.30
      feet[sign<0 ? 0 : 1].set(.088*sign,height-foot+.071,depth(height)+.065)
      if (moving) {
        feet[sign<0 ? 0 : 1].z+=.10*swing
        feet[sign<0 ? 0 : 1].y+=.02*swing
      }
      const gripLevel = moving ? at : lerp(Math.max(0,step-1),Math.min(step+1,rungs),smoothstep(t,0,.82))
      const high = Math.min(top-base-.034,gripLevel*.30+.81)
      palm.set(sign*.20,high-foot,depth(high)+(moving ? .012 : .012+.062*swing))
      grip.place(side,palm,[0,.35,-1],[-sign,0,-.1],weight,undefined,.63)
      grip.fingers(side,weight*(moving ? .77 : .77-.55*swing),dt)
    }
    girl.gait.legs(body,feet,weight)
  }
}
