// What the drawn steps share: their colours, timing and small marks. The picture is 784 x 784.
const SIZE = 784
export const night = '#1d1813', paper = '#eddfbf', ink = '#352c21', gold = '#ffd595', teal = '#1a6554', pale = '#f4eee5', clay = '#c9744f'
export const clamp = n => Math.min(1,Math.max(0,n))
export const ease = n => { const t = clamp(n); return t*t*(3-2*t) }
export const mix = (a,b,t) => a+(b-a)*t

export function backdrop(ctx) {
  ctx.fillStyle = night
  ctx.fillRect(0,0,SIZE,SIZE)
}
export function say(ctx, text, x, y, size, colour = pale, align = 'left') {
  ctx.fillStyle = colour
  ctx.font = `bold ${size}px sans-serif`
  ctx.textAlign = align
  ctx.fillText(text,x,y)
  ctx.textAlign = 'left'
}
export function tile(ctx, library, picture, x, y, w, h) {
  ctx.drawImage(library,picture%8*160,Math.floor(picture/8)*120,160,120,x,y,w,h)
}
export function tick(ctx, x, y, size, grown) {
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
