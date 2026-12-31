import * as T from 'three'
import drains from './data/drains.json'
import pipes from './data/pipes.json'
import runs from './data/runs.json'
import { Blocks, edges } from './surfaces'

// Drains, sewage pipes, water pipes and power cables. Films show what they look like; tools/city/services.py
// estimates where they went.
const tint = (color: string) => new T.Color(color)
const mud = tint('#4d5148'), cement = tint('#8d897c')
const iron = ['#8f8b80','#6f6a60','#8a7a68','#7b8278'].map(tint)
const zinc = tint('#b9bcb6'), rubber = tint('#26262a'), box = tint('#8d3b30')
const sink = -.11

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

  pipes.forEach(({ id, at: [x,z], out: [nx,nz], side, h, floors }, index) => {
    const batch = out.at('metal',[x,z]), along = new T.Vector3(-nz*side,0,nx*side), wall = new T.Vector3(-nx,0,-nz)
    // One wall can carry the sewage pipe, a water pipe and a cable. Offsets run along the wall and out from it.
    const spot = (y: number, a = 0, o = 0) => new T.Vector3(x,y,z).addScaledVector(along,a).addScaledVector(wall,-o)
    const color = iron[index%iron.length], pitch = h/floors, name = id.replace(/soil-\d+$/,''), n = id.match(/\d+$/)![0]
    batch.tube([spot(-.1),spot(h+.9)],.055,color,8)
    if (fine) for (let i=0; i<floors; i++) {
      const y = i*pitch
      batch.tube([spot(y+.9),spot(y+1)],.07,color,8)
      // The branch from the toilet above leaves under its floor and slopes to the main pipe.
      if (i) batch.tube([spot(y-.3),spot(y-.16,.3),spot(y-.14,.3,-.12)],.042,color,6)
    }
    batch.mark(id,[x,z],h/2)
    batch.tube([spot(2.55,-.13,-.055),spot(h+.5,-.13,-.055)],.018,zinc,5)
    batch.mark(name+'water-'+n,[x,z],h/2)
    batch.member(spot(1.5,-.27,-.03),spot(1.84,-.27,-.03),wall,.22,.11,box,.8)
    batch.mark(name+'meter-'+n,[x,z],1.7)
    batch.tube([spot(1.84,-.24,-.065),spot(h-.6,-.24,-.065)],.02,rubber,5)
    if (fine) for (let i=1; i<floors; i++) {
      const y = i*pitch+1.9
      if (y < h-.6) batch.tube([spot(y,-.24,-.065),spot(y+.1,-.3,-.065),spot(y+.1,-.3,-.11)],.009,rubber,3)
    }
    batch.mark(name+'power-'+n,[x,z],h/2)
  })
}
