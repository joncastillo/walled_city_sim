import { clamp, ease, mix, backdrop, say, tile, tick, paper, gold } from './brush.js'

// Many computers, each finishing one thing and sending it to the same city.
const TEAM = 12
export function team(ctx, frames, t) {
  backdrop(ctx)
  const middle = 352
  ctx.drawImage(frames.colour,middle-142+40,middle-170,284,284)
  for (let i=0; i<TEAM; i++) {
    const angle = i/TEAM*Math.PI*2-Math.PI/2, x = 392+Math.cos(angle)*306, y = middle+Math.sin(angle)*285
    const on = ease(t*6-i*.25), trip = clamp(t*3.4-.5-i*.19)
    if (!on) continue
    ctx.globalAlpha = on
    ctx.strokeStyle = '#ffd59555'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(392,middle)
    ctx.stroke()
    ctx.fillStyle = paper
    ctx.fillRect(x-56,y-43,112,84)
    ctx.fillRect(x-10,y+41,20,11)
    ctx.fillRect(x-30,y+50,60,7)
    ctx.fillStyle = '#123f3a'
    ctx.fillRect(x-49,y-36,98,70)
    if (!frames.library) continue
    tile(ctx,frames.library,i*4+2,x-43,y-31,86,60)
    if (trip > 0 && trip < 1) {
      const go = ease(trip), w = mix(86,20,go)
      ctx.globalAlpha = 1-Math.max(0,go-.8)*5
      tile(ctx,frames.library,i*4+2,mix(x,392,go)-w/2,mix(y,middle,go)-w*.35,w,w*.7)
      ctx.globalAlpha = 1
    }
    tick(ctx,x+50,y-36,17,(trip-.9)*10)
  }
  ctx.globalAlpha = 1
  say(ctx,Math.round(160*ease(t*1.15))*10+(t > .87 ? '+' : ''),34,752,46,gold)
  say(ctx,'pieces of work accepted',214,750,29)
}
