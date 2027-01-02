import { ease, backdrop, say, tile, paper, ink, gold, clay } from './brush.js'

// A wall of references with holes in it. The holes are filled with drawings that say they are fictional.
const holes = [2,4,9]
export function gaps(ctx, frames, t) {
  backdrop(ctx)
  const w = 226, h = 170
  for (let i=0; i<12; i++) {
    const x = 34+i%3*(w+19), y = 24+Math.floor(i/3)*(h+15), hole = holes.indexOf(i)
    if (hole < 0) { if (frames.library) tile(ctx,frames.library,i*3+1,x,y,w,h); continue }
    const filled = ease(t*3.2-.5-hole*.55)
    ctx.save()
    ctx.strokeStyle = gold
    ctx.lineWidth = 4
    ctx.setLineDash([13,10])
    ctx.strokeRect(x+3,y+3,w-6,h-6)
    ctx.globalAlpha = 1-filled
    say(ctx,'?',x+w/2,y+h/2+30,86,gold,'center')
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.rect(x+6,y+6,(w-12)*filled,h-12)
    ctx.clip()
    ctx.setLineDash([])
    ctx.fillStyle = paper
    ctx.fillRect(x+6,y+6,w-12,h-12)
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    sketch(ctx,hole,x+w/2,y+70)
    ctx.fillStyle = clay
    ctx.fillRect(x+6,y+h-44,w-12,38)
    say(ctx,'Fictional',x+w/2,y+h-16,27,'#fff5e6','center')
    ctx.restore()
  }
}
function sketch(ctx, kind, x, y) {
  ctx.beginPath()
  if (kind === 0) {               // a window with bars
    ctx.rect(x-46,y-46,92,88)
    for (const bar of [-23,0,23]) { ctx.moveTo(x+bar,y-46); ctx.lineTo(x+bar,y+42) }
    ctx.moveTo(x-46,y-2)
    ctx.lineTo(x+46,y-2)
  } else if (kind === 1) {        // a stool
    ctx.ellipse(x,y-26,42,12,0,0,Math.PI*2)
    for (const leg of [-1,0,1]) { ctx.moveTo(x+leg*30,y-17); ctx.lineTo(x+leg*42,y+44) }
  } else {                        // a hanging lamp
    ctx.moveTo(x,y-54)
    ctx.lineTo(x,y-22)
    ctx.lineTo(x+48,y+14)
    ctx.lineTo(x-48,y+14)
    ctx.lineTo(x,y-22)
    ctx.moveTo(x+14,y+20)
    ctx.arc(x,y+20,14,0,Math.PI)
  }
  ctx.stroke()
}
