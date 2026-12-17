import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export function thresholdWear(g:T.Group, salonOpen:boolean) {
  for(const flour of [true,false]){
    if(!flour && !salonOpen) continue
    const r=random(flour?384:179)
    const map=canvasMap(768,384,c=>{
      if(flour){
        for(let i=0;i<58;i++){
          const x=103+570*r(), y=110+r()*140
          const a=.05+.34*x/768
          const dust=c.createRadialGradient(x,y,0,x,y,15+r()*79)
          dust.addColorStop(0,'rgba(244,226,182,'+a+')')
          dust.addColorStop(1,'#efe4c800')
          c.fillStyle=dust
          c.fillRect(x-96,y-96,192,192)
        }
        for(let i=0;i<6800;i++){
          const x=58+684*Math.sqrt(r()), y=192+(r()+r()-1)*170
          c.fillStyle=i%3?'#eee3c660':'#ead8b29a'
          c.fillRect(x,y,1+3*r(),1+2*r())
        }
      } else {
        for(let i=0;i<390;i++){
          const x=50+633*r()**1.95,y=183+(r()+r()-1)*166
          c.beginPath()
          c.moveTo(x,y)
          c.quadraticCurveTo(x+13*r(),y-9,x+35*(r()-.5),y+18*(r()-.5))
          c.strokeStyle=i%4?'#1a120ed4':'#503c29ba'
          c.lineWidth=.6+r()*1.9
          c.stroke()
        }
      }
    })
    const patch=new T.Mesh(new T.PlaneGeometry(flour?2.91:1.61,flour?1.48:.94),
      new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}))
    patch.rotation.x=-Math.PI/2
    patch.position.set(flour?1.81:-1.08,.016,flour?-3:2.99)
    g.add(patch)
  }
}
