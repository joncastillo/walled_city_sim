import { sections } from './said'
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { kettle } from '../../../../components/props/kettle'
import { box, rod, wire } from '../../../../../engine/objects'
import { ledgers } from '../../../../components/props/ledger'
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
    const pile=ledgers(4,side+6,.338,.265,.055)
    pile.position.set(x,0,-.062)
    g.add(pile)
    said('shop-account-books')
    const phone=telephone(g,x,.232,-.066,side<0)
    phone.rotation.y=Math.PI+(side<0 ? -.04 : .2)
    wire(g,[[x,.27,-.16],[x,.22,-.29],[x,.02,-.32],[.28,.015,-.473]],.004,'#40382d')
    // A card of regular numbers lies under the edge of each set, with a stub of pencil.
    const card=canvasMap(128,96,c=>{
      c.fillStyle='#d9cfae';c.fillRect(0,0,128,96)
      c.fillStyle='#7a2418';c.fillRect(0,12,128,2)
      c.fillStyle='#2b2a40'
      for(let k=0;k<5;k++){c.fillRect(8,24+k*14,34+(k*23+side*9)%26,3);c.font='11px sans-serif';c.fillText('3-'+(8210+k*137+side*41),78,28+k*14)}
    })
    const slip=new T.Mesh(new T.PlaneGeometry(.1,.075).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:card,roughness:.9}))
    slip.position.set(x+side*.02,.2215,.075);slip.rotation.y=Math.PI+side*.2
    g.add(slip)
    rod(g,[x-.04,.224,.05],[x+.035,.224,.085],.0035,'#b9912c',6)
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
