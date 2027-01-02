// Camera clearance follows the walls at shoulder height. Mei's feet still need a deck.
// Index once for survey play. A step checks only the nearby upright edges.
import walls from './data/walls.json'
import fittings from './data/roof-life.json'
import pipes from './data/pipes.json'

type Edge = { x:number,z:number,u:number,v:number,inv:number,lo:number,hi:number }
const grid = new Map<number,Edge[]>()
const tile = (x:number,z:number) => Math.floor(x/4)*65536+Math.floor(z/4)
const pad = .12

function edge(x:number,z:number,b:number,d:number,lo:number,hi:number) {
  if (hi<=5.9) return
  const u=b-x,v=d-z
  const e = {x,z,u,v,inv:1/(u*u+v*v || 1),lo,hi}
  for (let i=Math.floor((Math.min(x,b)-pad)/4); i<=Math.floor((Math.max(x,b)+pad)/4); i++)
    for (let j=Math.floor((Math.min(z,d)-pad)/4); j<=Math.floor((Math.max(z,d)+pad)/4); j++) {
      const k = tile(i*4,j*4)
      if (!grid.has(k)) grid.set(k,[])
      grid.get(k)!.push(e)
    }
}

function box(x:number,z:number,w:number,d:number,turn:number,lo:number,hi:number) {
  const c=Math.cos(turn), s=Math.sin(turn)
  let a=x-w*c/2+d*s/2,b=z-w*s/2-d*c/2
  for (const [u,v] of [[w*c,w*s],[-d*s,d*c],[-w*c,-w*s],[d*s,-d*c]]) {
    edge(a,b,a+u,b+v,lo,hi)
    a+=u
    b+=v
  }
}

for (const wall of walls) for (const side of wall.side)
  edge(side[0],side[1],side[2],side[3],side[4],side[5])
for (const r of fittings) {
  const [x,z,b,d] = r.at
  if (r.kind==='hut' && r.size) box(x,z,r.size[0],r.size[1],r.turn!,r.y,r.y+r.rise!)
  if (r.kind==='head') box((x+b)/2,(z+d)/2,b-x,d-z,0,r.y,r.y+r.rise!)
}
for (const {at:[x,z],out:[nx,nz],h,tank,side,tankOffset=0} of pipes) {
  if (tank) box(x-1.15*nx-tankOffset*side*nz,z-1.15*nz+tankOffset*side*nx,1,1,Math.atan2(nz,nx),h,h+1.42)
}

export function roofViewClear(x:number,z:number,y:number) {
  const rows = grid.get(tile(x,z))
  if (!rows) return true
  for (const r of rows) {
    if (y+1.03>r.hi || y+2.41<r.lo) continue
    const dx=x-r.x,dz=z-r.z
    const t=Math.max(0,Math.min(1,(dx*r.u+dz*r.v)*r.inv))
    if ((dx-t*r.u)**2+(dz-t*r.v)**2<pad*pad) return false
  }
  return true
}
