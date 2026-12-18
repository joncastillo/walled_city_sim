import * as T from 'three'
import { pbrFinish } from '../../../materials/pbr/maps'
import { box } from '../../../engine/objects'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Shelf origin in metres, front towards -X. Preview with ?start=stock.
export function pulseBag(label:T.Material, colors:string[]) {
  // Beans are baked by tools/materials/pulse_bag.py. The palette tints the neutral bean tones.
  const tint=new T.Color(0,0,0)
  for(const c of colors) tint.add(new T.Color(c))
  tint.multiplyScalar(.8/colors.length)
  const filling=pbrFinish(maps,'prop-pulse-bag',{color:tint,key:colors.join(),envMapIntensity:.3})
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
      const face=new T.Mesh(geo,clear?film:filling)
      face.rotation.y=side*Math.PI/2
      g.add(face)
    }
    for(const h of [.211,.217])box(g,[0,h,0],[.009,.003,.152],'#d8d5ac')
    const card=new T.Mesh(new T.PlaneGeometry(.079,.064),label)
    card.rotation.y=-Math.PI/2
    card.position.set(-.078,.11,0)
    g.add(card)
  }
}
