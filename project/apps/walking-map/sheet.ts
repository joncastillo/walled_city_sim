import { ink, labels, north, pointer, scale, type XY } from './drawing'
import { placeMenu } from './places'

type Walker = { x:number, y:number, turn:number, place:string, upper:boolean }
const bounds = { left:-1340, right:1460, top:-1330, bottom:1840 }
const clamp = (a:number, lo:number, hi:number) => Math.max(lo,Math.min(hi,a))
const distance = (a:XY,b:XY) => Math.hypot(b[0]-a[0],b[1]-a[1])
const middle = (a:XY,b:XY):XY => [(a[0]+b[0])/2,(a[1]+b[1])/2]

export function sheet(panel:HTMLDialogElement, walker:Walker) {
  const canvas = panel.querySelector('canvas')!
  const c = canvas.getContext('2d',{alpha:false})!
  const action = (id:string)=>panel.querySelector<HTMLButtonElement>('[data-'+id+']')!
  const spot = panel.querySelector<HTMLElement>('[data-place]')!
  const rule = panel.querySelector<HTMLElement>('[data-rule]')!
  const sites = panel.querySelector<HTMLSelectElement>('[data-sites]')!
  const credit = panel.querySelector<HTMLElement>('.map-credit')!
  const defaultCredit = credit.textContent
  let selected:number[]|undefined
  function clearSite(){
    if (!selected) return
    selected=undefined
    credit.textContent=defaultCredit
  }
  const fingers = new Map<number,XY>()
  let w=0, h=0, cx=425, cy=336, zoom=1, minZoom=1, maxZoom=5, frame=0
  let fit=true
  function paint() {
    frame=0
    if (!panel.open || !w || !h) return
    const dpr = canvas.width/w
    const dx=w/2-cx*zoom, dy=h/2-cy*zoom
    c.setTransform(dpr,0,0,dpr,0,0)
    c.fillStyle='#f1e9d4'
    c.fillRect(0,0,w,h)
    c.save()
    c.translate(dx,dy)
    c.scale(zoom,zoom)
    ink(c,zoom,false)
    labels(c,zoom,dx,dy,w,h,selected)
    c.restore()
    if (selected) {
      c.beginPath()
      c.arc(dx+selected[0]*zoom,dy+selected[1]*zoom,14,0,Math.PI*2)
      c.strokeStyle='#fff9ec'
      c.lineWidth=5
      c.stroke()
      c.strokeStyle='#97391f'
      c.lineWidth=2.5
      c.stroke()
    }
    pointer(c,dx+walker.x*zoom,dy+walker.y*zoom,-walker.turn,11)
    const metres=[1,2,5,10,20,50,100].filter(v=>v*zoom/scale<=92).pop()||1
    rule.style.width = (metres*zoom/scale)+'px'
    rule.textContent = metres+' m'
    action('out').disabled = zoom<=minZoom
    action('in').disabled = zoom>=maxZoom
  }
  function refresh(){
    if (!frame && panel.open) frame=requestAnimationFrame(paint)
  }
  function constrain(){
    cx=clamp(cx,bounds.left,bounds.right)
    cy=clamp(cy,bounds.top,bounds.bottom)
    refresh()
  }
  function all(){
    clearSite()
    fit=true
    if (h!==canvas.clientHeight) return resize()
    // Keep the city legible on opening. Zoom out once more for the surroundings.
    zoom=Math.min(w/1292,h/985)
    cx=259
    cy=269.5
    refresh()
  }
  function locate(){
    clearSite()
    fit=false
    if (h!==canvas.clientHeight) resize()
    cx=walker.x
    cy=walker.y
    zoom=clamp(Math.min(w,h)/143,minZoom,maxZoom)
    refresh()
  }
  function resize(){
    if (!panel.open) return
    w=canvas.clientWidth
    h=canvas.clientHeight
    if (!w || !h) return
    // Reuse one sheet and limit memory even on a high-density desktop.
    const ratio=Math.min(2,devicePixelRatio,2048/Math.max(w,h))
    if (canvas.width!==Math.round(w*ratio)) canvas.width=Math.round(w*ratio)
    if (canvas.height!==Math.round(h*ratio)) canvas.height=Math.round(h*ratio)
    minZoom=Math.min(w/(bounds.right-bounds.left),h/(bounds.bottom-bounds.top))
    maxZoom=8
    if (fit) all()
    else {zoom=clamp(zoom,minZoom,maxZoom); refresh()}
  }
  function change(factor:number, from:XY=[w/2,h/2], to=from){
    fit=false
    const next=clamp(zoom*factor,minZoom,maxZoom)
    cx+=(from[0]-w/2)/zoom-(to[0]-w/2)/next
    cy+=(from[1]-h/2)/zoom-(to[1]-h/2)/next
    zoom=next
    constrain()
  }
  function point(e:MouseEvent):XY{
    const rect=canvas.getBoundingClientRect()
    return [e.clientX-rect.left,e.clientY-rect.top]
  }
  canvas.onwheel=e=>{
    e.preventDefault()
    change(e.deltaY<0 ? 1.22 : 1/1.22,point(e))
  }
  canvas.onpointerdown=e=>{
    if (e.button!==0 || fingers.size>=2) return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,point(e))
  }
  canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const old = fingers.get(e.pointerId)
    if (!old) return
    const next=point(e)
    const other=[...fingers].find(([id])=>id!==e.pointerId)?.[1]
    if (other) change(distance(next,other)/Math.max(1,distance(old,other)),middle(old,other),middle(next,other))
    else change(1,old,next)
    fingers.set(e.pointerId,next)
  }
  action('close').onclick=()=>panel.close()
  action('in').onclick=()=>change(1.55)
  action('out').onclick=()=>change(1/1.55)
  action('all').onclick=all
  action('locate').onclick=locate
  placeMenu(sites,({at,span,name,source})=>{
    selected=at
    fit=false
    cx=at[0]
    cy=at[1]
    credit.textContent=name+' / '+source+'. Approximate location. Access unverified.'
    if (h!==canvas.clientHeight) resize()
    zoom=clamp(Math.min(w,h)/span,minZoom,maxZoom)
    constrain()
  })
  // A zoom button loses focus when the limit disables it. Keep arrow keys
  // inside the map in that state as well, before the walker sees them.
  window.addEventListener('keydown',e=>{
    if (!panel.open) return
    e.stopPropagation()
    if (e.target===sites) return
    if (e.key==='+' || e.key==='=') change(1.55)
    else if (e.key==='-') change(1/1.55)
    else if (e.key==='Home') all()
    else if (e.code==='KeyM' && !e.repeat) panel.close()
    else if (e.key.startsWith('Arrow')){
      fit=false
      const step=50/zoom
      if(e.key==='ArrowLeft') cx-=step
      if(e.key==='ArrowRight') cx+=step
      if(e.key==='ArrowUp') cy-=step
      if(e.key==='ArrowDown') cy+=step
      constrain()
    } else return
    e.preventDefault()
  },true)
  panel.onclose=()=>{
    clearSite()
    fingers.clear()
    cancelAnimationFrame(frame)
    frame=0
    canvas.width=canvas.height=1
  }
  panel.onclick=e=>{ if(e.target===panel) panel.close() }
  panel.style.setProperty('--north',north+'rad')
  new ResizeObserver(resize).observe(canvas)
  return ()=>{
    spot.textContent = walker.place + (walker.upper ? ' / Above ground' : '')
    fit=true
    panel.showModal()
    resize()
    if (walker.x<0 || walker.y<0 || walker.x>850 || walker.y>672) locate()
    else if (zoom<.43) {
      // A page-wide fit leaves most phones with tiny or illegible streets.
      // Start with several blocks around Mei. Full city always fits both estates.
      fit=false
      zoom=Math.max(.78,Math.min(w,h)/290)
      cx=walker.x
      cy=walker.y
      constrain()
    }
  }
}
