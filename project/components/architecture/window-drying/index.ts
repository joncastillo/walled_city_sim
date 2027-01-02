import * as T from 'three'
import { garment, type Garment, type Grid, type Local } from './garments'

type Frame = {
  tube: (path: T.Vector3[], radius: number, color: T.Color, sides: number, scale: number, capped: boolean) => void
  member: (a: T.Vector3, b: T.Vector3, normal: T.Vector3, gauge: number, depth: number, color: T.Color, scale: number) => void
}
export type Mount = { at: number[], out: number[], y: number, width: number, depth: number, drop: number, kind: string, seed: number }

const bamboo = new T.Color('#b99b66'), node = new T.Color('#896e43'), metal = new T.Color('#77766c')
const iron = new T.Color('#4b514e'), worn = new T.Color('#665046'), wire = new T.Color('#88857a')
const pegs = ['#bbb08a','#506765','#895342','#be9259'].map(tint=>new T.Color(tint))

// y is the centre of the drying pole below the sill. +u is along the wall,
// +d faces the street. The frame and garments share the same pole centres.
export function windowRack(frame: Frame, cloth: {grid: Grid}, mount: Mount, fine: boolean) {
  const { at:[x,z], out:[nx,nz], y, depth, width, drop, seed, kind } = mount
  const half = width/2, edge = half-.075
  const side = new T.Vector3(-nz,0,nx), out = new T.Vector3(nx,0,nz)
  const at: Local = (u,down,d) => new T.Vector3(x-nz*u+nx*d,y-down,z+nx*u+nz*d)
  const bar = (a: T.Vector3,b: T.Vector3,direction: T.Vector3,w: number,h: number,color: T.Color) =>
    frame.member(a,b,direction,w,h,color,.4)
  const rod = (a: T.Vector3,b: T.Vector3,r: number,color: T.Color) =>
    frame.tube([a,b],r,color,fine ? 8 : 5,.5,true)
  const rack = kind==='rack'
  for (const sign of [-1,1]) {
    const u = sign*edge
    bar(at(u,-.029,.013),at(u,.381,.013),out,.052,.022,worn)
    bar(at(u,.035,.024),at(u,.035,depth+.023),side,.032,.032,iron)
    bar(at(u,.337,.024),at(u,.048,depth*.78),side,.024,.024,worn)
    if (fine) {
      for (const h of [-.006,.351]) rod(at(u,h,.023),at(u,h,.036),.009,metal)
      bar(at(u,-.034,depth+.027),at(u,.05,depth+.027),side,.014,.028,iron)
    }
  }
  const stick = (local: Local,span: number) => {
    rod(local(-span/2,0,0),local(span/2,0,0),.019,bamboo)
    if (fine) for (let u=-span/2+.105; u<span/2-.03; u+=.305)
      rod(local(u-.006,0,0),local(u+.006,0,0),.0205,node)
  }
  const grid: Grid = (u,v,sample) => cloth.grid(u,v,sample)
  function dress(local: Local, item: Garment, w: number, h: number, n: number, hanger=false) {
    const variation = (seed+37*n)%65521
    garment(grid,local,item,w,Math.min(drop-.018,h),variation,hanger,fine)
    if (item==='towel') return
    if (hanger) {
      // A wire hook saddles the rod. Its shoulders sit inside the shirt.
      const span = w*.36
      const path = [[-.024,.012],[-.022,-.011],[0,-.016],[.018,-.009],[.018,.012],[0,.037],[0,.119],
        [-span,.19],[span,.19],[0,.119]]
      frame.tube(path.map(([u,v]) => local(u,v,0)),.0038,wire,fine ? 6 : 4,.5,true)
      return
    }
    for (const sign of [-1,1]) {
      const u = sign*w*.366, tint = pegs[(variation+sign+1)%pegs.length]
      const axis = local(1,0,0).sub(local(0,0,0))
      bar(local(u,-.052,.017),local(u,.052,.026),axis,.012,.014,tint)
      if (fine) {
        bar(local(u,-.052,-.028),local(u,.051,.014),axis,.011,.014,tint)
        rod(local(u-.01,-.022,.002),local(u+.01,-.022,.002),.005,metal)
      }
    }
  }

  if (rack) {
    // The deep rack has outward rods carried between two cross rails.
    for (const d of [.064,depth]) bar(at(-edge,.004,d),at(edge,.004,d),out,.03,.03,iron)
    const gap = (width-.46)/3
    const slots = [-1.5,-.5,.5,1.5].map(j=>j*gap)
    for (const u of slots) rod(at(u,0,.064),at(u,0,depth),.014,metal)
    if (gap>.34) for (const u of [-gap,0,gap]) rod(at(u,0,.064),at(u,0,depth),.011,metal)
    const mirror = seed%2 ? -1 : 1
    const along = (u: number,centre: number): Local => (s,h,d) => at(u+d,h,centre+s)
    const place = (n: number) => slots[mirror===1 ? n : 3-n]
    // Side-on items leave a full station either side of the hanger.
    const shift = (seed%7-3)*.018
    dress(along(place(0),depth*(.56+shift)),'trousers',.35,.864+shift,1)
    dress((s,h,d) => at(place(2)+s,h,(.69-shift)*depth+d),'shirt',Math.min(.424,gap*1.35),.786-shift,2,true)
    if (gap>.34) dress(along(place(3),depth*.41),'towel',.38,.43,3)
    if (seed%3!==1) dress(along(place(1),depth*.38),'towel',.346,.57,4)
  } else {
    // A pole laid across two short brackets, often with another behind.
    const across = (u: number,d: number): Local => (s,h,o) => at(u+s,h,d+o)
    stick(across(0,depth),width)
    const mirror = seed%2 ? -1 : 1
    const gap = (width-.34)/3
    if (width>1.66) {
      const short = seed%5===1
      dress(across(-gap*mirror,depth),short ? 'towel' : 'trousers',.36,short ? .47 : .91,0)
      dress(across(.022*mirror,depth),'shirt',.382,.66,1)
      dress(across((gap+.038)*mirror,depth),'towel',.29,.536,4)
    } else {
      dress(across(-width*.186,depth),'shirt',.354,.642,1)
      dress(across(width*.196,depth),'towel',.32,.48,2)
    }
    if (depth>.51 && seed%4!==1) {
      stick(across(0,.235),width)
      dress(across(mirror*width*.18,.235),'towel',.486,.383,5)
    }
  }
}
