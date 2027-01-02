import library from './build-study/library.webp'
import sources from './build-study/sources.json'

export const libraryFrame = { library }

const WIDE = 160, TALL = 120, ACROSS = 8, PICTURES = 48
const COLUMNS = 5, SIZE = 784, GAP = 8
const width = (SIZE-GAP)/COLUMNS, height = width*TALL/WIDE

// Pictures are pinned up one after another while the wall climbs to make room for more.
export function pictureWall(ctx, image, t, shade = 0) {
  const pinned = 12+t*40, climb = Math.max(0,pinned/COLUMNS*height-SIZE+GAP)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,SIZE,SIZE)
  ctx.clip()
  ctx.fillStyle = '#1d1813'
  ctx.fillRect(0,0,SIZE,SIZE)
  for (let i=0; i<pinned; i++) {
    const y = Math.floor(i/COLUMNS)*height-climb+GAP
    if (y < -height) continue
    const fresh = Math.min(1,pinned-i), picture = i%PICTURES, grow = 1+.35*(1-fresh)
    const w = (width-GAP)*grow, h = (height-GAP)*grow
    ctx.globalAlpha = fresh
    ctx.drawImage(image,picture%ACROSS*WIDE,Math.floor(picture/ACROSS)*TALL,WIDE,TALL,
      GAP+i%COLUMNS*width-(w-width+GAP)/2,y-(h-height+GAP)/2,w,h)
    // The website that the picture came from.
    if (!sources[picture] || fresh < 1) continue
    ctx.fillStyle = '#14100ccc'
    ctx.fillRect(GAP+i%COLUMNS*width,y+height-GAP-21,width-GAP,21)
    ctx.fillStyle = '#f4eee5'
    ctx.font = '13px sans-serif'
    ctx.fillText(sources[picture],GAP+i%COLUMNS*width+6,y+height-GAP-6,width-GAP-12)
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = `rgba(20,14,8,${shade})`
  ctx.fillRect(0,0,SIZE,SIZE)
  ctx.restore()
}

export function pictureCount(ctx, t) {
  const count = Math.round(1500*Math.min(1,t*1.6)/10)*10
  ctx.save()
  ctx.fillStyle = '#1d1813e6'
  ctx.fillRect(0,654,SIZE,130)
  ctx.fillStyle = '#ffd595'
  ctx.font = 'bold 66px Georgia, serif'
  ctx.fillText(count.toLocaleString('en')+(count === 1500 ? '+' : ''),34,738)
  ctx.fillStyle = '#f4eee5'
  ctx.font = 'bold 30px sans-serif'
  ctx.fillText('references and counting',282,736)
  ctx.restore()
}
