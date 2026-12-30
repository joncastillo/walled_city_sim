import { ink, north, pointer, scale } from './drawing'

// Cache the nearby ink. A turn or a short step only rotates and offsets one
// small picture. No extra 3D camera, render target or per-frame path searches.
export function dial(canvas: HTMLCanvasElement) {
  const cache = document.createElement('canvas')
  const back = cache.getContext('2d', { alpha:false })!
  const c = canvas.getContext('2d', { alpha:false })!
  let size = 0, density = 1, zoom = 1
  let cx = Infinity, cy = Infinity, lastX = Infinity, lastY = Infinity, lastTurn = Infinity
  let previousFixed=false, last = -Infinity
  const resize = new ResizeObserver(([entry]) => {
    const width = Math.round(entry.contentRect.width)
    if (!width || size===width) return
    size = width
    density = Math.min(devicePixelRatio,2)
    canvas.width = canvas.height = Math.round(size*density)
    // The outside diameter is 31 game metres. Leave the same centre
    // buffer on every screen to permit turning and walking between paints.
    zoom = size*scale/31
    cache.width = cache.height = Math.ceil(size*density*2.1)
    cx = lastX = Infinity
  })
  resize.observe(canvas)
  return (x:number,y:number,heading:number,now:number,fixed:boolean) => {
    if (!size || now-last < 1000/30) return
    const turn=fixed ? 0 : heading
    if (previousFixed===fixed && Math.abs(heading-lastTurn)<.002 && Math.abs(x-lastX)+Math.abs(y-lastY)<.04) return
    last=now
    lastX=x
    lastY=y
    previousFixed=fixed
    lastTurn=heading
    const px = density*zoom
    const mid = cache.width/2
    if (Math.max(Math.abs(x-cx),Math.abs(y-cy))*px > .29*canvas.width) {
      cx=x
      cy=y
      back.setTransform(px,0,0,px,mid-cx*px,mid-cy*px)
      ink(back,zoom,true)
    }
    const centre = size/2
    c.setTransform(density,0,0,density,canvas.width/2,canvas.height/2)
    c.rotate(turn)
    c.scale(1/density,1/density)
    c.drawImage(cache,(cx-x)*px-mid,(cy-y)*px-mid)
    c.setTransform(density,0,0,density,0,0)
    pointer(c,centre,centre,turn-heading,Math.max(7.5,size*.061))
    const r = centre-12, angle = turn+north
    const nx = centre+Math.sin(angle)*r, ny = centre-Math.cos(angle)*r
    c.fillStyle = '#122421'
    c.beginPath()
    c.arc(nx,ny,9,0,Math.PI*2)
    c.fill()
    c.fillStyle = '#ffdfa4'
    c.font = 'bold 11px system-ui'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('N',nx,ny+.5)
  }
}
