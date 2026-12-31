import * as T from 'three'
import drains from './data/drains.json'
import floors from './data/floors.json'
import meters from './data/meters.json'
import party from './data/party.json'
import pipes from './data/pipes.json'
import runs from './data/runs.json'
import { Blocks, edges } from './surfaces'

// Drains, sewage pipes, water pipes and power cables. Films show what they look like; tools/city/services.py
// estimates where they went.
const tint = (color: string) => new T.Color(color)
const mud = tint('#4d5148'), cement = tint('#8d897c')
const iron = ['#8f8b80','#6f6a60','#8a7a68','#7b8278'].map(tint)
const zinc = tint('#b9bcb6'), rubber = tint('#26262a'), wood = tint('#8a6a45'), dial = tint('#6f7576'), glass = tint('#e9e6d6'), slab = tint('#b9b4a8'), plaster = tint('#a9a698')
const sink = -.11, mains = 2.86

export function services(out: Blocks, fine = true) {
  for (const { id, shape } of drains) {
    const channel = out.at('lane',shape[0])
    channel.cap(shape,sink,1.4,mud)
    // Reversed edges, so the sides face into the channel.
    edges(shape,(ax,az,bx,bz) => channel.side(bx,bz,ax,az,sink,-.005,cement,1.4))
    channel.mark(id,shape[0],sink)
  }

  for (const { id, kind, y, at } of runs) {
    const batch = out.at('metal',at), points: T.Vector3[] = []
    for (let i=0; i<at.length; i+=2) points.push(new T.Vector3(at[i],y,at[i+1]))
    const lift = (dy: number) => points.map(p => p.clone().setY(p.y+dy))
    if (kind === 'water') {
      batch.tube(points,.024,zinc)
      if (fine) batch.tube(lift(-.075),.017,zinc,5)
    } else {
      batch.tube(points,.030,rubber)
      if (fine) for (const [dy,r] of [[.055,.018],[-.05,.014]]) batch.tube(lift(dy),r,rubber,4)
    }
    batch.mark(id,at,y)
  }

  // Shared walls between neighbours, seen only through windows and doors.
  for (const { id, h, at } of party) {
    const batch = out.at('wall',at)
    for (let i=2; i<at.length; i+=2) batch.side(at[i-2],at[i-1],at[i],at[i+1],0,h,plaster)
    batch.mark(id,at,h/2)
  }

  for (const { id, shape, h, rows } of floors) {
    const batch = out.at('roof',shape[0])
    for (const [i,y] of [.03,...levels(h,rows)].entries()) {
      batch.cap(shape,y,2.6,slab)
      if (fine && i) {
        batch.cap(shape,y-.12,2.6,slab,true)
        // The edges of the stairwell and the toilet holes.
        edges(shape.slice(1),(ax,az,bx,bz) => batch.side(ax,az,bx,bz,y-.12,y,slab,2.6))
      }
      batch.mark(id+'/'+i,shape[0],y)
    }
  }

  for (const { id, at: [x,z], out: [nx,nz], h, count, rows } of meters) {
    const batch = out.at('metal',[x,z]), board = out.at('roof',[x,z]), wall = new T.Vector3(-nx,0,-nz)
    const spot = (y: number, a = 0, inward = 0) => new T.Vector3(x-nz*a-nx*inward,y,z+nx*a-nz*inward)
    const high = Math.ceil(count/4)*.27
    board.member(spot(1.2),spot(1.25+high),wall,.86,.025,wood,.8)
    // One meter for each floor. The main comes in through the wall above them.
    if (fine) for (let i=0; i<count; i++) {
      const a = -.3+(i%4)*.2, y = 1.27+Math.floor(i/4)*.27
      board.member(spot(y,a,.06),spot(y+.19,a,.06),wall,.13,.1,dial,.8)
      board.member(spot(y+.09,a,.112),spot(y+.16,a,.112),wall,.09,.006,glass,.8)
    }
    board.mark(id,[x,z],1.6)
    batch.tube([spot(mains,0,-.15),spot(mains,0,.03),spot(1.25+high,0,.03)],.026,rubber,5)
    batch.mark(id.replace('meters','main'),[x,z],mains)
    // The house cable climbs between the wall and the slabs, with a branch to each floor.
    const tops = levels(h,rows)
    batch.tube([spot(1.25+high,.36,.02),spot(tops.at(-1)!+1.7,.36,.02)],.02,rubber,5)
    if (fine) for (const y of tops) batch.tube([spot(y+1.7,.36,.02),spot(y+1.7,.36,.9)],.009,rubber,3)
    batch.mark(id.replace('meters','house-cable'),[x,z],h/2)
  }

  pipes.forEach(({ id, at: [x,z], out: [nx,nz], side, h, rows }, index) => {
    const batch = out.at('metal',[x,z]), along = new T.Vector3(-nz*side,0,nx*side)
    // One wall carries the sewage pipe and a water pipe. Offsets run along the wall and out from it.
    const spot = (y: number, a = 0, o = 0) => new T.Vector3(x+nx*o,y,z+nz*o).addScaledVector(along,a)
    const color = iron[index%iron.length], name = id.replace(/soil-\d+$/,''), n = id.match(/\d+$/)![0]
    batch.tube([spot(-.1),spot(h+.9)],.055,color,8)
    if (fine) for (const y of levels(h,rows)) {
      batch.tube([spot(y+.9),spot(y+1)],.07,color,8)
      // From the toilet hole in the slab, under the floor, to the main pipe.
      batch.tube([spot(y-.4),spot(y-.28,.3,-.705),spot(y+.02,.3,-.705)],.05,color,6)
    }
    batch.mark(id,[x,z],h/2)
    batch.tube([spot(2.62,-.13,-.055),spot(h+.5,-.13,-.055)],.018,zinc,5)
    batch.mark(name+'water-'+n,[x,z],h/2)
  })
}

// Slabs stand just below the painted window rows. services.py places the same levels.
export function levels(h: number, rows: number) {
  return Array.from({ length: rows },(_,i) => 2.45+(h-3.25)/rows*i)
}
