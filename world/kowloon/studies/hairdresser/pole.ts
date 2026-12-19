import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { rod, wire } from '../../../../engine/objects'

export function barberPole(scene:T.Object3D, at: [number, number, number] = [-.63,0,3.78]) {
  const g = new T.Group()
  const steel = aged('#938772')
  const stripes = canvasMap(256,512,c=>{
    for(let i=-4;i<16;i++){
      c.fillStyle=['#b71616','#eadfbe','#173575','#eadfbe'][(i+4)%4]
      c.beginPath()
      c.moveTo(0,i*32)
      c.lineTo(256,i*32+128)
      c.lineTo(256,i*32+161)
      c.lineTo(0,i*32+33)
      c.fill()
    }
  })
  g.position.set(...at)
  scene.add(g)
  const enamel = new T.MeshPhongMaterial({map:stripes,emissiveMap:stripes,emissive:0xdcd6ce})
  rod(g,[0,1.19,0],[0,2.14,0],.084,enamel,32)
  const sleeve = new T.Mesh(new T.CylinderGeometry(.093,.093,.95,32,1,true),
    new T.MeshPhongMaterial({transparent:true,opacity:.085,depthWrite:false,shininess:62,specular:0xffffff}))
  g.add(sleeve)
  sleeve.position.y=1.665
  for(const y of [1.16,2.17]) {
    rod(g,[-.2,y,0],[0,y,0],.025,steel)
    rod(g,[0,y-.032,0],[0,y+.032,0],.109,steel,28)
    rod(g,[0,y-.012,0],[0,y+.012,0],.113,'#3b3431',28)
  }
  wire(g,[[0,2.2,0],[-.065,2.34,.01],[-.21,2.41,0]],.008)
  return (time:number)=>{stripes.offset.x=(time*.17)%1}
}
