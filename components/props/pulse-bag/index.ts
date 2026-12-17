import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { box, random } from '../../../engine/objects'

// Shelf origin in metres, front towards -X. Preview with ?start=stock.
export function pulseBag(label:T.Material, colors:string[]) {
  const r=random(981)
  const beans=canvasMap(512,768,c=>{
    c.fillStyle='#30331a'
    c.fillRect(0,0,512,768)
    for(let j=-1;j<62;j++)for(let i=-1;i<35;i++){
      c.save()
      c.translate(i*15+7*(j%2)+4*r(),j*13+4*r())
      c.rotate(r()*Math.PI)
      c.beginPath()
      c.ellipse(0,0,8.8,6.7,0,0,Math.PI*2)
      const tone=c.createRadialGradient(-2,-2,1,0,0,8)
      tone.addColorStop(0,colors[Math.floor(r()*colors.length)])
      tone.addColorStop(1,'#34391a')
      c.fillStyle=tone
      c.fill()
      if(r()<.38){
        c.fillStyle='#efe7ad'
        c.fillRect(-3,2,6,1.6)
      }
      c.restore()
    }
  })
  const filling=new T.MeshLambertMaterial({map:beans})
  const film=new T.MeshPhongMaterial({color:'#f4f4d7',opacity:.13,transparent:true,
    depthWrite:false,shininess:72,specular:'#ffffff',side:T.DoubleSide})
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
