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

// The sealed tin on its moulded stand, on a bracket shelf at the back of the counter.
export function storyTin(g:T.Group){
  const wood=reclaimed(1)
  const dark=polished??=standWood()
  box(g,[2.856,.663,1.709],[.226,.024,.118],wood)
  rod(g,[2.743,.663,1.768],[2.969,.663,1.768],.012,wood,10)
  for(const x of [2.753,2.959]){
    box(g,[x,.753,1.667],[.02,.156,.034],wood)
    rod(g,[x,.652,1.66],[x,.586,1.65],.008,wood,8)
    rod(g,[x,.652,1.75],[x,.592,1.652],.007,wood,8)
    // Screws hold the upright to the counter's back.
    for(const y of [.704,.813]) rod(g,[x,y,1.683],[x,y,1.686],.0045,'#4b3b28',10)
  }
  const tin=new T.Group()
  tin.position.set(2.846,.675,1.718)
  tin.rotation.y=.19
  g.add(tin)
  // A low stand with a moulded edge on four stub feet.
  for(const x of [-.058,.058]) for(const z of [-.032,.032]) rod(tin,[x,0,z],[x,.007,z],.007,dark,8)
  const step=(y:number,w:number,d:number,h:number)=>{
    const slab=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.004,h/2)),dark)
    slab.position.y=y
    tin.add(slab)
  }
  step(.012,.15,.096,.01)
  step(.02,.136,.084,.008)
  const can=opiumTin()
  can.position.y=.024
  tin.add(can)
}
