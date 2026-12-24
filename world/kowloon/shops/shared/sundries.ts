//<soap
//<pills
import { paintedMap } from '../../../../materials/painted'
import { opiumTin } from '../../../../components/props/opium-tin'
import { pillJar } from './counter-goods'
//pills>
import { soapBars } from './counter-goods'
//soap>
import { sections } from './said'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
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
  const pills=print('\u85e5\u4e38','#a52623','#e9c795')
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
    bottle.rotation.y=-Math.PI/2+[.12,-.07,.04,-.3,.1,-.12,.18][i]
    g.add(bottle)
  }
  said('shop-shampoo')
  for(let i=0;i<3;i++){
    const z=.202+i*.076
    box(g,[-.085,y+.05,z],[.11,.1,.07],'#a63426')
    face(z,.05,.068,.098,-.141,pills)
  }
  //<pills
  pillJar(g,y)
  //pills>
  said('shop-pills')
}

// The sealed tin on its moulded stand, on a bracket shelf at the back of the counter.
export function storyTin(g:T.Group){
  const wood=new T.MeshStandardMaterial({color:'#5a3c24',roughness:.55})
  const dark=new T.MeshStandardMaterial({color:'#3e2a1a',roughness:.62})
  box(g,[2.856,.663,1.709],[.226,.024,.118],wood)
  rod(g,[2.743,.663,1.768],[2.969,.663,1.768],.012,wood,10)
  for(const x of [2.753,2.959]){
    box(g,[x,.753,1.667],[.02,.156,.034],dark)
    rod(g,[x,.652,1.66],[x,.586,1.65],.008,dark,8)
    rod(g,[x,.652,1.75],[x,.592,1.652],.007,dark,8)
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
