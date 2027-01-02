import motion from '../build-study/motion.json'
import { ease, backdrop, say, tick, gold } from './brush.js'

// The same street on a computer and a phone, with the walked route drawn in.
export function play(ctx, frames, t) {
  backdrop(ctx)
  if (!frames.street) return
  const route = ease(t*1.5), { start, stride } = motion
  const screen = (x, y, w, h, from, scale) => {
    ctx.fillStyle = '#0c0a08'
    ctx.beginPath()
    ctx.roundRect(x-14,y-14,w+28,h+28,20)
    ctx.fill()
    ctx.strokeStyle = '#8b7a62'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.save()
    ctx.beginPath()
    ctx.rect(x,y,w,h)
    ctx.clip()
    ctx.translate(x-from[0]*scale,y-from[1]*scale)
    ctx.scale(scale,scale)
    ctx.drawImage(frames.street,0,0)
    ctx.strokeStyle = '#ffb347'
    ctx.lineWidth = 9
    ctx.setLineDash([20,13])
    ctx.beginPath()
    ctx.moveTo(...start)
    ctx.lineTo(start[0]+stride[0]*4*route,start[1]+stride[1]*4*route)
    ctx.stroke()
    ctx.restore()
  }
  screen(54,96,560,420,[20,170],.76)
  ctx.fillStyle = '#8b7a62'
  ctx.fillRect(10,532,650,20)
  screen(560,330,170,340,[250,190],.6)
  tick(ctx,584,126,34,t*6-3.6)
  tick(ctx,704,360,28,t*6-4.5)
  say(ctx,'Routes',60,640,34,route > .5 ? gold : '#8b7a62')
  say(ctx,'Doorways',200,640,34,route > .8 ? gold : '#8b7a62')
  say(ctx,'Speed',390,640,34,t > .75 ? gold : '#8b7a62')
}
