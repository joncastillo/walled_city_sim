import { sections } from './said'
import * as T from 'three'
import { kettle } from '../../../../components/props/kettle'
import { box, rod, wire } from '../../../../engine/objects'
import { abacus } from '../../../../components/props/abacus'
import { telephone } from '../../../../components/props/telephone'

export function accounts(parent:T.Group) {
  const g=new T.Group()
  g.position.set(5,.91,-1.1)
  g.rotation.y=Math.PI
  parent.add(g)
  const said=sections(g)
  for(const side of [-1,1]){
    const x=side*.179
    for(let i=0;i<4;i++){
      const book=box(g,[x,.029+i*.058,-.062],[.338,.056,.265],i%2?'#866848':'#73553c')
      book.rotation.y=.07*Math.sin(i+side)
      box(g,[x,.056+i*.058,-.062],[.34,.004,.278],'#514332')
    }
    said('shop-account-books')
    const phone=telephone(g,x,.232,-.066,side<0)
    phone.rotation.y=Math.PI+(side<0 ? -.04 : .2)
    wire(g,[[x,.27,-.16],[x,.22,-.29],[x,.02,-.32],[.28,.015,-.473]],.004,'#40382d')
    said('shop-black-telephones')
  }
  const counting=abacus(13,23)
  counting.position.set(0,0,.236)
  g.add(counting)
  said('shop-abacus')
  const pot=kettle()
  pot.position.set(.53,0,-.07)
  pot.rotation.y=-1.2
  g.add(pot)
  said('shop-teapot')
}
