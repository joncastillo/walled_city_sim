import { sections } from './said'
import * as T from 'three'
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
  const pot=new T.Mesh(new T.SphereGeometry(.145,24,14),new T.MeshLambertMaterial({color:'#765339'}))
  pot.scale.y=.7
  pot.position.set(.55,.084,-.07)
  g.add(pot)
  rod(g,[.55,.167,-.07],[.55,.184,-.07],.082,'#584331')
  wire(g,[[.43,.12,-.07],[.46,.253,-.07],[.63,.253,-.07],[.67,.12,-.07]],.009,'#392d21')
  rod(g,[.56,.072,.01],[.56,.161,.131],.027,'#866c4e')
  said('shop-teapot')
}
