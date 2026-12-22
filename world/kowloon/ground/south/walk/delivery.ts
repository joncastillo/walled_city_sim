import { setback } from './plan'
import { tag } from '../../../../../engine/tag'
import { sections } from '../../../shops/shared/said'
import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { canvasMap } from '../../../../../materials/canvas-map'

function crate(g: T.Group, x: number, y: number, z: number, angle: number) {
  const c = new T.Group()
  c.position.set(x,y,z)
  c.rotation.y = angle
  g.add(c)
  box(c,[0,.013,0],[.413,.026,.395],'#6d4e34')
  for (const s of [-1,1]) {
    for (const t of [-1,1]) box(c,[s*.181,.153,t*.18],[.033,.266,.03],'#866842')
    for (let i=0;i<3;i++) {
      box(c,[s*.209,.065+i*.09,0],[.017,.067,.399],i===1?'#886742':'#95724a')
      box(c,[0,.065+i*.09,s*.209],[.43,.069,.017],i===2?'#aa8753':'#937745')
    }
  }
}

export function delivery(g: T.Group, west: number, north: number) {
  const said=sections(g)
  crate(g,west+.25,.003,north+.285,.064)
  crate(g,west+.746,.003,north+.29,-.098)
  crate(g,west+.25,.291,north+.285,-.046)
  said('shop-crates')
  const cart = new T.Group()
  cart.position.set(14.42,0,11.44-setback)
  cart.rotation.y = -.14
  g.add(cart)
  const steel = aged('#577775')
  for (const x of [-.27,.27]) for (const z of [-.194,.194]) {
    rod(cart,[x-.024,.074,z],[x+.024,.074,z],.074,'#211f1c',18)
    rod(cart,[x-.029,.074,z],[x+.029,.074,z],.036,steel,14)
    box(cart,[x,.138,z],[.036,.088,.045],steel)
  }
  box(cart,[0,.181,0],[.75,.044,.545],steel)
  wire(cart,[[-.336,.19,-.226],[-.36,.921,-.226],[-.36,.97,-.191],
    [-.36,.97,.191],[-.36,.921,.226],[-.336,.19,.226]],.016,steel)
  rod(cart,[-.35,.55,-.23],[-.35,.55,.23],.012,steel)
  said('shop-handcart')
  const label = canvasMap(256,128,c=>{
    c.fillStyle='#e9ddbf'
    c.fillRect(0,0,256,128)
    c.fillStyle='#382f21'
    c.font='bold 54px sans-serif'
    c.fillText('12 x 24',18,63)
    for (const y of [79,98]) c.fillRect(16,y,211,4)
  })
  for (const [i,h] of [.203,.526].entries()) {
    const carton = new T.Group()
    carton.position.set(i*.026,h,0)
    carton.rotation.y = i*.062
    cart.add(tag(carton, 'shop-cartons'))
    box(carton,[0,.16,0],[.58,.32,.419],i?'#b39560':'#a68150')
    box(carton,[0,.321,0],[.577,.002,.051],'#c3a776')
    for (const x of [-.203,.203]) box(carton,[x,.161,0],[.012,.324,.422],'#dfd4aa')
    box(carton,[.04,.182,-.211],[.17,.083,.002],new T.MeshLambertMaterial({map:label}))
  }
}
