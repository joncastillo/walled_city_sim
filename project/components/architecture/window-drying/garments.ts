import * as T from 'three'
import { foldAt } from '../../household/line-wash/panel'

// x runs along the shoulder or waistband, y down from the pole, z through the cloth.
export type Local = (x: number, y: number, z: number) => T.Vector3
export type Grid = (across: number, down: number, sample: (u: number, v: number) =>
  [T.Vector3, T.Color, number, number, number]) => void
export type Garment = 'shirt' | 'trousers' | 'towel'

const light = ['#d4c9ad','#dbd6c8','#b4c1bf','#afa5b4','#98a9ba','#b97759','#b8a398','#c5b280']
const heavy = ['#394253','#3d4444','#6e655e','#465872']
const stripe = new T.Color('#795959')
const { sin, cos, PI } = Math

// Build the two sides on the same folds. The side seams meet. The legs part
// below the seat and the inside of a towel has a shorter drop than the outside.
export function garment(grid: Grid, at: Local, type: Garment, wide: number, drop: number,
  seed: number, hanging: boolean, fine: boolean) {
  const colors = type==='trousers' ? heavy : light
  const dye = new T.Color(colors[seed%colors.length])
  const binding = dye.clone().lerp(stripe,.46)
  const phase = seed%541
  const slope = .053*sin(phase), half = wide/2
  const place = (x: number, y: number, z: number) => {
    const free = Math.max(0,y-(hanging ? .212 : .012))
    const fall = free/(drop-(hanging ? .212 : .012))
    const ripple = 1.42*foldAt(x,free,phase)+fall*.018*sin(13*x+phase+2*y)
    return at(x+fall*fall*.014*cos(phase+3*y),y+fall*(x*slope+.006*sin(18*x+phase)),z+ripple)
  }
  const shade = (x: number, y: number) =>
    .93+.065*sin(31*x+phase+3*y)+.035*cos(69*x-9*y)-.16*Math.exp(-Math.max(0,y)*15)
  const cols = fine ? 18 : 10
  if (type==='towel') {
    // One continuous length over the crown, with a woven border on both hems.
    const radius = .021
    const rows = fine ? 11 : 6, arc = fine ? 6 : 3
    const total = rows*2+arc
    grid(cols,total,(u,v) => {
      const j = Math.round(v*total)-rows, front = j>0
      const angle = PI*Math.min(1,Math.max(0,j/arc))
      const distance = j<0 ? -j/rows : Math.max(j-arc,0)/rows
      const y = distance*drop*(front ? 1 : .61)-sin(angle)*radius
      const x = (u-.5)*wide
      const z = -radius*cos(angle)*(1+.39*distance)
      const stitch = distance>.99 || u===0 || u===1
      const stripe = Math.abs(distance-.83)<.043 || seed%3===1 && Math.abs(distance-.67)<.037
      const color = stripe ? binding : dye
      return [place(x,y,z),color,shade(x,y)*(stitch ? .71 : 1),x*4,(front ? y : -y)*4]
    })
    return
  }

  // The top of a pegged garment rests against the outer face of the rod.
  const peg = hanging ? 0 : .022
  for (const face of [-1,1]) {
    function cut(w: number,h: number,point: (u: number,v: number) => number[]) {
      grid(w,h,(a,v) => {
        const [x,y,thickness,stitch] = point(face>0 ? a : 1-a,v)
        return [place(x,y,peg+face*thickness),dye,shade(x,y)*stitch,x*4,y*4]
      })
    }
    if (type==='trousers') {
      const seam = (x: number) => .014*sin(PI*Math.abs(x)/half)
      const seat = drop*.286
      cut(cols,fine ? 6 : 3,(u,v) => {
        const x = (2*u-1)*half*(.93+.07*v)
        const y = seat*v+.009*(1-v)*sin(PI*u)
        return [x,y,seam(x)*v+.005*(1-v),v<.1 || u===0 || u===1 ? .63 : 1]
      })
      for (const side of [-1,1]) {
        cut(cols/2,fine ? 10 : 6,(u,v) => {
          const inner = v*.032, outer = half*(1-.147*v)
          const x = side>0 ? inner+(outer-inner)*u : -outer+(outer-inner)*u
          const y = seat+v*(drop-seat)*(side===1 ? .96 : 1)
          const knee = Math.max(0,1-Math.hypot((u-.5)*1.8,(v-.44)*3))
          return [x,y,(1-v)*seam(x)+v*.017*sin(PI*u),v===1 || u===0 || u===1 ? .68 : 1+.24*knee]
        })
      }
      continue
    }

    // Sleeves share the first rows of the side seams. A dropped neckline,
    // turned cuffs and centre fastening distinguish shirts from linen.
    const width = (v: number) => half*(.93+.07*v-.06*sin(PI*v))
    const neck = (u: number) => (face>0 ? .055 : .018)*Math.max(0,1-Math.abs(u-.5)*5)
    const start = (u: number) => (hanging ? .117+.082*Math.abs(2*u-1) : .004)+neck(u)
    const rows = fine ? 12 : 8
    cut(cols,rows,(u,v) => {
      const x = width(v)*(2*u-1), y = start(u)*(1-v)+drop*v
      const seam = v===0 || v===1 || u===0 || u===1 || face===1 && Math.abs(u-.5)<.02
      const check = seed%4===0 && (Math.abs(u-.28)<.02 || Math.abs(u-.72)<.02)
      const depth = (.022+.011*cos(4*v+phase))*sin(PI*u)
      return [x,y,hanging ? depth : depth*Math.min(1,.19+8*v),seam ? .6 : check ? .66 : 1]
    })
    for (const side of [-1,1]) {
      cut(fine ? 4 : 3,rows/4,(u,v) => {
        const reach = side>0 ? u : 1-u
        const x = side*(width(v/4)+(.089-.027*v)*reach)
        const y = start(0)*(1-v/4)+drop*v/4+(.066+.047*v)*reach
        return [x,y,.013*sin(PI*reach),reach===1 || v===1 ? .64 : 1]
      })
    }
  }
}
