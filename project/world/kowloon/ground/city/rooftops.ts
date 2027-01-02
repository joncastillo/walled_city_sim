import * as T from 'three'
import aerials from './data/aerials.json'
import balconies from './data/balconies.json'
import access from './data/balcony-doors.json'
import { balconyMetal } from './balcony-metal'
import crossings from './data/crossings.json'
import leads from './data/leads.json'
import { levels } from './services'
import { Blocks, type Surface } from './surfaces'

// Balcony cages, aerials and the ways across the roofs. tools/city/rooftops.py places them.
const tint = (color: string) => new T.Color(color)
const paints = ['#4c6a5d','#456470','#6e4236','#8d8a7e','#5a5f56','#5f6b53'].map(tint)
const slab = tint('#a8a296'), pole = tint('#8b8069'), rod = tint('#a9aba6'), rust = tint('#8a5a3c')
const board = tint('#a88a5e'), tin = tint('#b6b8b2'), wire = tint('#2a2a2c'), pale = tint('#b5a878')
const fitted = new Set(access.map(r => r.balcony))
const deep = .75, up = new T.Vector3(0,1,0)

export function rooftops(out: Blocks, fine = true) {
  for (const one of balconies) balcony(out,one,fine)
  const last = new Map<string,T.Vector3>()
  for (const one of aerials) {
    const top = aerial(out.at('thin',one.at),one,fine)
    // A slack lead joins the aerials of one roof.
    const before = last.get(one.lot)
    if (fine && before && before.distanceTo(top) < 9) {
      const low = before.clone().lerp(top,.5)
      low.y = Math.max(one.y+2.1,low.y-.5)
      out.at('thin',one.at).tube([before,low,top],.008,wire,3)
    }
    last.set(one.lot,top)
    out.at('thin',one.at).mark(one.id,one.at,one.y+one.h/2)
  }
  if (fine) for (const one of leads) {
    const batch = out.at('thin',[one.at[0],one.at[2]]), points: T.Vector3[] = []
    for (let i=0; i<one.at.length; i+=3) points.push(new T.Vector3(one.at[i],one.at[i+1],one.at[i+2]))
    batch.tube(points,.006,one.pale ? pale : wire,3)
    batch.mark(one.id,[one.at[0],one.at[2]],points[(one.rim ?? 1)+1].y)
  }
  for (const one of crossings) crossing(out,one)
}

function balcony(out: Blocks, { id, h, rows, levels: at, open, tint: paint, at: [ax,az,bx,bz] }: typeof balconies[number], fine: boolean) {
  const run = Math.hypot(bx-ax,bz-az), nx = (bz-az)/run*deep, nz = -(bx-ax)/run*deep
  const heights = levels(h,rows), color = paints[paint]
  const floor = out.at('wall',[ax,az]), bars = out.at('bars',[ax,az])
  const outline = [ax,az,bx,bz,bx+nx,bz+nz,ax+nx,az+nz]
  for (const level of at) {
    // An open balcony has a rail. A cage reaches the balcony above.
    const close = fitted.has(id+'-'+level), cage = !(open as number[]).includes(level)
    const y = heights[level], high = y+(cage ? 2.35 : 1.05)
    floor.cap([outline],y,2,slab)
    floor.cap([outline],y-.1,2,slab,true)
    const sides = [[ax,az,ax+nx,az+nz],[ax+nx,az+nz,bx+nx,bz+nz],[bx+nx,bz+nz,bx,bz]]
    for (const [px,pz,qx,qz] of sides) {
      floor.side(px,pz,qx,qz,y-.1,y+(fine || close ? .02 : .5),slab)
      if (fine !== close) bars.side(px,pz,qx,qz,y,high,color,.5,0,Math.round((high-y)/1.05))
    }
    if (close && (fine || cage)) {
      const batch = out.at('thin',[ax,az])
      balconyMetal(batch,[ax,az,bx,bz],y,cage,color,fine)
      batch.mark(id+'-'+level,[ax,az],y+1)
    }
    floor.mark(id+'-'+level,[ax,az],y)
    bars.mark(id+'-'+level,[ax,az],y+1)
  }
}

// One bamboo or metal pole with up to three combs of rods.
function aerial(batch: Surface, { at: [x,z], y, h, turn, heads, lean: [lx,lz], bend }: typeof aerials[number], fine: boolean) {
  // Most poles are bamboo, tied on in lengths, so they lean and bend.
  const top = new T.Vector3(x+lx,y+h,z+lz), knee = new T.Vector3(x+lx*.35+bend,y+h*.52,z+lz*.35-bend*.6)
  batch.tube([new T.Vector3(x,y,z),knee,top],.024,pole,4)
  for (let i=0; i<(fine ? heads : 1); i++) {
    const angle = turn+i*.35, along = new T.Vector3(Math.cos(angle),0,Math.sin(angle)), across = new T.Vector3(-along.z,0,along.x)
    const middle = top.clone().addScaledVector(up,-.12-i*.7), size = 1.7-i*.25
    const strip = (a: T.Vector3, b: T.Vector3) => batch.side(a.x,a.z,b.x,b.z,a.y-.009,a.y+.009,rod)
    strip(middle.clone().addScaledVector(along,-size/2),middle.clone().addScaledVector(along,size/2))
    for (let k=0; k<9; k++) {
      // Typhoons take a rod here and there.
      if ((k*7+i*3+Math.floor(h*100))%11 < 2) continue
      const spot = middle.clone().addScaledVector(along,(k/8-.5)*size), half = .4-k*.024
      strip(spot.clone().addScaledVector(across,-half),spot.clone().addScaledVector(across,half))
    }
  }
  // Two thin stays and the cable taped down the pole.
  if (fine) {
    for (const a of [turn+1.9,turn+4.2]) batch.tube([knee,new T.Vector3(x+Math.cos(a)*.42,y+.02,z+Math.sin(a)*.42)],.004,rod,3)
    const beside = knee.clone().add(new T.Vector3(.03,0,0))
    batch.tube([top.clone().add(new T.Vector3(.03,-.15,0)),beside,new T.Vector3(x,y+.04,z)],.006,wire,3)
  }
  return top
}

function crossing(out: Blocks, { id, kind, at: [ax,az,bx,bz], y: [low,high] }: typeof crossings[number]) {
  const batch = out.at(kind === 'sheet' ? 'sheet' : kind === 'plank' ? 'roof' : 'thin',[ax,az])
  const a = new T.Vector3(ax,low+.03,az), b = new T.Vector3(bx,high+.03,bz)
  const across = b.clone().sub(a).setY(0).normalize().cross(up)
  if (kind === 'ladder') {
    b.y = high+.7
    for (const side of [-.2,.2]) batch.tube([a.clone().addScaledVector(across,side),b.clone().addScaledVector(across,side)],.02,rust,4)
    for (let t=.3/(b.y-a.y); t<1; t+=.3/(b.y-a.y)) {
      const rung = a.clone().lerp(b,t)
      batch.tube([rung.clone().addScaledVector(across,-.2),rung.clone().addScaledVector(across,.2)],.013,rust,3)
    }
  } else if (kind === 'sheet') {
    // Two overlapping corrugated sheets.
    for (const [side,lift] of [[-.3,0],[.3,.02]]) batch.member(a.clone().addScaledVector(across,side).addScaledVector(up,lift),
      b.clone().addScaledVector(across,side).addScaledVector(up,lift),up,.66,.012,tin,1.2)
  } else for (const side of [-.26,0,.26])
    batch.member(a.clone().addScaledVector(across,side),b.clone().addScaledVector(across,side),up,.23,.04,board,1.2)
  batch.mark(id,[ax,az],Math.max(low,high))
}
