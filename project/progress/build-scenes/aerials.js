import picture from '../build-study/aerials.webp'
import { heights, pairs } from '../build-study/aerials.json'
import { ease, clamp, backdrop, say, night, gold } from './brush.js'

// Two photographs from the air, with the roof corners that were found in both. Made by tools/website/aerial_pair.py.
export const aerialFrame = { aerials: picture }
const WIDE = 500
const PLACES = [[24,16,'Ian Lambot, 1989, CC BY-SA 4.0'],[260,340,'Jidanni, 27 March 1989, CC BY-SA 3.0']]

export function aerials(ctx, frames, t) {
  backdrop(ctx)
  if (!frames.aerials) return
  PLACES.forEach(([x,y,credit],i) => {
    ctx.globalAlpha = ease(t*6-i*.8)
    ctx.drawImage(frames.aerials,0,i*heights[0],WIDE,heights[i],x,y,WIDE,heights[i])
    ctx.fillStyle = night
    ctx.fillRect(x,y+(i ? heights[1]-32 : 0),WIDE,32)
    say(ctx,credit,x+10,y+(i ? heights[1]-9 : 23),21)
  })
  ctx.globalAlpha = 1
  pairs.forEach((pair,n) => {
    const grown = ease(t*3-.7-n*.09)
    if (!grown) return
    const [from,to] = pair.map(([x,y],i) => [PLACES[i][0]+x,PLACES[i][1]+y])
    ctx.strokeStyle = gold
    ctx.lineWidth = 2
    ctx.globalAlpha = .75
    ctx.beginPath()
    ctx.moveTo(...from)
    ctx.lineTo(from[0]+(to[0]-from[0])*grown,from[1]+(to[1]-from[1])*grown)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = gold
    for (const [x,y,size] of [[...from,6],[...to,6*clamp(grown*4-3)]]) {
      ctx.beginPath()
      ctx.arc(x,y,size,0,Math.PI*2)
      ctx.fill()
    }
  })
  say(ctx,'The same roofs, seen twice',34,752,34,gold)
}
