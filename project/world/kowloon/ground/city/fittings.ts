import * as T from 'three'
import fixtures from './data/fixtures.json'
import { Blocks } from './surfaces'

const finishes = {
  steel: { key:'metal', shade:new T.Color('#aeaaa0'), size:.62 },
  sash: { key:'metal', shade:new T.Color('#79ab9e'), size:.86 },
  dark: { key:'metal', shade:new T.Color('#2e4250'), size:1.5 },
  trim: { key:'roof', shade:new T.Color('#eee4ce'), size:1.6 },
  sheet: { key:'sheet', shade:new T.Color('#acaeaa'), size:2.5 },
}
type Section = [keyof typeof finishes,number,number,number,number,number,number,number,number]

// The drawing has one record per supported fitting. Preserve individual targets
// when the renderer groups several roofs and materials into one set of meshes.
export function fittings(out: Blocks, include?: (key: string) => boolean) {
  for (const item of fixtures) {
    if (include && !include(item.lot)) continue
    const [ux,uz] = item.axis
    const inward = new T.Vector3(uz,0,-ux)
    const parts = new Set<ReturnType<Blocks['at']>>()
    const box = new T.Box3()
    for (const [paint,x,y,z,x1,y1,z1,gauge,depth] of item.beams as Section[]) {
      const {key,shade,size} = finishes[paint]
      const a = new T.Vector3(x,y,z), b = new T.Vector3(x1,y1,z1)
      const batch = out.at(key,[x,z])
      batch.member(a,b,inward,gauge,depth,shade,size)
      parts.add(batch)
      box.expandByPoint(a).expandByPoint(b)
    }
    const p = box.getCenter(new T.Vector3())
    for (const part of parts) part.mark(item.id,[p.x,p.z],p.y,item.name)
  }
}
