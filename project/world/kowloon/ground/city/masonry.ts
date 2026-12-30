import * as T from 'three'
import walls from './data/walls.json'
import covers from './data/covers.json'
import doors from './data/doors.json'
import { Blocks, edges } from './surfaces'

const tint = (value: string) => new T.Color(value)
const cement = ['#d4c8af','#b9b3a2','#a8ada6','#bdba9c','#b4aaa0','#c6b9a8'].map(tint)
const shutters = ['#417170','#684d41','#376469','#596153','#454f55','#83644b'].map(tint)
const roof = tint('#aeada5'), band = tint('#777469'), rebate = tint('#312e29')
const rim = tint('#847969'), latch = tint('#c3af82'), white = tint('#ffffff')

function seed(key: string) {
  let s = 17
  for (let i=0; i<key.length; i++) s = (s*37 + key.charCodeAt(i)) >>> 0
  return s
}

function masonry(out: Blocks) {
  for (const lot of walls) {
    const ring = lot.shape[0], y = lot.y, h = lot.h, n = seed(lot.id)
    const estate = lot.kind === 'estate' || lot.kind === 'podium'
    const top = out.at('roof',ring)
    if (y > 0) top.cap(lot.shape,y,3.6,band,true)
    // Internal joints have an identical closing plate on the storey above.
    if (h !== 2.12 && h !== 2.45 && h !== 3.25 && h !== 3.47) top.cap(lot.shape,h,3.6,roof)
    top.mark(lot.id,ring)
    const foot = out.at('wall',ring)
    const color = estate ? white : cement[n%cement.length]
    const face = estate ? 'estate' : 'facade'+n%4
    const high = h > 3.25 ? out.at(face,ring) : undefined
    edges(lot.shape,(ax,az,bx,bz) => {
      const width = Math.hypot(bx-ax,bz-az)
      if (width < .0001) return
      // The bottom at street level carries the mapped doors, not the
      // painted shops on the first storey of the distant facade texture.
      const floor = h < 5 || width < 1.75 ? h : 3.25
      if (y < floor) {
        const end = Math.min(floor,h)
        const lift = (v: number) => .54 + .36*Math.min(1,v/2.4)
        foot.side(ax,az,bx,bz,y,end,color,3.25,y/3.25,end/3.25,lift(y),lift(end))
      }
      if (!high || h <= floor) return
      const columns = Math.max(1, Math.round(width/(estate ? 11.5 : 10)))
      // Sample the upper six storeys repeatedly without wrapping a ground
      // shop up the facade. Align each run to the estimated floor pitch.
      const pitch = estate ? 2.75 : 2.74
      const base = Math.max(y,floor)
      const count = Math.max(1,Math.round((h-base)/pitch)), size = (h-base)/count
      const rows = estate ? 4 : 6
      for (let j=0; j<count; j+=rows) {
        const part = Math.min(rows,count-j)
        const lo = base+size*j, hi = lo+size*part
        for (let k=0; k<columns; k++) {
          const dx=(bx-ax)/columns,dz=(bz-az)/columns
          const start = estate ? 0 : .154
          high.side(ax+dx*k,az+dz*k,ax+dx*(k+1),az+dz*(k+1),lo,hi,white,
            width/columns,start,start+part*(estate ? .25 : .123),.64+.36*lo/h,.64+.36*hi/h)
        }
      }
    })
    foot.mark(lot.id,ring)
    high?.mark(lot.id,ring)
  }
}

function doorsAtStreet(out: Blocks) {
  for (const door of doors) {
    const [x,z,u,v,w,depth,head] = door.at
    const surface = out.at('metal',door.at), color = shutters[seed(door.id)%shutters.length]
    // Local u runs along the traced edge, with the room on the left.
    function face(left: number,right: number,lo: number,hi: number,inset: number,paint: T.Color) {
      surface.side(x+left*u-v*inset,z+left*v+u*inset,x+right*u-v*inset,z+right*v+u*inset,
        lo,hi,paint,1.4,lo/1.4,hi/1.4,.62,.96)
    }
    const l = -w/2, r = w/2
    face(l,r,.02,head,depth-.009,rebate)
    face(l+.045,r-.045,.06,head-.08,depth-.015,color)
    for (let j=.16; j<head-.12; j+=.16) face(l+.045,r-.045,j,j+.014,depth-.019,rebate)
    face(l,l+.044,0,head,depth-.022,rim)
    face(r-.044,r,0,head,depth-.022,rim)
    face(l,r,head-.06,head,depth-.022,rim)
    face(-.115,.115,.77,.80,depth-.026,latch)
    face(l,r,0,.054,depth-.026,band)
    surface.mark(door.id+' / '+door.lot,[x,z])
  }
}

export function shells(out: Blocks) {
  masonry(out)
  doorsAtStreet(out)
  for (const cover of covers) {
    const ring = cover.shape[0], surface = out.at('roof',ring)
    surface.cap(cover.shape,cover.y,2.8,roof,true)
    surface.cap(cover.shape,cover.h,2.8,roof)
    edges(cover.shape,(a,b,c,d) => surface.side(a,b,c,d,cover.y,cover.h,band))
    surface.mark(cover.id,ring)
  }
}
