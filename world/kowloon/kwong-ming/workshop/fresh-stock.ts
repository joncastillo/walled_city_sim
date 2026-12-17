import * as T from 'three'
import { drinksCase, meatFreezer } from '../../../../components/retail/cold-case'
import { box, paint, random, rod, wire } from '../../../../engine/objects'
import { sack } from '../../../../components/props/sack'
import { enamel } from '../../../../components/signs/enamel'

export function freshStock(g:T.Group,wood:T.Material){
  const drinks=drinksCase(), freezer=meatFreezer()
  for(const [unit,z] of [[drinks,.515],[freezer,1.255]] as const){
    unit.position.set(6.39,0,z)
    unit.rotation.y=-Math.PI/2
    g.add(unit)
    wire(g,[[6.68,.19,z],[6.71,.14,z],[6.704,.31,z],[6.69,1.12,.858],[6.68,1.39,z*.17+.81]],.009,'#302d27')
  }
  box(g,[6.714,1.39,.96],[.056,.126,.24],'#ccbfa8')
  for(let i=0;i<4;i++){
    const x=4.715+i*.347
    const z=i<1?.25:.334
    const h=.36+.04*(i%3)
    sack(g,[x,.77*h,z],[.165,h,.132],[0,i*.06,0],i+3)
  }
  const price=enamel('\u767d\u7c73',.275,.13,'#e5d094','#692e1a',0)
  price.position.set(5.26,.824,.41)
  price.rotation.y=-.91
  price.rotation.z=.09
  rod(g,[5.24,.34,.39],[5.24,.83,.39],.008,wood)
  g.add(price)
  const r=random(239)
  const skins=['#e08a23','#ae4331','#80a650','#426d37'].map(paintColor=>paint(paintColor))
  for(let tier=0;tier<3;tier++){
    const y=.19+tier*.32, z=1.47+tier*.018
    box(g,[5.575,y,z],[.839,.034,.325],wood)
    for(const x of [5.17,5.575,5.98])box(g,[x,y+.07,z],[.024,.115,.32],wood)
    for(const side of [-1,1]) for(const h of [.041,.108])
      box(g,[5.575,y+h,z+side*.17],[.835,.048,.015],wood)
    for(let i=0;i<2;i++){
      const kind=(tier*2+i)%4
      for(let k=0;k<16;k++){
        const fruit=new T.Mesh(new T.SphereGeometry(.043,9,6),skins[kind])
        fruit.position.set(5.224+i*.405+.087*(k%4)+.009*r(),y+.063+.077*Math.floor(k/12),z-.093+Math.floor(k/4)%3*.091+.014*r())
        if(k>=12) fruit.position.z+=.055
        fruit.scale.set(.96,kind===3?1.44:.88+r()*.21,kind===2?1.14:.96)
        fruit.rotation.x=r()*.49
        g.add(fruit)
        const {x,y:top,z:stem}=fruit.position
        if(kind<2) rod(g,[x,top+.032,stem],[x+.007,top+.056,stem],.004,'#514026',5)
        else for(const side of [-1,1]){
          const leaf=new T.Mesh(new T.SphereGeometry(.029,7,5),skins[5-kind])
          leaf.position.set(x+.023*side,top+.026,stem)
          leaf.scale.set(.42,1.74,1)
          leaf.rotation.z=-side*.35
          g.add(leaf)
        }
      }
    }
  }
  for(const x of [5.16,5.99])for(const z of [1.334,1.64])
    box(g,[x,.51,z],[.026,1.02,.031],wood)
}
