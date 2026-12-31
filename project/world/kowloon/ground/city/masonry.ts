import * as T from 'three'
import walls from './data/walls.json'
import floors from './data/floors.json'
import doors from './data/doors.json'
import { Blocks } from './surfaces'
import { fittings } from './fittings'
import { old, plaster } from './compound'

const tint = (value: string) => new T.Color(value)
const cement = ['#d4c8af','#b9b3a2','#a8ada6','#bdba9c','#b4aaa0','#c6b9a8'].map(tint)
const shutters = ['#417170','#684d41','#376469','#596153','#454f55','#83644b'].map(tint)
// Bare decks are provisional. Reserve sheet metal for short covered spans.
const decks = ['#d9deeb','#e1dddf','#c6cbd3','#cbd6dc','#d5d4d7','#dadfdd'].map(tint)
const band = tint('#777469')
const rim = tint('#847969'), white = tint('#ffffff')

// Storeys counted on photographs or in the survey set the window rows of their building.
const counted = new Map(floors.filter(one => one.basis !== 'height').map(one => [one.lot,one]))

function seed(key: string) {
  let s = 17
  for (let i=0; i<key.length; i++) s = (s*37 + key.charCodeAt(i)) >>> 0
  return s
}

function masonry(out: Blocks, include: ((key: string) => boolean) | undefined, raisedScreen: boolean) {
  const decksAt = new Map<string,number>()
  for (const lot of walls) {
    if (lot.kind === 'wall' || lot.kind === 'estate')
      decksAt.set(lot.id,Math.max(lot.h,decksAt.get(lot.id) ?? 0))
  }
  for (const lot of walls) {
    if (include && !include(lot.id)) continue
    const ring = lot.at, n = seed(lot.like ?? lot.id)
    const estate = lot.kind === 'estate' || lot.kind === 'podium'
    const parapet = lot.kind === 'parapet' || lot.kind === 'enclosure'
    const sheet = lot.kind === 'cover'
    const building = 'building/'+lot.id
    const feature = lot.feature ?? 'parapet'
    const part = sheet ? 'overhead/'+lot.id : parapet ? building+'/roof/'+feature : building+'/walls'
    const top = out.at(sheet ? 'sheet' : 'roof',ring)
    const deck = sheet ? white : decks[n%decks.length]
    for (const shape of lot.base) top.cap(shape,lot.y,3.6,band,true)
    top.mark(part,ring,lot.y)
    // A tiled roof covers the old yamen houses.
    if (!old.has(lot.id)) for (const shape of lot.top) top.cap(shape,lot.h,sheet ? 3.6 : 2.6,deck)
    const roofFace = lot.kind === 'estate' || (lot.kind === 'wall' && lot.h === decksAt.get(lot.id))
    top.mark(roofFace ? building+'/roof' : part,ring,lot.h)
    const foot = out.at('wall',ring)
    const color = estate ? white : old.has(lot.id) ? plaster : cement[n%cement.length]
    const face = estate ? 'estate' : 'facade'+n%4
    const high = lot.h > 3.25 ? out.at(face,ring) : undefined
    const sides = raisedScreen && lot.underScreen ? [...lot.side,...lot.underScreen] : lot.side
    for (const [ax,az,bx,bz,y,h] of sides) {
      const width = Math.hypot(bx-ax,bz-az)
      if (width < .0001) continue
      if (parapet) {
        foot.side(ax,az,bx,bz,y,h,cement[n%cement.length],3.25,0,(h-y)/3.25,.78,1)
        continue
      }
      // The bottom at street level carries the mapped doors, not the
      // painted shops on the first storey of the distant facade texture.
      // Storeys over a lane carry on the windows of the building beside them.
      const floor = h < 5 || width < (lot.like ? 1 : 1.75) ? h : 3.25
      if (y < floor) {
        const end = Math.min(floor,h)
        const lift = (v: number) => .54 + .36*Math.min(1,v/2.4)
        foot.side(ax,az,bx,bz,y,end,color,3.25,y/3.25,end/3.25,lift(y),lift(end))
      }
      if (!high || h <= floor) continue
      const columns = Math.max(1, Math.round(width/(estate ? 11.5 : 10)))
      // Sample the upper six storeys repeatedly without wrapping a ground
      // shop up the facade. Align each run to the estimated floor pitch.
      const pitch = estate ? 2.75 : 2.74
      const base = Math.max(y,floor)
      const known = counted.get(lot.id)
      const count = known?.h === h && base === 3.25 ? known.rows : Math.max(1,Math.round((h-base)/pitch)), size = (h-base)/count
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
    }
    foot.mark(part,ring,(lot.y+lot.h)/2)
    high?.mark(part,ring,(lot.y+lot.h)/2)
  }
}

function doorsAtStreet(out: Blocks, include?: (key: string) => boolean) {
  for (const door of doors) {
    if (include && !include(door.lot)) continue
    const [x,z,u,v,w,depth,head] = door.at
    const surface = out.at('metal',door.at), color = shutters[seed(door.id)%shutters.length]
    // Local u runs along the traced edge, with the room on the left.
    function face(left: number,right: number,lo: number,hi: number,inset: number,paint: T.Color) {
      surface.side(x+left*u-v*inset,z+left*v+u*inset,x+right*u-v*inset,z+right*v+u*inset,
        lo,hi,paint,1.4,lo/1.4,hi/1.4,.62,.96)
    }
    const l = -w/2, r = w/2
    // The doorway is open. Its leaf stands inside, turned back from the frame.
    const turn = 1.35, reach = (w-.09)/2, cos = Math.cos(turn), sin = Math.sin(turn)
    const swing = new T.Vector3(u*cos-v*sin,0,v*cos+u*sin)
    const leaf = new T.Vector3(x+(l+.045)*u-v*(depth+.03),0,z+(l+.045)*v+u*(depth+.03)).addScaledVector(swing,reach)
    surface.member(leaf.clone().setY(.06),leaf.clone().setY(head-.08),swing,.035,reach*2,color,1.4)
    face(l,l+.044,0,head,depth-.022,rim)
    face(r-.044,r,0,head,depth-.022,rim)
    face(l,r,head-.06,head,depth-.022,rim)
    face(l,r,0,.054,depth-.026,band)
    surface.mark('building/'+door.lot+'/walls/'+door.id,[x,z],head/2,door.lot+' entrance '+door.id)
  }
}

export function shells(out: Blocks, include?: (key: string) => boolean, raisedScreen = true) {
  masonry(out,include,raisedScreen)
  doorsAtStreet(out,include)
  fittings(out,include)
}
