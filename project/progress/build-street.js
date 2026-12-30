import street from './build-study/street.webp'
import dusk from './build-study/dusk.webp'
import walk from './build-study/walk.webp'
import motion from './build-study/motion.json'

export const streetFrames = { street, dusk, walk }

export function streetView(ctx, frames, action, t) {
  // A detail on the same sheet. Each 3D pose and its screen displacement
  // come from the same metre-scale camera as the paper buildings.
  ctx.save()
  const {cell,frames:n,anchor,start,stride,door} = motion
  ctx.translate(198,50)
  ctx.rotate(-.034)
  ctx.scale(.675,.675)
  ctx.fillStyle = '#e7d9b8'
  ctx.shadowColor = '#140b04bb'
  ctx.shadowBlur = 29
  ctx.shadowOffsetY = 14
  ctx.fillRect(-15,-15,814,814)
  ctx.shadowColor = 'transparent'
  ctx.drawImage(frames.street,0,0)
  const night = action === 'light' ? Math.min(1,t*1.8) : 0
  if (night) {
    ctx.globalAlpha = night
    ctx.drawImage(frames.dusk,0,0)
    const light = ctx.createRadialGradient(door[0],304,10,door[0],375,278)
    light.addColorStop(0,'#ffb3408c')
    light.addColorStop(1,'#ffab2700')
    ctx.fillStyle = light
    ctx.fillRect(0,0,784,784)
    ctx.globalAlpha = 1
  }
  // The uninterrupted walk is four full stride lengths. It comes to
  // rest alongside the entrance, clear of the door swing.
  const steps = action === 'cast' ? 1.75 : Math.min(4,t*4.37)
  const still = action === 'cast' || steps === 4
  const frame = still ? n : Math.floor(steps*n)%n
  const x = start[0]+stride[0]*steps, y = start[1]+stride[1]*steps
  if (action === 'cast') {
    // Compare head, shoulder and foot height against the same door.
    const fraction = Math.min(1,t*2.4)
    ctx.strokeStyle = '#ffe7a8'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(x+55,y)
    ctx.lineTo(x+55,y-154*fraction)
    for (const offset of [0,52,110,154]) {
      if (offset>154*fraction) continue
      ctx.moveTo(x+33,y-offset)
      ctx.lineTo(x+68,y-offset)
    }
    ctx.stroke()
    ctx.globalAlpha = fraction
  }
  ctx.fillStyle = '#140e0a52'
  ctx.beginPath()
  ctx.ellipse(x+20,y+4,54,14,.12,0,Math.PI*2)
  ctx.fill()
  ctx.globalAlpha *= 1-.24*night
  ctx.drawImage(frames.walk,frame%7*cell,Math.floor(frame/7)*cell,cell,cell,x-anchor[0],y-anchor[1],cell,cell)
  ctx.globalAlpha = 1
  if (action === 'audio') {
    // Mark foot contacts, without auto-playing any sound on the website.
    const pulse = still ? .38 : steps*2%1
    for (let i=1;i<=3;i++) {
      const r = i*31 + pulse*47
      ctx.beginPath()
      ctx.ellipse(x,y,r,r*.47,-.24,0,2*Math.PI)
      ctx.lineWidth = 6
      ctx.strokeStyle = '#773d24'
      ctx.globalAlpha = (1-pulse)*.84
      ctx.stroke()
    }
  }
  if (action === 'test') {
    ctx.setLineDash([17,12])
    ctx.strokeStyle = '#f3bf76'
    ctx.lineWidth = 6
    ctx.strokeRect(door[0]-69,door[1]-126,138,256)
  }
  ctx.restore()
}
