// The steps that are drawn from scratch: measuring, filling gaps, sharing the work, faces, people and testing.
// t runs from 0 to 1. The picture is 784 x 784.
import motion from './build-study/motion.json'
import head from './build-study/face.webp'
import talk from './build-study/face.json'
import roofs from './build-study/roofs.bin?url'

const SIZE = 784
const night = '#1d1813', paper = '#eddfbf', ink = '#352c21', gold = '#ffd595', teal = '#1a6554', pale = '#f4eee5', clay = '#c9744f'
const clamp = n => Math.min(1,Math.max(0,n))
const ease = n => { const t = clamp(n); return t*t*(3-2*t) }
const mix = (a,b,t) => a+(b-a)*t

function backdrop(ctx) {
  ctx.fillStyle = night
  ctx.fillRect(0,0,SIZE,SIZE)
}
function say(ctx, text, x, y, size, colour = pale, align = 'left') {
  ctx.fillStyle = colour
  ctx.font = `bold ${size}px sans-serif`
  ctx.textAlign = align
  ctx.fillText(text,x,y)
  ctx.textAlign = 'left'
}
function tile(ctx, library, picture, x, y, w, h) {
  ctx.drawImage(library,picture%8*160,Math.floor(picture/8)*120,160,120,x,y,w,h)
}
function tick(ctx, x, y, size, grown) {
  if (grown <= 0) return
  ctx.fillStyle = teal
  ctx.beginPath()
  ctx.arc(x,y,size*ease(grown),0,Math.PI*2)
  ctx.fill()
  ctx.strokeStyle = pale
  ctx.lineWidth = size*.24
  ctx.beginPath()
  ctx.moveTo(x-size*.42,y)
  ctx.lineTo(x-size*.1,y+size*.34)
  ctx.lineTo(x+size*.46,y-size*.36)
  ctx.stroke()
}

// The measured park model: six bytes a point, made by tools/website/roof_cloud.py.
let cloud
export async function loadRoofs() {
  cloud = new Uint8Array(await (await fetch(roofs)).arrayBuffer())
}
const PHOTOS = 33
function survey(ctx, frames, t) {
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
  say(ctx,'one measured model',330,734,30)
}

// A wall of references with holes in it. The holes are filled with drawings that say they are fictional.
const holes = [2,4,9]
function gaps(ctx, frames, t) {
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

// Many computers, each finishing one thing and sending it to the same city.
const TEAM = 12
function team(ctx, frames, t) {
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

// One head as a mesh, in clay and painted. Then the finished head speaks.
export const faceFrames = { head }
const STAGES = ['Shape','Form','Paint','Expression']
function faces(ctx, frames, t) {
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

// A person walks in, leaving the poses we check, and then speaks.
const tongues = ['English','廣東話','Tagalog']
function people(ctx, frames, t) {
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
  for (const [i,tongue] of tongues.entries()) {
    const on = ease(t*5-1.6-i*.9), y = 540+i*78
    ctx.globalAlpha = on
    say(ctx,tongue,34,y+11,34,gold)
    ctx.fillStyle = i === 1 ? clay : '#4f9d8c'
    for (let bar=0; bar<46*on; bar++) {
      const loud = Math.abs(Math.sin(bar*.9+i*2)*Math.sin(bar*.23+i+t*9))
      ctx.fillRect(206+bar*12,y-4-loud*29,7,8+loud*58)
    }
  }
  ctx.globalAlpha = 1
}

// The same street on a computer and a phone, with the walked route drawn in.
function play(ctx, frames, t) {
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

export const scenes = { survey, gaps, team, faces, people, play }
