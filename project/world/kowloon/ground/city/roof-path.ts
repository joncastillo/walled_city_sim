// Sample the same rails, rungs and boards drawn in rooftops.ts. Distances are in metres.
import { MathUtils, Vector3 } from 'three'
import crossings from './data/crossings.json'
import type { Landing, RoofFoot } from './roof-plan'

const byId = new Map(crossings.map(r => [r.id,r]))
const { smoothstep, lerp, clamp } = MathUtils
const vec = (p:RoofFoot) => new Vector3(p.x,p.y,p.z)
const yawOf = (a:Vector3,b:Vector3) => Math.atan2(a.x-b.x,a.z-b.z)
const turn = (a:number,b:number,t:number) => a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
const rung = .30

export function crossingPath(pos:RoofFoot,yaw:number,exit:Landing) {
  const {way,end,here,there} = exit
  const r = byId.get(way.id)!
  const a = new Vector3(r.at[0],r.y[0]+.03,r.at[1])
  const b = new Vector3(r.at[2],r.y[1]+.03,r.at[3])
  const up = way.kind==='ladder'
  const direction = b.clone().sub(a).setY(0).normalize()
  const front = yawOf(a,b)
  const start = vec(pos), step = vec(here)
  const low = vec(end ? there : here), high = vec(end ? here : there)
  const approach = Math.max(.37,start.distanceTo(step)/1.1)
  const face = up || !end ? front : front+Math.PI
  const approachYaw = start.distanceTo(step)>.12 ? yawOf(start,step) : face
  // A rail continues above the landing. The climber stays on the outside until her feet clear the sill.
  const rise = b.y-a.y
  const rails = b.clone().setY(b.y+.67)
  const rungs = Math.ceil((rise+.09)/rung)
  const lift = rungs*rung
  const mount = .47, finish = .83
  const duration = up ? mount+(rungs+1)*.49+finish : (low.distanceTo(a)+a.distanceTo(b)+b.distanceTo(high))/.89
  const total = approach+duration
  const herePoint = new Vector3(), rail = new Vector3()
  const frontFoot = a.clone().addScaledVector(direction,-.284)
  const lastFoot = a.clone().lerp(rails,lift/(rise+.67)).addScaledVector(direction,-.284)
  const firstLength = low.distanceTo(a), lastLength = high.distanceTo(b)
  const length = firstLength+a.distanceTo(b)+lastLength
  function sample(time:number) {
    const done = time>=total
    const elapsed = Math.max(0,Math.min(duration,time-approach))
    const s = end ? duration-elapsed : elapsed
    let weight = 0, phase = 0, facing = face
    if (time<approach) {
      herePoint.copy(start).lerp(step,smoothstep(time,0,approach))
      facing = turn(turn(yaw,approachYaw,smoothstep(time,0,.27)),face,smoothstep(time,approach-.32,approach))
    } else if (!up) {
      const walk = s/duration*length
      if (walk<firstLength) herePoint.copy(low).lerp(a,walk/firstLength)
      else if (walk>length-lastLength) herePoint.copy(b).lerp(high,(walk-length+lastLength)/lastLength)
      else herePoint.copy(a).lerp(b,(walk-firstLength)/Math.max(.001,a.distanceTo(b)))
      herePoint.y+=.018*smoothstep(walk,0,.22)*smoothstep(length-walk,0,.22)
    } else {
      phase = clamp((s-mount)/.49,0,rungs+1)
      // Transfer the weight to each planted foot in turn.
      const progress = Math.max(0,phase-1), fraction = progress%1
      const height = (Math.floor(progress)+lerp(fraction,smoothstep(fraction,0,1),.38))*rung
      rail.copy(a).lerp(rails,height/(rise+.67))
      herePoint.copy(rail).addScaledVector(direction,-.284)
      if (s<mount) herePoint.copy(low).lerp(frontFoot,smoothstep(s,0,mount))
      if (s>duration-finish) {
        const u = smoothstep(s,duration-finish,duration)
        herePoint.copy(lastFoot).lerp(high,u)
        herePoint.y+=.13*Math.sin(u*Math.PI)
      }
      weight = smoothstep(s,0,mount)*smoothstep(duration-s,.25,finish)
    }
    if (done) herePoint.copy(vec(there))
    const view = smoothstep(time,0,approach)*smoothstep(total-time,0,finish)
    return {point:herePoint,yaw:facing,weight,phase,up,descending:up && end===1,done,rungs,base:a.y,top:rails.y,front,view}
  }
  return {sample,total,exit}
}

export type RoofStep = ReturnType<ReturnType<typeof crossingPath>['sample']>
