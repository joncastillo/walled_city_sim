import * as T from 'three'
import { pbrFinish } from '../../../materials/pbr/maps'
import { box } from '../../../../engine/objects'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Shelf origin in metres, front towards -X. Preview with ?start=stock.
export function pulseBag(label:T.Material, colors:string[]) {
  // Beans are baked by tools-project/materials/pulse_bag.py. The palette tints the neutral bean tones.
  const tint=new T.Color(0,0,0)
  for(const c of colors) tint.add(new T.Color(c))
  tint.multiplyScalar(.8/colors.length)
  const filling=pbrFinish(maps,'prop-pulse-bag',{color:tint,key:colors.join(),envMapIntensity:.3})
  // Beans keep a little of their own green on the dim lower shelves.
  filling.emissiveMap=filling.map
  filling.emissive.copy(tint)
  filling.emissiveIntensity=.22
  const tie=new T.MeshStandardMaterial({color:'#a8382a',roughness:.6})
  const film=pbrFinish(maps,'prop-pulse-film',{color:'#f4f4d7',transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,envMapIntensity:.6})
  return (group:T.Group,y:number,z:number)=>{
    const g=new T.Group()
    g.position.set(-.086,y,z)
    group.add(g)
    for(const clear of [false,true])for(const side of [-1,1]){
      const geo=new T.PlaneGeometry(.152,clear ? .226:.191,18,24)
      const p=geo.attributes.position
      for(let i=0;i<p.count;i++){
        const u=p.getX(i)/.076,v=p.getY(i)+(clear ? .113:.0955)
        const puff=Math.max(0,1-u*u)**.55*Math.max(0,Math.sin(Math.PI*(v/.191)**1.8))**.35
        const crease=.002*Math.sin(35*u+v*40)*Math.cos(75*v+4*u)
        p.setXYZ(i,p.getX(i),v,(clear ? .004+crease:0)+.071*puff)
      }
      geo.computeVertexNormals()
      // Map the picture along the bulged surface, not the flat plane, so the beans do not smear on the steep sides.
      const nx = 19, ny = 25, uv = geo.attributes.uv
      for (let r = 0; r < ny; r++) {
        const run = [0]
        for (let c = 1; c < nx; c++) {
          const a = r * nx + c - 1, b = a + 1
          run.push(run[c - 1] + Math.hypot(p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)))
        }
        for (let c = 0; c < nx; c++) uv.setX(r * nx + c, run[c] / run[nx - 1])
      }
      for (let c = 0; c < nx; c++) {
        const run = [0]
        for (let r = 1; r < ny; r++) {
          const a = (r - 1) * nx + c, b = a + nx
          run.push(run[r - 1] + Math.hypot(p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)))
        }
        for (let r = 0; r < ny; r++) uv.setY(r * nx + c, 1 - run[r] / run[ny - 1])
      }
      uv.needsUpdate = true
      const face=new T.Mesh(geo,clear?film:filling)
      face.rotation.y=side*Math.PI/2
      g.add(face)
    }
    for(const h of [.211,.217])box(g,[0,h,0],[.009,.003,.152],'#d8d5ac')
    // The slack film above the seal is gathered and tied with red raffia.
    const ear=new T.Mesh(new T.CylinderGeometry(.022,.006,.028,10,1,true),film)
    ear.position.y=.236
    const knot=new T.Mesh(new T.TorusGeometry(.0075,.003,6,12),tie)
    knot.position.y=.223
    knot.rotation.x=Math.PI/2
    g.add(ear,knot)
    const card=new T.Mesh(new T.PlaneGeometry(.079,.064),label)
    card.rotation.y=-Math.PI/2
    card.position.set(-.078,.11,0)
    g.add(card)
  }
}
