import * as T from 'three'
import walls from './data/walls.json'
import floors from './data/floors.json'
import doors from './data/doors.json'
import finishes from './data/finishes.json'
import { Blocks, type Surface } from './surfaces'
import { fittings } from './fittings'
import { windowUnits, type WindowUnit } from './window-units'
import { windowDrying, type DryingPlace } from './window-drying'
import { frames, panel, type Aperture } from './facade'
import { balconyDoors } from './balcony-doors'
import access from './data/balcony-doors.json'
import cases from './data/window-units.json'
import racks from './data/window-drying.json'
import { old, plaster } from './compound'

const tint = (value: string) => new T.Color(value)
const cement = ['#d4c8af','#b9b3a2','#a8ada6','#bdba9c','#b4aaa0','#c6b9a8'].map(tint)
const shutters = ['#417170','#684d41','#376469','#596153','#454f55','#83644b'].map(tint)
// Bare decks are provisional. Reserve sheet metal for short covered spans.
const decks = ['#d9deeb','#e1dddf','#c6cbd3','#cbd6dc','#d5d4d7','#dadfdd'].map(tint)
const edge = ['#c3c1ba','#aaaba6','#cbc5b7','#b5b6ae'].map(tint)
const band = tint('#777469')
const rim = tint('#847969'), white = tint('#ffffff')

// The wall pictures already have the colour of an ordinary old wall. A coat is measured against that.
const ordinary = tint('#bcb29a'), coats = new Map(finishes.map(one => [one.lot,one]))
function shade(color: string) {
  const paint = tint(color)
  for (const part of ['r','g','b'] as const) paint[part] = Math.min(1.5,paint[part]/ordinary[part])
  return paint
}

// Storeys counted on photographs or in the survey set the window rows of their building.
const counted = new Map(floors.filter(one => one.basis !== 'height').map(one => [one.lot,one]))

function seed(key: string) {
  let s = 17
  for (let i=0; i<key.length; i++) s = (s*37 + key.charCodeAt(i)) >>> 0
  return s
}

export type WindowFittings = { units: WindowUnit[], drying: DryingPlace[], distant?: string[] }

function masonry(out: Blocks, include: ((key: string) => boolean) | undefined, raisedScreen: boolean,
  fitted: Map<string,Aperture[]>) {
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
    const top = out.at(sheet ? 'sheet' : lot.kind === 'wall' ? 'deck' : parapet ? 'ledge' : 'roof',ring)
    const deck = sheet ? white : decks[n%decks.length]
    for (const shape of lot.base) top.cap(shape,lot.y,3.6,band,true)
    top.mark(part,ring,lot.y)
    // A tiled roof covers the old yamen houses.
    if (!old.has(lot.id)) for (const shape of lot.top) top.cap(shape,lot.h,sheet ? 3.6 : lot.kind === 'wall' ? 5.5 : 2.6,deck)
    const roofFace = lot.kind === 'estate' || (lot.kind === 'wall' && lot.h === decksAt.get(lot.id))
    top.mark(roofFace ? building+'/roof' : part,ring,lot.h)
    const foot = out.at('wall',ring)
    const color = estate ? white : old.has(lot.id) ? plaster : cement[n%cement.length]
    const windows = lot.kind==='wall' ? fitted.get(lot.id) : undefined
    const front = windows ? 'facade-fitted' : 'facade'
    const face = estate ? 'estate' : front+n%4
    // Ledges are bare weathered concrete, unlike the painted walls below.
    const rough = parapet ? out.at('ledge',ring) : foot
    const high = lot.h > 3.25 ? out.at(face,ring) : undefined
    const trim = windows ? out.at('thin',ring) : undefined
    const wall = coats.get(lot.like ?? lot.id)
    const painted = { old:wall && !estate ? shade(wall.base) : white, added:wall && !estate ? wall.top : [] }
    const extra = painted.added.reduce((sum,[storeys]) => sum+Number(storeys),0)
    // Later storeys were built by other people, so they have other windows.
    const newer = extra && high ? out.at(front+(n+1)%4,ring) : undefined
    const sides = raisedScreen && lot.underScreen ? [...lot.side,...lot.underScreen] : lot.side
    for (const [ax,az,bx,bz,y,h] of sides) {
      const width = Math.hypot(bx-ax,bz-az)
      if (width < .0001) continue
      if (parapet) {
        rough.side(ax,az,bx,bz,y,h,edge[n%edge.length],2.6,0,(h-y)/2.6,.7,1)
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
      // Each picture shows four windows. A narrow wall gets fewer, not thinner ones, which leaves room for pipes between
      // them. Photographs show no thick pipe across a window. services.py places pipes on the same spacing.
      const shown = estate ? 1 : 4, units = Math.max(1, Math.round(width/(estate ? 11.5 : 2.5)))
      // Sample the upper six storeys repeatedly without wrapping a ground
      // shop up the facade. Align each run to the estimated floor pitch.
      const pitch = estate ? 2.75 : 2.74
      const base = Math.max(y,floor)
      const known = counted.get(lot.id)
      const count = known?.h === h && base === 3.25 ? known.rows : Math.max(1,Math.round((h-base)/pitch)), size = (h-base)/count
      const rows = estate ? 4 : 6
      const run = (surface: Surface, from: number, to: number, paint: T.Color) => {
        for (let j=from; j<to; j+=rows) {
          const part = Math.min(rows,to-j)
          const lo = base+size*j, hi = lo+size*part
          if (trim && windows) frames(trim,ax,az,(bx-ax)/units,(bz-az)/units,lo,size,units,part,n+j,windows)
          for (let k=0; k<units; k+=shown) {
            const dx = (bx-ax)/units, dz = (bz-az)/units, end = Math.min(units,k+shown)
            const start = estate ? 0 : .154
            panel(surface,windows,ax+dx*k,az+dz*k,ax+dx*end,az+dz*end,lo,hi,paint,
              width/units*shown,start,start+part*(estate ? .25 : .123),h,(n+Number(surface===newer))%4)
          }
        }
      }
      // Only walls that reach the roof carry the added storeys.
      const old = newer && h === lot.h ? Math.max(0,count-extra) : count
      run(high,0,old,painted.old)
      let level = count
      if (newer && old < count) for (const [storeys,color] of painted.added) {
        const from = Math.max(old,level-Number(storeys))
        run(newer,from,level,shade(String(color)))
        level = from
      }
    }
    // A span borrows the adjoining finish, but has no independent addition record.
    newer?.mark(lot.like ? part : building+'/added-storeys',ring,lot.h-extra*1.37)
    foot.mark(part,ring,(lot.y+lot.h)/2)
    trim?.mark(part,ring,(lot.y+lot.h)/2)
    if (parapet) rough.mark(part,ring,(lot.y+lot.h)/2)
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

export function shells(out: Blocks, include?: (key: string) => boolean, raisedScreen = true, extra?: WindowFittings) {
  // A study can fit another building without changing the persistent map's records.
  const units = extra ? [...cases,...extra.units] : cases
  const drying = extra ? [...racks,...extra.drying] : racks
  const fitted = new Map<string,Aperture[]>()
  for (const name of extra?.distant ?? []) fitted.set(name,[])
  const holes = [...units,...access]
  for (const { lot } of [...holes,...drying]) if (!fitted.has(lot)) fitted.set(lot,[])
  for (const hole of holes) fitted.get(hole.lot)!.push(hole)
  masonry(out,include,raisedScreen,fitted)
  doorsAtStreet(out,include)
  balconyDoors(out,include,raisedScreen)
  const distant = new Set(extra?.distant)
  const near = (r: { lot: string }) => raisedScreen && !distant.has(r.lot)
  for (const fine of [true,false]) {
    windowUnits(out,include,fine,units.filter(r => near(r)===fine))
    windowDrying(out,include,fine,drying.filter(r => near(r)===fine))
  }
  fittings(out,include)
}
