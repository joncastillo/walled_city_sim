//<lychees
//<onions
//<rice-sacks
//<rice-price
//<pears
import { repaint } from '../../../../materials/painted'
import { pearLeaves, pearSkins } from './pear-leaves'
//pears>
import { riceSpill } from './counter-goods'
//rice-price>
import { sackStencils } from './counter-goods'
//rice-sacks>
import { onionString } from './onion-string'
//onions>
import { lycheeStalks, lycheeSkins } from './lychee-bunches'
//lychees>
import { sections } from './said'
import { mirroredMap, paintedMap } from '../../../../materials/painted'
import * as T from 'three'
import { drinksCase, meatFreezer } from '../../../../components/retail/cold-case'
import { box, random, rod, wire } from '../../../../engine/objects'
import { fruitDress, gingerSieve } from './fruit-dress'
import { heap } from '../../../../components/retail/produce'
import { good } from '../../../../components/retail/goods'
import { fine } from '../../../../materials/fine'
import { enamel } from '../../../../components/signs/enamel'
import { tag } from '../../../../engine/tag'
import { wallSocket } from '../../../../components/electrical/wall-socket'
import { trayCrate } from '../../../../components/props/tray-crate'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

const crop={potato:'shop-potatoes',apple:'shop-apples',pear:'shop-pears',lychee:'shop-lychees',onion:'shop-onions'} as const

export function freshStock(g:T.Group,wood:T.Material){
  const said=sections(g)
  const drinks=drinksCase(false), freezer=meatFreezer()
  tag(drinks,'shop-drinks-fridge')
  tag(freezer,'shop-meat-freezer')
  for(const [unit,z] of [[drinks,.515],[freezer,1.255]] as const){
    unit.position.set(6.39,0,z)
    unit.rotation.y=-Math.PI/2
    g.add(unit)
    wire(g,[[6.68,.19,z],[6.71,.14,z],[6.704,.31,z],[6.69,1.12,.858],[6.674,1.32,z*.2+.78],[6.674,1.378,z*.2+.78]],.009,'#302d27')
  }
  // Surface-mounted box with a socket for each cold unit.
  box(g,[6.721,1.43,.96],[.042,.126,.24],'#ccbfa8')
  for(const z of [.515,1.255]){
    const socket=wallSocket()
    socket.position.set(6.7,1.43,z*.2+.78)
    socket.rotation.y=-Math.PI/2
    g.add(socket)
  }
  said('shop-power-cables')
  // Two barrels take the first places.
  for(let i=2;i<4;i++){
    const x=4.715+i*.347
    const z=i<1?.25:.334
    const h=.36+.04*(i%3)
    good(g,'sack',[x,0,z],i*Math.PI+i*.06,{},[1,h/.4,1])
  }
  //<rice-sacks
  sackStencils(g)
  //rice-sacks>
  said('shop-rice-sacks')
  const price=enamel('\u767d\u7c73',.25,.165,'#e5d094','#692e1a',0)
  price.position.set(5.26,.824,.41)
  price.rotation.y=-.91
  price.rotation.z=.09
  rod(g,[5.24,.34,.39],[5.24,.83,.39],.008,wood)
  g.add(price)
  repaint(price,'ricecard')
  //<rice-price
  riceSpill(g)
  //rice-price>
  said('shop-rice-price')
  const r=random(239)
  // Veined leaves; the modelled creases come from the shape's own relief map.
  const greens=['#8fb45c','#4f7c40'].map(color=>new T.MeshLambertMaterial({color,map:fine('leaf')}))
  const stalk=new T.MeshLambertMaterial({color:'#dbe3bb',map:fine('paper')})
  const trays=['potato','choi','apple','pear','lychee','onion'] as const
  for(let tier=0;tier<3;tier++){
    const y=.19+tier*.32, z=1.47+tier*.018
    // Two market trays a tier, resting on a pair of bearers let into the posts.
    for(const side of [-1,1]) box(g,[5.575,y-.023,z+side*.13],[.852,.022,.03],wood)
    for(let i=0;i<2;i++){
      const tray=trayCrate(.398,.325,tier*2+i+1)
      tray.position.set(5.372+i*.405,y+.017,z+(i?.006:-.004))
      tray.rotation.y=(i?-1:1)*.012*(tier-1)
      g.add(tray)
    }
    for(let i=0;i<2;i++){
      const kind=trays[tier*2+i], x=5.372+i*.405
      if(kind!=='choi'){
        said('shop-vegetable-crates')
        const from=g.children.length
        heap(g,kind,[x,y+.018,z],[.375,.3],kind==='lychee'?3:2,r)
        // A separate draw sequence, so dressing one tray does not reshuffle the next.
        if(kind==='onion') for(const piece of g.children.slice(from)) repaintPiece(piece,'onionskin')
        if(kind==='potato') for(const piece of g.children.slice(from)) skinPiece(piece,'potatoskin')
        const fruit=g.children.length-from
        fruitDress(g,kind,[x,y+.018,z],g.children.slice(from),random(tier*2+i+811))
        //<lychees
        if(kind==='lychee') lycheeSkins(g.children.slice(from, from+fruit))
        if(kind==='lychee') lycheeStalks(g,x,y+.018,z)
        //lychees>
        //<onions
        if(kind==='onion') onionString(g,6.0,y+.3,z-.19)
        //onions>
        //<pears
        if(kind==='pear') pearSkins(g.children.slice(from, from+fruit))
        if(kind==='pear') pearLeaves(g,x,y+.018,z)
        //pears>
        said(crop[kind])
        if(kind==='potato') gingerSieve(g,x+.09,y+.108,z-.03,random(877))
        said('shop-ginger')
      } else for(let k=0;k<12;k++){
        const bunch=good(g,'choi',[5.25+i*.405+.072*(k%5),y+.05+.05*Math.floor(k/5),z+.1-.02*r()],0,
          {Leaf:greens[k%2],Stalk:stalk},[.72,1.15,.72])
        bunch.rotation.set(-1.35+.16*r(),.3*(r()-.5),r()*6,'YXZ')
        bunch.userData.doc='shop-choy-sum'
      }
    }
  }
  for(const x of [5.152,5.998])for(const z of [1.334,1.652]) {
    box(g,[x,.5,z],[.03,1,.034],wood)
    const foot=contactShadow(.11,.11,.004)
    foot.position.x=x;foot.position.z=z
    g.add(foot)
  }
  // Cross braces at the ends, the shade under the bottom tray and leaves trodden beside it.
  for(const x of [5.134,6.016]) {
    rod(g,[x,.08,1.34],[x,.9,1.646],.007,wood,6)
    rod(g,[x,.08,1.646],[x,.9,1.34],.007,wood,6)
  }
  const under=contactShadow(.94,.46,.003)
  under.position.x=5.575;under.position.z=1.49
  g.add(under)
  const drop=random(417)
  for(let i=0;i<14;i++){
    const leaf=new T.Mesh(new T.CircleGeometry(.014+.016*drop(),7),greens[i%2])
    leaf.rotation.set(-Math.PI/2,0,drop()*6.3)
    leaf.scale.y=.45+.25*drop()
    leaf.position.set(5.1+drop()*.95,.006+i*.0002,1.14+drop()*.3)
    g.add(leaf)
  }
  said('shop-vegetable-crates')
}

// Gives placed produce a painted skin, keeping each piece's own tint and finish.
const skins = new Map<T.Material, T.Material>()
function repaintPiece(piece: T.Object3D, name: 'onionskin') {
  piece.traverse(part => {
    if (!(part instanceof T.Mesh) || Array.isArray(part.material)) return
    if (!skins.has(part.material)) {
      const made = (part.material as T.MeshStandardMaterial).clone()
      made.map = paintedMap(name, 'color')
      skins.set(part.material, made)
    }
    part.material = skins.get(part.material)!
  })
}

// A new skin over a modelled fruit. Its old UV layout does not fit a flat picture, so the picture is
// projected straight through the piece, which leaves no seam.
function skinPiece(piece: T.Object3D, name: 'potatoskin') {
  piece.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const at=part.geometry.attributes.position, uv=new Float32Array(at.count*2)
    for(let i=0;i<at.count;i++) uv.set([(at.getX(i)+.6*at.getZ(i))/.07,(at.getY(i)+.45*at.getZ(i)-.3*at.getX(i))/.07],i*2)
    part.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    if(!skinned.has(name)) skinned.set(name,new T.MeshStandardMaterial({map:mirroredMap(name),roughness:.9,envMapIntensity:.35}))
    part.material=skinned.get(name)!
  })
}
const skinned=new Map<string,T.MeshStandardMaterial>()
