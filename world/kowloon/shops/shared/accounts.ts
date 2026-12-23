import { sections } from './said'
import * as T from 'three'
import { kettle } from '../../../../components/props/kettle'
import { box, rod, wire } from '../../../../engine/objects'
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
  for(const x of [-.168,.168]) box(g,[x,.014,.236],[.012,.028,.154],'#44392c')
  for(const z of [.16,.207,.312]) box(g,[0,.014,z],[.324,.026,.008],'#463726')
  for(let i=0;i<13;i++){
    const x=(i-6)*.025
    rod(g,[x,.015,.16],[x,.015,.312],.0025,'#927348',6)
    for(const z of [.176,.192,.231,.248,.265,.282,.299])
      rod(g,[x,.015,z-.007],[x,.015,z+.007],.011,'#271e17',8)
  }
  said('shop-abacus')
  const pot=kettle()
  pot.position.set(.53,0,-.07)
  pot.rotation.y=-1.2
  g.add(pot)
  said('shop-teapot')
}
