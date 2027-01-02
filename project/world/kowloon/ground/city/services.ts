import * as T from 'three'
import drains from './data/drains.json'
import floors from './data/floors.json'
import meters from './data/meters.json'
import party from './data/party.json'
import pipes from './data/pipes.json'
import coats from './data/finishes.json'
import runs from './data/runs.json'
import { meterBoard } from './meter-board'
import { Blocks, edges } from './surfaces'

// Drains, sewage pipes, water pipes and power cables. Films show what they look like; tools/city/services.py
// estimates where they went.
const tint = (color: string) => new T.Color(color)
const mud = tint('#4d5148'), cement = tint('#8d897c')
const iron = ['#8f8b80','#6f6a60','#8a7a68','#7b8278'].map(tint)
const zinc = tint('#b9bcb6'), rubber = tint('#26262a'), green = tint('#5f8a78'), vent = tint('#3d3a34'), slab = tint('#b9b4a8'), plaster = tint('#a9a698')
const brass = tint('#a8904e'), steel = tint('#a3a8a4'), bracket = tint('#77736a')
const sink = -.11, up = new T.Vector3(0,1,0)

export function channels(out: Blocks) {
  for (const { id, shape } of drains) {
    const channel = out.at('lane',shape[0])
    channel.cap(shape,sink,1.4,mud)
    // Reversed edges, so the sides face into the channel.
    edges(shape,(ax,az,bx,bz) => channel.side(bx,bz,ax,az,sink,-.005,cement,1.4))
    channel.mark(id,shape[0],sink)
  }
}

export function services(out: Blocks, fine = true) {
  channels(out)
  for (const { id, kind, y, indoor, at } of runs) {
    const batch = out.at('metal',at), points: T.Vector3[] = [], water = kind === 'water'
    for (let i=0; i<at.length; i+=2) points.push(new T.Vector3(at[i],y,at[i+1]))
    if (indoor) {
      // Under the ground floor ceiling, power above water.
      const low = points.map(p => p.clone().setY(water ? 2.17 : 2.26))
      const path = [points[0],...low,points.at(-1)!]
      batch.tube(path,water ? .02 : .018,water ? zinc : rubber,5)
      for (let i=1; i<points.length-1; i++) batch.tube([points[i],low[i]],water ? .02 : .018,water ? zinc : rubber,5)
      batch.mark(id,at,y)
      continue
    }
    const link = id.includes('/link/')
    if (water) {
      batch.tube(points,.024,zinc)
      if (fine && !link) batch.tube(points.map(p => p.clone().setY(y-.075)),.017,zinc,5)
    } else for (const [dy,r,slack] of fine ? [[0,.022,.015],[.05,.014,.022],[-.045,.012,.035],[-.02,.007,.06]] : [[0,.022,.02]])
      batch.tube(hang(points.map(p => p.clone().setY(y+dy)),link ? slack*2 : r < .01 ? slack : 0),r,rubber,r > .02 ? 5 : 3)
    if (fine && !link) for (let i=1; i<points.length; i++) {
      // A flat steel bracket back to the wall about every metre and a half. The wall is on the right of the run.
      const p = points[i-1], q = points[i], run = p.distanceTo(q), along = q.clone().sub(p).divideScalar(run || 1)
      const reach = water ? .175 : .19
      for (let d=Math.min(.4,run/2); d<run; d+=1.5) {
        const face = p.clone().addScaledVector(along,d)
        const back = face.clone().addScaledVector(new T.Vector3(-along.z,0,along.x),reach)
        batch.tube([face.setY(y-.03),back.setY(y-.03)],.008,bracket,3)
      }
    }
    batch.mark(id,at,y)
  }

  // Shared walls between neighbours, seen only through windows and doors.
  for (const { id, y, h, at } of party) {
    const batch = out.at('wall',at)
    for (let i=2; i<at.length; i+=2) batch.side(at[i-2],at[i-1],at[i],at[i+1],y,h,plaster)
    batch.mark(id,at,h/2)
  }

  for (const { id, lot, shape, h, rows, rail } of floors) {
    const batch = out.at('roof',shape[0])
    for (const [i,y] of [.03,...levels(h,rows)].entries()) {
      // Storeys over a lane have no floor at street level. The lane runs there.
      if (!i && lot.startsWith('over-')) continue
      batch.cap(shape,y,2.6,slab)
      if (fine && i) {
        batch.cap(shape,y-.12,2.6,slab,true)
        // The edges of the stairwell and the toilet holes.
        edges(shape.slice(1),(ax,az,bx,bz) => batch.side(ax,az,bx,bz,y-.12,y,slab,2.6))
      }
      batch.mark(id+'/'+i,shape[0],y)
    }
    if (fine && rail.length > 3) {
      const bars = out.at('bars',shape[0])
      levels(h,rows).forEach((y,i) => {
        for (let k=2; k<rail.length; k+=2) bars.side(rail[k-2],rail[k-1],rail[k],rail[k+1],y,y+.95,green,.5,0,1)
        bars.mark('building/'+lot+'/stair-rail/'+(i+1),shape[0],y+.5)
      })
    }
  }

  for (const bank of meters) meterBoard(out,bank,levels(bank.h,bank.rows),fine)

  const extra = new Map(coats.map(r => [r.lot,r.top]))
  pipes.forEach(({ id, lot, at: [x,z], out: [nx,nz], side, h, rows, inside, eave, tank, tankOffset = 0, downfeed }, index) => {
    const batch = out.at('metal',[x,z]), along = new T.Vector3(-nz*side,0,nx*side), wall = new T.Vector3(-nx,0,-nz)
    // One wall carries the sewage pipe and a water pipe. Offsets run along the wall and out from it.
    const spot = (y: number, a = 0, o = 0) => new T.Vector3(x+nx*o,y,z+nz*o).addScaledVector(along,a)
    const color = iron[index%iron.length], name = id.replace(/soil-\d+$/,''), n = id.match(/\d+$/)![0]
    // The sewage pipe goes underground. A cap near its foot is for clearing blocks.
    batch.tube([spot(-.2),spot(h+.95)],.055,color,8)
    if (fine) {
      batch.tube([spot(.42),spot(.42,0,inside ? -.12 : .1)],.045,color,6)
      batch.tube([spot(h+.95),spot(h+1.03)],.075,color,6)
      for (const y of levels(h,rows)) {
        batch.tube([spot(y+.9),spot(y+1)],.07,color,8)
        // Down from the pan, round the water trap, then a gentle fall to an angled joint.
        batch.tube([spot(y,.3,-.705),spot(y-.36,.3,-.705),spot(y-.4,.3,-.64),spot(y-.36,.3,-.57),spot(y-.24,.3,-.53),
          spot(y-.235,.3,-.46),spot(y-.26,.1,-.12),spot(y-.42)],.045,color,5)
      }
    }
    batch.mark(id,[x,z],h/2)
    // Keep the fill and the outlet separate. A secondary stack starts
    // below the same roof tank and has no branch to the street.
    const flats = levels(h,rows), pipe = name+'water-'+n, deck = h-.18
    const offset = downfeed ? -.111 : -.09
    const drop = (y: number) => spot(y,offset,-.055)
    if (tank) {
      const fill = (y: number) => spot(y,-.085,.01)
      const rise = [fill(2.62),fill(h+1.12)]
      if (tankOffset) rise.push(spot(h+1.12,tankOffset-.085,.01))
      rise.push(spot(h+1.12,tankOffset-.085,-.7))
      batch.tube(rise,.018,zinc,5)
      batch.mark(pipe,[x,z],h/2)
      if (fine) {
        batch.tube([fill(2.71),fill(2.79)],.025,brass,5)
        batch.mark(pipe+'/valve',[x,z],2.75)
      }
      const outlet = (y: number) => spot(y,tankOffset,-1.15)
      batch.tube([outlet(h+.22),outlet(deck)],.019,zinc,5)
      if (fine) batch.tube([outlet(h+.04),outlet(h+.12)],.031,brass,5)
      batch.mark(name+'tank-'+n+'/valve',[x,z],h+.08)
    }
    if (downfeed) {
      const line: T.Vector3[] = []
      for (let j=0;j<downfeed.length;j+=2) line.push(new T.Vector3(downfeed[j],deck,downfeed[j+1]))
      batch.tube([...line,drop(deck),drop(.63)],.016,zinc,5)
      batch.mark(tank ? pipe+'/downfeed' : pipe,[x,z],h/2)
      if (fine && !tank) {
        batch.tube([drop(deck-.12),drop(deck-.04)],.025,brass,5)
        batch.mark(pipe+'/valve',[x,z],deck-.08)
      }
    } else {
      // No local storage or pump position has been established here.
      batch.tube([drop(.63),drop(2.62),drop(flats.at(-1)!+.6)],.018,zinc,5)
      batch.mark(pipe,[x,z],h/2)
      if (fine) {
        batch.tube([drop(2.71),drop(2.79)],.025,brass,5)
        batch.mark(pipe+'/valve',[x,z],2.75)
      }
    }
    if (fine) for (const [i,y] of [.03,...flats].entries()) {
      batch.tube([drop(y+.6),spot(y+.6,offset,-.35)],.012,zinc,3)
      batch.tube([spot(y+.57,offset,-.3),spot(y+.67,offset,-.3)],.016,brass,4)
      batch.mark(pipe+'/floor-'+i,[x,z],y+.6)
    }
    if (tank) {
      const base = spot(h+.18,tankOffset,-1.15), out1 = out.at('sheet',[x,z])
      for (const s of [-.32,.32]) {
        out1.member(spot(h+.09,tankOffset-.5,-1.15+s),spot(h+.09,tankOffset+.5,-1.15+s),up,.1,.18,cement,1.4)
      }
      out1.member(base,base.clone().setY(h+1.2),wall,1,1,steel,1.4)
      out1.mark(name+'tank-'+n,[base.x,base.z],h+.7)
    }
    if (eave.length) {
      // Rain runs along the gutter under the roof edge and down its own pipe to the drain.
      const [ax,az,bx,bz] = eave
      batch.member(new T.Vector3(ax,h-.1,az),new T.Vector3(bx,h-.1,bz),wall,.09,.13,zinc,.8)
      batch.mark(name+'gutter-'+n,[x,z],h)
      batch.tube([spot(h-.12,.1,-.01),spot(.16,.1,-.01),spot(.07,.1,.07)],.034,zinc,5)
      batch.mark(name+'rain-'+n,[x,z],h/2)
    }
    if (fine && !inside) {
      const thin = out.at('thin',[x,z])
      const pitch = (h-3.25)/rows
      for (const [i,y] of flats.entries()) {
        // Each added storey group restarts the painted facade. Match masonry.ts and window_holes.py.
        let start = 0, level = rows
        for (const [count] of extra.get(lot) ?? []) {
          level = Math.max(0,level-Number(count))
          if (i>=level) { start = level; break }
        }
        const row = (i-start)%6
        const windowTop = y+.8+pitch*(1-.0263-(6-row)*.12516-.154-row*.123)/.123
        const top = (flats[i+1] ?? h)-.145
        const bottom = Math.max(windowTop+.035,top-.22)
        if (top-bottom<.08) continue
        const a = spot(bottom,.17,-.075), b = spot(bottom,.43,-.075), [p,q] = side > 0 ? [a,b] : [b,a]
        thin.side(p.x,p.z,q.x,q.z,bottom,top,vent)
        for (const ratio of [.2,.5,.8]) {
          const lift = bottom+(top-bottom)*ratio
          thin.side(p.x+nx*.01,p.z+nz*.01,q.x+nx*.01,q.z+nz*.01,lift,lift+.013,zinc)
        }
      }
      thin.mark(name+'vent-'+n,[x,z],h/2)
    }
  })
}

// Sag each long stretch of cable by a share of its length.
function hang(points: T.Vector3[], slack: number) {
  if (!slack) return points
  const out = [points[0]]
  for (let i=1; i<points.length; i++) {
    const a = points[i-1], b = points[i], run = a.distanceTo(b)
    for (const t of run > 1 ? [.2,.4,.6,.8] : []) {
      const p = a.clone().lerp(b,t)
      p.y -= 4*t*(1-t)*run*slack
      out.push(p)
    }
    out.push(b)
  }
  return out
}

// Slabs stand just below the painted window rows. services.py places the same levels.
export function levels(h: number, rows: number) {
  return Array.from({ length: rows },(_,i) => 2.45+(h-3.25)/rows*i)
}
