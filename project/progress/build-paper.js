// The paper model of one block: its plan, the traced outlines and the rising walls. Used by several steps of the guide.
import blocks from './build-study/steps.json'

const clamp = n => Math.min(1, Math.max(0,n))
const ease = n => { const t = clamp(n); return t*t*(3-2*t) }

export function paperModel(ctx, frames) {
  function paint(name, alpha = 1) {
    ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(frames[name],0,0)
    ctx.globalAlpha = 1
  }

  function polygon(points, fill) {
    ctx.fillStyle = ctx.strokeStyle = fill
    ctx.beginPath()
    for (const [x,y] of points) ctx.lineTo(x,y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  function rise(t) {
    paint('plan')
    for (const [index, block] of blocks.entries()) {
      const h = ease(t*1.27 - index*.064) * block.rise
      if (!h) continue
      const top = block.shape.map(([x,y]) => [x,y-h])
      for (const [i,shade] of block.sides) {
        const j = (i+1) % top.length
        polygon([block.shape[i],block.shape[j],top[j],top[i]],'rgb('+[shade-20,shade-20,shade-20]+')')
      }
      polygon(top, '#b5b4b1')
    }
    if (t > .86) paint('shells',ease((t-.86)/.14))
  }

  function trace(t) {
    paint('plan')
    ctx.save()
    for (const [i,block] of blocks.entries()) {
      ctx.strokeStyle = '#984123'
      ctx.lineWidth = 3
      ctx.beginPath()
      const count = block.shape.length
      for (let j=0; j<=count; j++) ctx.lineTo(...block.shape[j%count])
      ctx.setLineDash([1500*clamp(t*2.5-i*.17),1800])
      ctx.stroke()
    }
    ctx.restore()
  }

  return { paint, rise, trace }
}
