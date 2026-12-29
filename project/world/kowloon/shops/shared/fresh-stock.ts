//<lychees
//<onions
//<rice-price
//<pears
import { repaint } from '../../../../materials/painted'
import { crateLeaf } from './crate-leaf'
import { potatoHeap } from './potatoes'
import { dressPears, stackPears } from './pears'
//pears>
import { riceSpill } from './counter-goods'
//rice-price>
import { onionString } from './onion-string'
//onions>
import { lycheeStalks, lycheeSkins, lycheeLitter } from './lychee-bunches'
//lychees>
import { sections } from './said'
import { paintedMap } from '../../../../materials/painted'
import * as T from 'three'
import { drinksCase, meatFreezer } from '../../../../components/retail/cold-case'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { fruitDress, gingerSieve } from './fruit-dress'
import { riceSackStock, underSack } from './rice-sack-stock'
import { heap } from '../../../../components/retail/produce'
import { good } from '../../../../components/retail/goods'
import { fine } from '../../../../materials/fine'
import { enamel } from '../../../../components/signs/enamel'
import { tag } from '../../../../../engine/tag'
import { wallSocket } from '../../../../components/electrical/wall-socket'
import { trayCrate } from '../../../../components/props/tray-crate'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { aged } from '../../../../materials/oxidation'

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
  // The two barrels beside these are in shop-treats.ts.
  riceSackStock(g)
  said('shop-rice-sacks')
  const price=enamel('\u767d\u7c73',.25,.165,'#e5d094','#692e1a',0)
  price.position.set(5.43,.824,.43)
  price.rotation.y=-.91
  price.rotation.z=.09
  // Its stick stands in the white rice of the nearer sack.
  rod(g,[5.41,.4,.41],[5.41,.83,.41],.008,wood)
  g.add(price)
  repaint(price,'ricecard')
  //<rice-price
  riceSpill(g,underSack)
  //rice-price>
  said('shop-rice-price')
  const r=random(239)
  // Veined leaves; the modelled creases come from the shape's own relief map.
  const greens=['#8fb45c','#4f7c40'].map(color=>new T.MeshLambertMaterial({color,map:fine('leaf')}))
  const stalk=new T.MeshLambertMaterial({color:'#dbe3bb',map:fine('paper')})
  const trays=['potato','choi','apple','pear','lychee','onion'] as const
  for(let tier=0;tier<3;tier++){
    // Each tier steps back a little. The top one still stands clear of the back wall at z 1.66.
    const y=.19+tier*.32, z=1.456+tier*.014
    // Rails run against the inner faces of the posts. The bearers span the clear width between them.
    for(const side of [-1,1]) box(g,[5.575,y-.0064,z+side*.13],[.814,.022,.03],wood)
    for(const x of [5.1764,5.9736]) box(g,[x,y-.0308,1.486],[.018,.026,.334],wood)
    for(let i=0;i<2;i++){
      const slot=tier*2+i
      const tray=trayCrate(.398,.325,slot+1,trays[slot]==='choi'?crateLeaf():undefined)
      tray.position.set(5.372+i*.405,y+.017,z)
      g.add(tray)
    }
    for(let i=0;i<2;i++){
      const kind=trays[tier*2+i], x=5.372+i*.405
      if(kind!=='choi'){
        said('shop-vegetable-crates')
        const from=g.children.length
        if(kind==='potato') potatoHeap(g,x,y+.018,z)
        else heap(g,kind,[x,y+.018,z],[.375,.3],kind==='lychee'?3:2,r)
        // A separate draw sequence, so dressing one tray does not reshuffle the next.
        if(kind==='onion') for(const piece of g.children.slice(from)) repaintPiece(piece,'onionskin')
        //<pears
        // Set down again after the heap, so the draws for the later trays stay as they were.
        const pears = kind==='pear' ? stackPears(g, g.children.slice(from), [x,y+.018,z]) : []
        //pears>
        const fruit=g.children.length-from
        fruitDress(g,kind,[x,y+.018,z],g.children.slice(from),random(tier*2+i+811))
        //<lychees
        if(kind==='lychee') lycheeSkins(g.children.slice(from, from+fruit))
        if(kind==='lychee') lycheeStalks(g,g.children.slice(from, from+fruit),x,y+.018,z)
        if(kind==='lychee') lycheeLitter(g,x,1.22)
        //lychees>
        //<onions
        if(kind==='onion') onionString(g,6.0,y+.3,z-.19)
        //onions>
        //<pears
        if(kind==='pear') dressPears(g, pears)
        //pears>
        said(crop[kind])
        if(kind==='potato') gingerSieve(g,x+.085,y+.108,z-.04,random(877))
        said('shop-ginger')
      } else for(let k=0;k<12;k++){
        const bunch=good(g,'choi',[5.25+i*.405+.072*(k%5),y+.05+.05*Math.floor(k/5),z+.1-.02*r()],0,
          {Leaf:greens[k%2],Stalk:stalk},[.72,1.15,.72])
        bunch.rotation.set(-1.35+.16*r(),.3*(r()-.5),r()*6,'YXZ')
        bunch.userData.doc='shop-choy-sum'
      }
    }
  }
  for(const x of [5.152,5.998])for(const z of [1.334,1.638]) {
    // The front post by the onions runs on up to carry their peg.
    const high=x>5.5&&z<1.5?1.17:1
    box(g,[x,(high+.0004)/2,z],[.03,high-.0004,.034],wood)
    const foot=contactShadow(.07,.036,.004)
    foot.position.x=x;foot.position.z=z
    g.add(foot)
  }
  // Cross braces at the ends: two flat laths, one over the other, nailed to the posts and to each other.
  const iron=aged('#4a3a2c'), slope=Math.atan2(.82,.292), span=Math.hypot(.82,.292)
  for(const [post,out] of [[5.152,-1],[5.998,1]]) {
    const inner=post+out*.0184, outer=post+out*.0247
    for(const [x,lean] of [[inner,-slope],[outer,slope]]) box(g,[x,.49,1.486],[.006,.024,span],wood).rotation.x=lean
    for(const [x,y,z] of [[inner,.08,1.34],[inner,.9,1.632],[outer,.08,1.632],[outer,.9,1.34],[outer,.49,1.486]])
      rod(g,[x+out*.0031,y,z],[x+out*.0046,y,z],.0032,iron,7)
  }
  // The shade under the bottom tray, earth that has sifted through its floor and leaves trodden beside it.
  const under=contactShadow(.94,.46,.003)
  under.position.x=5.575;under.position.z=1.428
  g.add(under)
  const sift=random(1201), clod=new T.DodecahedronGeometry(1), earth=new T.MeshLambertMaterial({color:'#4c3824'})
  for(let i=0;i<70;i++){
    const crumb=new T.Mesh(clod,earth), size=i%17?.0008+sift()*.002:.004+sift()*.002
    // Thickest under the middle of the potato tray.
    crumb.position.set(5.372+(sift()-sift())*.19,size*.58,1.456+(sift()-sift())*.15)
    crumb.scale.set(size,size*.55,size*(.7+sift()*.5))
    crumb.rotation.y=sift()*6.3
    g.add(crumb)
  }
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
