import motion from '../build-study/motion.json'
import { ease, backdrop, paper, clay } from './brush.js'

// A person walks in, leaving the poses we check, and then speaks.
export function people(ctx, frames, t) {
  backdrop(ctx)
  ctx.fillStyle = paper
  ctx.fillRect(34,34,716,446)
  ctx.fillStyle = '#d3c19b'
  ctx.fillRect(34,398,716,82)
  if (frames.walk) {
    const { cell, frames:poses, anchor } = motion, big = 1.55, walked = ease(t*1.5)*3
    const stand = (steps, alpha) => {
      const pose = Math.floor(steps*poses)%poses
      ctx.globalAlpha = alpha
      ctx.drawImage(frames.walk,pose%7*cell,Math.floor(pose/7)*cell,cell,cell,
        150+steps*150-anchor[0]*big,432-anchor[1]*big,cell*big,cell*big)
    }
    for (let past=0; past<walked-.2; past+=.5) stand(past,.2)
    stand(walked,1)
    ctx.globalAlpha = 1
  }
  for (let i=0; i<3; i++) {
    const on = ease(t*5-1.6-i*.9), y = 540+i*78
    ctx.globalAlpha = on
    ctx.fillStyle = i === 1 ? clay : '#4f9d8c'
    for (let bar=0; bar<60*on; bar++) {
      const loud = Math.abs(Math.sin(bar*.9+i*2)*Math.sin(bar*.23+i+t*9))
      ctx.fillRect(34+bar*12,y-4-loud*29,7,8+loud*58)
    }
  }
  ctx.globalAlpha = 1
}
