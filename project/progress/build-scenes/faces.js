import head from '../build-study/face.webp'
import talk from '../build-study/face.json'
import { ease, backdrop, say, gold } from './brush.js'

// One head as a mesh, in clay and painted. Then the finished head speaks.
export const faceFrames = { head }
const STAGES = ['Shape','Form','Paint','Expression']
export function faces(ctx, frames, t) {
  backdrop(ctx)
  if (!frames.head) return
  const { cell, across, talking, perSecond } = talk, at = t*5.2, stage = Math.min(3,Math.floor(at))
  const show = (n, alpha) => {
    ctx.globalAlpha = alpha
    ctx.drawImage(frames.head,n%across*cell,Math.floor(n/across)*cell,cell,cell,52,0,680,680)
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = '#2b241c'
  ctx.fillRect(34,34,716,646)
  // The line that sweeps down turns one stage into the next.
  const swept = stage < 3 ? ease((at-stage-.45)/.55) : 1
  const clip = (from, to, n) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(34,from,716,to-from)
    ctx.clip()
    show(n,1)
    ctx.restore()
  }
  if (stage < 2) {
    const line = 34+646*swept
    clip(34,line,stage+1)
    clip(line,680,stage)
    if (swept > 0 && swept < 1) {
      ctx.fillStyle = gold
      ctx.fillRect(34,line-2,716,4)
    }
  } else show(stage < 3 ? 2 : 3+Math.min(talking-1,Math.floor((at-3)*perSecond)),1)
  for (const [i,name] of STAGES.entries()) {
    const on = i <= stage
    ctx.fillStyle = on ? gold : '#5b5040'
    ctx.fillRect(34+i*181,704,173,6)
    say(ctx,name,34+i*181,748,28,on ? gold : '#8b7a62')
  }
}
