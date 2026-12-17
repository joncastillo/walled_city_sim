import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'

export function treatment(g:T.Group,width:number,wood:T.Material) {
  const steel='#645e4d'
  for (const x of [-.36,.23]) for (const z of [-.51,-2.18])
    rod(g,[x,0,z],[x,.69,z],.026,steel)
  box(g,[-.065,.715,-1.34],[.71,.076,1.88],wood)
  box(g,[-.065,.79,-1.34],[.695,.078,1.85],'#a8a884')
  const pillow=rod(g,[-.32,.891,-2.03],[.19,.891,-2.03],.093,'#d3cab3',14)
  pillow.scale.x=.81
  for(let i=0;i<3;i++)
    box(g,[.12,.852+i*.041,-.64],[.28,.04,.36],i===1?'#777c64':'#babca4')
  box(g,[.79,.45,-1.82],[.4,.9,.97],wood)
  for(let i=0;i<5;i++){
    const z=-2.11+i*.14
    rod(g,[.79,.9,z],[.79,1.05,z],.052,'#68402a')
    rod(g,[.79,1.05,z],[.79,1.083,z],.044,'#d0bd8a')
  }
  rod(g,[-width/2,1.96,-.275],[width/2,1.96,-.275],.015,steel)
  const curtain=new T.PlaneGeometry(.72,1.73,48,8)
  const pos=curtain.attributes.position
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i)
    pos.setXYZ(i,x+Math.sin(y*3)*.025,y,.041*Math.sin(61*x+y*.35))
  }
  curtain.computeVertexNormals()
  const drape=new T.Mesh(curtain,new T.MeshStandardMaterial({color:'#53756d',side:T.DoubleSide}))
  drape.position.set(-.64,1.095,-.275)
  g.add(drape)
  box(g,[.723,1.064,-.082],[.578,2.128,.067],wood)
  const sign=enamel('\u91dd\u7078\u63a8\u62ff',.24,.93,'#dfcd9f','#7b241d',.08)
  sign.position.set(.72,1.355,-.042)
  g.add(sign)
  box(g,[-.3,.23,-.082],[1.466,.46,.079],wood)
  rod(g,[-1,.526,-.083],[.47,.526,-.083],.025,steel)
}
