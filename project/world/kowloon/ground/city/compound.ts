import * as T from 'three'
import compound from './data/compound.json'
import { Blocks } from './surfaces'

// The old yamen buildings: gabled houses with tiled roofs, cream plaster and small green windows.
// tools/city/compound.py works out the slopes from the mapped outlines.
const tint = (color: string) => new T.Color(color)
const tile = tint('#8d7a68'), round = tint('#76675a'), frame = tint('#3f6b58'), pane = tint('#23282a'), sill = tint('#b9ab90')
export const plaster = tint('#f3dfb4')
export const old = new Set(compound.map(one => one.lot))

export function yamen(out: Blocks, fine = true) {
  for (const { id, lot, eave, slopes, ribs, ends, windows } of compound) {
    const at = [slopes[0][0],slopes[0][2]], roof = out.at('roof',at), wall = out.at('wall',at)
    for (const slope of slopes) roof.slope(slope,2.6,tile)
    if (fine) for (const [ax,ay,az,bx,by,bz] of ribs) {
      const a = new T.Vector3(ax,ay+.03,az), b = new T.Vector3(bx,by+.03,bz)
      roof.tube([a,b],.055,round,4)
    }
    roof.mark(id,at,eave+1)
    for (const [ax,az,atop,bx,bz,btop] of ends) wall.gable(ax,az,atop,bx,bz,btop,eave,plaster,3.25)
    windows.forEach(([x,y,z,nx,nz],i) => {
      const inward = new T.Vector3(-nx,0,-nz)
      const spot = (up: number, a: number, off: number) => new T.Vector3(x-nz*a+nx*off,y+up,z+nx*a+nz*off)
      roof.member(spot(0,0,.01),spot(1.1,0,.01),inward,.8,.02,pane,.8)
      for (const a of [-.4,0,.4]) roof.member(spot(0,a,.03),spot(1.1,a,.03),inward,.05,.04,frame,.8)
      for (const up of [0,.55,1.1]) roof.member(spot(up,-.42,.03),spot(up,.42,.03),inward,.05,.04,frame,.8)
      roof.member(spot(1.2,-.55,.09),spot(1.2,.55,.09),inward,.06,.18,sill,.8)
      roof.mark('building/'+lot+'/walls/window-'+(i+1),[x,z],y+.5)
    })
    wall.mark('building/'+lot+'/walls',at,eave)
  }
}
