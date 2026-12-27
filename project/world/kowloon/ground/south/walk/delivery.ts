import { paintedMap } from '../../../../../materials/painted'
import { setback } from './plan'
//<crates
import { crateDetails, crateStraw } from './crate-details'
//crates>
import { tag } from '../../../../../../engine/tag'
import { sections } from '../../../shops/shared/said'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { carton as carton_ } from '../../../../../components/props/carton'
import { canvasMap } from '../../../../../materials/canvas-map'

// A folding platform truck: ribbed deck with a turned lip, fixed and swivel castors, and a tube push handle.
function platformTruck(cart: T.Group, steel: T.Material) {
  const rubber = '#1c1b19', bright = '#8b8a80'
  const ring = (at: [number,number,number], radius: number, tube: number, material: T.Material | string) => {
    const m = new T.Mesh(new T.TorusGeometry(radius, tube, 10, 28), typeof material === 'string' ? paint(material) : material)
    m.position.set(...at)
    m.rotation.y = Math.PI/2
    cart.add(m)
  }
  for (const x of [-.27,.27]) for (const z of [-.194,.194]) {
    ring([x,.074,z], .056, .018, rubber)
    rod(cart,[x-.012,.074,z],[x+.012,.074,z],.042,steel,20)
    rod(cart,[x-.03,.074,z],[x+.03,.074,z],.009,bright,8)
    // The fork straddles the wheel under a swivel plate.
    for (const side of [-.025,.025]) wire(cart,[[x+side,.074,z],[x+side,.118,z+.008],[x+side*.7,.15,z]],.006,steel)
    rod(cart,[x,.145,z],[x,.16,z],.03,bright,16)
    box(cart,[x,.155,z],[.075,.008,.075],steel)
  }
  const deck = new T.Mesh(new RoundedBoxGeometry(.75,.03,.545,3,.012), steel)
  deck.position.y = .174
  cart.add(deck)
  for (let i=0;i<9;i++) box(cart,[0,.192,-.2+i*.05],[.66,.007,.017],steel)
  // Turned lip and rubber corner buffers.
  for (const z of [-.262,.262]) rod(cart,[-.355,.19,z],[.355,.19,z],.011,steel,12)
  for (const x of [-.364,.364]) rod(cart,[x,.19,-.25],[x,.19,.25],.011,steel,12)
  for (const x of [-.363,.363]) for (const z of [-.26,.26]) {
    const buffer = new T.Mesh(new T.SphereGeometry(.024,14,10), paint(rubber))
    buffer.position.set(x,.178,z)
    cart.add(buffer)
  }
  wire(cart,[[-.336,.19,-.226],[-.354,.55,-.226],[-.36,.9,-.226],[-.36,.952,-.214],[-.36,.972,-.17],[-.36,.975,0],
    [-.36,.972,.17],[-.36,.952,.214],[-.36,.9,.226],[-.354,.55,.226],[-.336,.19,.226]],.016,steel)
  for (const y of [.55,.76]) rod(cart,[-.355,y,-.228],[-.355,y,.228],.01,steel,10)
  // Hinge lugs for folding, and a taped hand grip.
  for (const z of [-.226,.226]) {
    box(cart,[-.33,.215,z],[.06,.045,.035],steel)
    rod(cart,[-.325,.218,z-.026],[-.325,.218,z+.026],.008,bright,8)
  }
  rod(cart,[-.36,.975,-.11],[-.36,.975,.11],.021,rubber,14)
  for (let i=0;i<8;i++) rod(cart,[-.36,.975,-.108+i*.03],[-.36,.975,-.102+i*.03],.0232,'#3a352c',14)
  // The lashing rope, coiled and hung on the upper rail, with its iron hook.
  for (let k=0;k<6;k++) {
    const wide=.072+k*.004, x=-.385-k*.005
    wire(cart,Array.from({length:17},(_,i)=>{
      const a=i/16*Math.PI*2
      return [x+.004*Math.sin(a*2+k),.655+Math.cos(a)*(.108+k*.003),.11+Math.sin(a)*wide] as [number,number,number]
    }),.0058,k%3?'#9c8658':'#85714a')
  }
  wire(cart,[[-.39,.75,.11],[-.34,.79,.112],[-.355,.752,.114]],.009,'#9c8658')
  wire(cart,[[-.41,.55,.09],[-.415,.42,.1],[-.41,.37,.1]],.0058,'#9c8658')
  wire(cart,[[-.41,.37,.1],[-.41,.335,.1],[-.41,.33,.125],[-.41,.355,.132]],.0045,bright)
}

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
  //<crates
  g.children.slice(-3).forEach((c,i)=>crateDetails(c as T.Group,i))
  crateStraw(g.children.at(-1) as T.Group)
  //crates>
  // The top crate still carries the fruit merchant's stencil, on both long faces.
  const mark = new T.MeshStandardMaterial({ map: paintedMap('fruitcrate', 'color'), roughness: .85 })
  const top = g.children[g.children.length - 1] as T.Group
  for (const s of [-1, 1]) {
    const board = new T.Mesh(new T.PlaneGeometry(.3, .23), mark)
    board.position.set(0, .15, s * .219)
    board.rotation.y = s < 0 ? Math.PI : 0
    top.add(board)
  }
  said('shop-crates')
  const cart = new T.Group()
  cart.position.set(14.42,0,11.44-setback)
  cart.rotation.y = -.14
  g.add(cart)
  platformTruck(cart, aged('#577775'))
  said('shop-handcart')
  const label = canvasMap(256,128,c=>{
    c.fillStyle='#e9ddbf'
    c.fillRect(0,0,256,128)
    c.fillStyle='#382f21'
    c.font='bold 54px sans-serif'
    c.fillText('12 x 24',18,63)
    for (const y of [79,98]) c.fillRect(16,y,211,4)
  })
  // The delivery slip pasted on top, written by brush and stamped with the shop's chop.
  const docket = new T.MeshLambertMaterial({map:canvasMap(256,192,c=>{
    c.fillStyle='#d9d2bb'
    c.fillRect(0,0,256,192)
    c.fillStyle='#27231c'
    c.font='bold 40px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u9001\u8ca8\u55ae',66,44)
    c.font='28px "KaiTi","Noto Serif CJK TC",serif'
    for (const [i,line] of ['\u5ee3\u660c\u8857 \u4e8c\u865f','\u6c7d\u6c34\u3000\u5169\u7bb1','\u7f50\u982d\u3000\u4e00\u7bb1'].entries()) c.fillText(line,20,88+i*36)
    c.strokeStyle='#8a3a30'
    for (const y of [56,98,134,170]) c.strokeRect(14,y,228,.6)
    c.lineWidth=5; c.strokeRect(178,118,56,56)
    c.fillStyle='#a32f24'; c.fillText('\u6536',192,156)
  })})
  for (const [i,h] of [.203,.526].entries()) {
    const carton = new T.Group()
    carton.position.set(i*.026,h,0)
    carton.rotation.y = i*.062
    cart.add(tag(carton, 'shop-cartons'))
    carton.add(carton_(.58,.32,.419,i ? 5 : 12,{tone:i?2:0,mark:i?3:2}))
    // Tied round both ways with flat cord, as goods are for the walk in.
    for (const x of [-.17,.17]) wire(carton,[[x,.012,-.214],[x,.305,-.215],[x,.336,-.19],[x,.34,0],[x,.336,.19],[x,.305,.215],[x,.012,.214]],.004,'#cdbb8a')
    box(carton,[.185,.262,-.217],[.13,.064,.002],new T.MeshLambertMaterial({map:label}))
    if (i) {
      const slip = new T.Mesh(new T.PlaneGeometry(.16,.12).rotateX(-Math.PI/2),docket)
      slip.position.set(.035,.3375,-.035)
      slip.rotation.y = -Math.PI/2+.12
      carton.add(slip)
    }
  }
}
