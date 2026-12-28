import * as T from 'three'
import trace from '../world/kowloon/survey/trace.json'
import { footprint, register } from '../world/kowloon/buildings/kwong-wing/footprint'
import { rearWall, lot, fascia, shell, stair, floorY, top, bays, streetWindow } from '../world/kowloon/buildings/kwong-wing/plan'
import { building } from '../world/kowloon/buildings/mei-building'

// Check the actual construction before batching loses individual wall bounds.
export function checkWing(wing: T.Group, street: T.Group) {
  const rooms = new Set(wing.children.filter(o => o.userData.apartment)
    .map(o => o.userData.apartment + '/' + o.userData.room))
  for (let n = 1; n < top; n++) for (const b of bays.keys()) {
    for (const slot of ['kitchen', 'toilet', 'living']) {
      const key = 'kwong-wing/' + n + '/' + (b + 1) + '/' + slot
      if (!rooms.has(key)) throw Error('Empty room ' + key)
    }
  }
  street.updateMatrixWorld(true)
  const panels = wing.children.flatMap(o =>
    o instanceof T.Mesh && (o.geometry instanceof T.BoxGeometry || o.userData.wingLintel === true) &&
    ['wing-walls','wing-roof'].includes(o.userData.doc) ? [new T.Box3().setFromObject(o)] : [])
  const {east,north,south} = lot
  // A bounding box cannot distinguish a squared-off rear corner from the
  // actual outline. Verify the wall vertices from the foundations to the roof.
  const corners = footprint.map(() => new Set<number>())
  for (const o of wing.children) {
    if (!(o instanceof T.Mesh) || !(o.geometry instanceof T.BoxGeometry)) continue
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      const k = footprint.findIndex(c => Math.hypot(c.x-v.x, c.z-v.z) < .001)
      if (k >= 0) corners[k].add(Math.round(v.y * 1000))
    }
  }
  for (let n=0; n<=top; n++) {
    const y = Math.round((n ? floorY(n)-.2 : 0) * 1000)
    if (corners.some(c => !c.has(y))) throw Error('Missing traced corner at level '+n)
  }
  const close = (a: number,b: number) => Math.abs(a-b)<.001
  for (let n=1; n<=top; n++) {
    const y = floorY(n)
    for (const [x0,x1,z0,z1] of [[rearWall(north),east,north,stair.inner],
      [rearWall(stair.inner),stair.landing,stair.inner,south],[stair.end,east,stair.inner,south]]) {
      if (!panels.some(({min,max})=>close(max.y,y) && close(min.y,y-.2) &&
          close(min.x,x0) && close(max.x,x1) && close(min.z,z0) && close(max.z,z1)))
        throw Error('Kwong Wing slab or stair opening differs from plan at level '+n)
    }
    const wallAt = (x:number,h:number,z:number) => panels.some(p=>p.containsPoint(new T.Vector3(x,h,z)))
    const h = y + (n===top ? .6 : 1.5)
    if (!wallAt(rearWall(north+1)-shell/2,h,north+1) || !wallAt(east-1,h,north-shell/2) ||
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
  // The masonry below the windows must be a receiver in the building,
  // even when rendering without the street or its shops.
  if (!panels.some(({min,max}) => close(min.x,east) && close(max.x,east+fascia.depth) &&
      close(min.z,north) && close(max.z,south) && close(min.y,floorY(1)) && close(max.y,fascia.top)))
    throw Error('Missing first-floor wall below the Kwong Wing windows')
  for (const o of street.children) {
    if (o.userData.doc !== 'lane-wall-cement') continue
    const b = new T.Box3().setFromObject(o)
    if (b.min.z < south-.001 && b.max.z > north && b.min.x < east+.01 && !close(b.max.y,floorY(1)))
      throw Error('Shopfront does not meet the Kwong Wing first floor')
  }
  const seen = new Set<string>()
  for (const o of street.children) {
    if (!(o instanceof T.Mesh) || o.userData.doc !== 'lane-upper-block') continue
    const parcel = trace.lots.find(l => l.id === o.name)
    if (!parcel || parcel.floors <= 1 || seen.has(o.name)) throw Error('Unexpected upper block ' + o.name)
    seen.add(o.name)
    const corners = parcel.at.map(register)
    const positions = o.geometry.attributes.position
    const v = new T.Vector3()
    const roof = new T.Box3().setFromObject(o).max.y
    for (let i = 0; i < positions.count; i++) {
      v.fromBufferAttribute(positions, i).applyMatrix4(o.matrixWorld)
      if (!close(v.y, roof)) continue
      if (!corners.some(p => close(v.x, p.x) && close(v.z, p.z)))
        throw Error('Roof off the resident plan at ' + o.name)
    }
    const bounds = new T.Box3().setFromObject(o)
    for (const l of [lot,building.lot]) {
      if (bounds.min.x<l.east && bounds.max.x>l.west && bounds.min.z<l.south && bounds.max.z>l.north)
        throw Error('Background block intrudes on a playable building')
    }
  }
  if (seen.size !== 11) throw Error('Missing a neighbouring roof on Kwong Ming Street')
}
