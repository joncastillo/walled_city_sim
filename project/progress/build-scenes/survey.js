import roofs from '../build-study/roofs.bin?url'
import { aerials } from './aerials.js'
import { clamp, ease, backdrop, say, night, gold } from './brush.js'

// The measured park model: six bytes a point, made by tools/website/roof_cloud.py.
let cloud
export async function loadRoofs() {
  cloud = new Uint8Array(await (await fetch(roofs)).arrayBuffer())
}
const PHOTOS = 33, SWITCH = .62   // when the photographs from the air give way to the model

export function survey(ctx, frames, t) {
  const blend = ease((t-SWITCH)/.08)
  if (blend < 1) aerials(ctx,frames,t/SWITCH)
  if (!blend) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,784,784*blend)
  ctx.clip()
  model(ctx,clamp((t-SWITCH)/(1-SWITCH)))
  ctx.restore()
}
function model(ctx, t) {
  backdrop(ctx)
  if (!cloud) return
  const turn = -.5+t*.9, cos = Math.cos(turn), sin = Math.sin(turn), points = cloud.length/6
  const place = (x,y,z) => {
    const across = x*cos-z*sin, away = x*sin+z*cos
    return [392+across*2.75,440+away*1.45-y*2.5,away]
  }
  const shown = [], taken = ease(t*1.5)
  for (let i=0; i<points*taken; i++) {
    const p = i*6
    const [x,y,away] = place(cloud[p]-127,cloud[p+1],cloud[p+2]-88)
    shown.push([away,x,y,p])
  }
  shown.sort((a,b) => a[0]-b[0])
  for (const [,x,y,p] of shown) {
    ctx.fillStyle = `rgb(${cloud[p+3]},${cloud[p+4]},${cloud[p+5]})`
    ctx.fillRect(x,y,4,4)
  }
  // One small camera for each photograph, looking in from around the model.
  const cameras = PHOTOS*taken
  for (let i=0; i<cameras; i++) {
    const angle = i*2.4, [x,y] = place(Math.cos(angle)*150,60+i%3*12,Math.sin(angle)*150)
    const fresh = 1-clamp((cameras-i)/3)
    if (fresh > 0) {
      ctx.strokeStyle = `rgba(255,213,149,${fresh})`
      ctx.lineWidth = 2
      ctx.beginPath()
      for (const side of [-90,0,90]) { ctx.moveTo(x,y); ctx.lineTo(392+side,400) }
      ctx.stroke()
    }
    ctx.fillStyle = gold
    ctx.fillRect(x-9,y-6,18,13)
    ctx.fillStyle = night
    ctx.beginPath()
    ctx.arc(x,y,4,0,Math.PI*2)
    ctx.fill()
  }
  say(ctx,`${Math.min(PHOTOS,Math.ceil(cameras))} photographs`,34,734,38,gold)
  say(ctx,'one 3D model',330,734,30)
}
