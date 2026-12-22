import * as T from 'three'
import { lot, shell, stair, floorY, top, bays, streetWindow } from '../world/kowloon/kwong-ming/wing-on/plan'
import { building } from '../world/kowloon/mei-building'

// Check the actual construction before batching loses individual wall bounds.
export function checkWing(wing: T.Group, street: T.Group) {
  street.updateMatrixWorld(true)
  const panels = wing.children.flatMap(o =>
    o instanceof T.Mesh && o.geometry instanceof T.BoxGeometry &&
    ['wing-walls','wing-roof'].includes(o.userData.doc) ? [new T.Box3().setFromObject(o)] : [])
  const {west,east,north,south} = lot
  const close = (a: number,b: number) => Math.abs(a-b)<.001
  for (let n=1; n<=top; n++) {
    const y = floorY(n)
    for (const [x0,x1,z0,z1] of [[west,east,north,stair.inner],
      [west,stair.landing,stair.inner,south],[stair.end,east,stair.inner,south]]) {
      if (!panels.some(({min,max})=>close(max.y,y) && close(min.y,y-.2) &&
          close(min.x,x0) && close(max.x,x1) && close(min.z,z0) && close(max.z,z1)))
        throw Error('Kwong Wing slab or stair opening differs from plan at level '+n)
    }
    const wallAt = (x:number,h:number,z:number) => panels.some(p=>p.containsPoint(new T.Vector3(x,h,z)))
    const h = y + (n===top ? .6 : 1.5)
    if (!wallAt(west-shell/2,h,north+1) || !wallAt(east-1,h,north-shell/2) ||
        !wallAt(east-1,h,south+shell/2) || !wallAt(east+shell/2,h,north+.3))
      throw Error('Kwong Wing perimeter missing at level '+n)
    if (n===top) continue
    for (const i of bays.keys()) {
      const x = east+shell/2, {mid:z,sill,head,width} = streetWindow(n,i)
      if (wallAt(x,h,z) || !wallAt(x,sill-.03,z) || !wallAt(x,head+.03,z) ||
          wallAt(x,sill+.03,z) || wallAt(x,head-.03,z) ||
          !wallAt(x,h,z-width/2-.03) || !wallAt(x,h,z+width/2+.03))
        throw Error('Kwong Wing window does not open into flat '+n+'ABC'[i])
    }
  }
  // The shops support the lower 52 cm of 1/F. An isolated building
  // capture omits them, so check the joint on the assembled street.
  const frontage = street.children.flatMap(o => o.userData.doc === 'lane-wall-cement' &&
    o instanceof T.Mesh && o.geometry instanceof T.BoxGeometry ? [new T.Box3().setFromObject(o)] : [])
  const apron = panels.concat(frontage).filter(b => b.min.x <= east+.01 && b.max.x >= east+.01 &&
    b.min.y <= floorY(1)+.0001 && b.max.y >= 3.4-.0001).sort((a,b)=>a.min.z-b.min.z)
  let edge = north
  for (const panel of apron) {
    if (panel.min.z > edge+.0001) break
    edge = Math.max(edge, panel.max.z)
  }
  if (edge < stair.inner-.0001) throw Error('Gap below Kwong Wing windows at z='+edge)
  for (const o of street.children) {
    if (o.userData.doc !== 'lane-upper-block') continue
    const bounds = new T.Box3().setFromObject(o)
    for (const l of [lot,building.lot]) {
      if (bounds.min.x<l.east && bounds.max.x>l.west && bounds.min.z<l.south && bounds.max.z>l.north)
        throw Error('Background block intrudes on a playable building')
    }
  }
}
