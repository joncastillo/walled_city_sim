//<soap
//<pills
import { opiumTin } from '../../../../components/props/opium-tin'
import { paintedMap } from '../../../../materials/painted'
import { storyCards } from './counter-goods'
//story-tin>
import { pillShelf } from './pill-shelf'
//pills>
import { soapBars } from './counter-goods'
//soap>
import { sections } from './said'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { shampooBottle, shampooKinds } from '../../../../components/retail/shampoo-bottle'

function print(name:string,ink:string,paper:string) {
  const map=canvasMap(256,160,c=>{
    c.fillStyle=paper
    c.fillRect(0,0,256,160)
    c.fillStyle=ink
    for(const x of [12,22]){
      c.strokeStyle=ink
      c.lineWidth=x===12 ? 5 : 2
      c.strokeRect(x,x,256-x*2,160-x*2)
    }
    for(const x of [79,128,177]){
      c.beginPath()
      c.arc(x,80,52,0,Math.PI*2)
      c.fill()
    }
    c.textAlign='center'
    c.font='bold 58px serif'
    c.fillStyle=paper
    c.fillText(name,128,101,180)
  })
  return new T.MeshLambertMaterial({map})
}

export function sundries(g:T.Group,y:number) {
  const soap=new T.MeshLambertMaterial({map:paintedMap('soapwrap','color')})
  const wash=print('\u6d17\u9aee','#885325','#efce69')
  const said=sections(g)
  function face(z:number,h:number,width:number,height:number,x:number,material:T.Material) {
    const label=new T.Mesh(new T.PlaneGeometry(width,height),material)
    label.rotation.y=-Math.PI/2
    label.position.set(x,y+h,z)
    g.add(label)
  }
  for(let i=0;i<8;i++){
    const z=-.33+(i%2)*.119,h=.021+Math.floor(i/2)*.043
    box(g,[-.104,y+h,z],[.068,.042,.113],'#27756b')
    face(z,h,.111,.041,-.139,soap)
  }
  //<soap
  soapBars(g,y)
  //soap>
  said('shop-soap')
  // Four at the front, three behind in the gaps, one kind beside another as they came from the carton.
  for(let i=0;i<7;i++){
    const back=i>3
    const bottle=shampooBottle(shampooKinds[[0,0,1,2,1,2,0][i]],i+1)
    bottle.position.set(back?-.035:-.106,y,back?-.067+(i-4)*.078:-.106+i*.078)
    bottle.rotation.y=-Math.PI/2+[.09,-.07,.04,-.14,.08,-.1,.13][i]
    g.add(bottle)
  }
  said('shop-shampoo')
  //<pills
  pillShelf(g,y)
  //pills>
  said('shop-pills')
}

// Dark polished hardwood: fine grain, rubbed pale along the edges, with dust dulling it.
let polished:T.Material|undefined
function standWood() {
  const map=canvasMap(256,64,c=>{
    const r=random(419)
    c.fillStyle='#42261a'
    c.fillRect(0,0,256,64)
    for(let i=0;i<150;i++){
      c.fillStyle=i%3 ? `rgba(18,8,4,${.2+r()*.35})` : `rgba(132,76,40,${.15+r()*.25})`
      c.fillRect(r()*256-40,r()*64,30+r()*150,1+r()*1.5)
    }
    for(const y of [0,61]) for(let x=0;x<256;x+=9){
      c.fillStyle=`rgba(178,126,78,${r()*.6})`
      c.fillRect(x,y+r()*2,4+r()*8,1.5)
    }
    for(let i=0;i<260;i++){
      c.fillStyle='rgba(188,174,150,.2)'
      c.fillRect(r()*256,r()*64,1,1)
    }
  })
  return new T.MeshStandardMaterial({map,roughness:.4})
}

// Cut the shelf and its brackets from side profiles in metres. The rounded nose
// belongs to the board so there is no buried cylinder along the front edge.
function shelfPart(g: T.Group, profile: T.Shape, x: number, width: number, wood: T.Material) {
  const geo = new T.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false, curveSegments: 8 })
  geo.rotateY(-Math.PI / 2)
  const { position, normal, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const end = Math.abs(normal.getX(i)) > .9
    const u = end ? position.getZ(i) : position.getX(i)
    const v = Math.abs(normal.getY(i)) > .7 ? position.getZ(i) : position.getY(i)
    uv.setXY(i, (u + x) / wood.userData.grain, v / wood.userData.grain)
  }
  const part = new T.Mesh(geo, wood)
  part.position.x = x + width / 2
  g.add(part)
}

// The sealed tin on its moulded stand, on a bracket shelf at the back of the counter.
export function storyTin(g: T.Group) {
  const wood = reclaimed(1)
  const dark = polished ??= standWood()
  const board = new T.Shape()
  board.moveTo(1.651, .651)
  board.lineTo(1.768, .651)
  board.absarc(1.768, .663, .012, -Math.PI / 2, Math.PI / 2, false)
  board.lineTo(1.651, .675)
  shelfPart(g, board, 2.856, .226, wood)

  // The uprights clear the freezer's rear trim at z = 1.656.
  const brace = new T.Shape()
  brace.moveTo(1.651, .586)
  brace.lineTo(1.662, .586)
  brace.lineTo(1.757, .6507)
  brace.lineTo(1.651, .6507)
  for (const x of [2.754, 2.958]) {
    shelfPart(g, brace, x, .018, wood)
    box(g, [x, .753, 1.666], [.018, .1554, .018], wood)
    for (const y of [.704, .813]) rod(g, [x, y, 1.6752], [x, y, 1.678], .0045, '#4b3b28', 12)
  }
  const tin = new T.Group()
  tin.position.set(2.846, .6753, 1.718)
  tin.rotation.y = .19
  g.add(tin)
  for (const x of [-.058, .058]) for (const z of [-.032, .032]) {
    rod(tin, [x, 0, z], [x, .0066, z], .007, dark, 12)
  }
  const step = (base: number, w: number, d: number, h: number, radius: number) => {
    const slab = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), dark)
    slab.position.y = base + h / 2
    tin.add(slab)
  }
  step(.0068, .15, .096, .009, .0035)
  step(.016, .136, .084, .008, .0015)
  const can = opiumTin()
  can.position.y = .0242
  tin.add(can)
}
