import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

export function exhaustFan(parent:T.Group,position:XYZ,yaw:number,depth:number,seed:number){
  const g=new T.Group()
  parent.add(g)
  g.position.set(...position)
  g.rotation.y=yaw
  const enamel=aged(['#b9af89','#92a497','#aba893'][seed%3])
  const iron=aged('#544f42')
  box(g,[0,0,.032],[.246,.246,.063],enamel)
  rod(g,[0,0,.061],[0,0,.068],.106,'#1d221e',24)
  for(let j=0;j<5;j++){
    const a=j*Math.PI*.4+seed
    const blade=new T.Mesh(new T.SphereGeometry(1,9,6),enamel)
    blade.scale.set(.049,.021,.007)
    blade.position.set(.052*Math.cos(a),.052*Math.sin(a),.079)
    blade.rotation.set(.32,0,a+.32,'ZXY')
    g.add(blade)
  }
  rod(g,[0,0,.07],[0,0,.103],.026,iron,14)
  for(const r of [.046,.074,.103]){
    const guard=new T.Mesh(new T.TorusGeometry(r,.002,4,24),iron)
    guard.position.z=.104
    g.add(guard)
  }
  for(const dx of [-.105,.105]){
    rod(g,[dx,-.105,.104],[-dx,.105,.104],.002,iron,6)
    for(const dy of [-.105,.105]) rod(g,[dx,dy,.06],[dx,dy,.07],.006,iron,7)
  }
  wire(g,[[.104,-.11,.025],[.119,-.27,.055],[.108,-.383,.032]],.0025,'#ad987b')
  rod(g,[.108,-.38,.032],[.108,-.414,.032],.009,iron)
  box(g,[0,0,-depth-.018],[.228,.228,.04],iron)
  for(let j=0;j<5;j++)
    box(g,[0,.084-.042*j,-depth-.057],[.215,.012,.067],enamel).rotation.x=-.48
}
