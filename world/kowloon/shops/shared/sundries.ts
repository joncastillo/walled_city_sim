//<soap
//<pills
//<story-tin
import { paintedMap } from '../../../../materials/painted'
import { storyCards } from './counter-goods'
//story-tin>
import { pillJar } from './counter-goods'
//pills>
import { soapBars } from './counter-goods'
//soap>
import { sections } from './said'
import * as T from 'three'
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

export function storyTin(g:T.Group){
  const tin=new T.Group()
  box(g,[2.856,.663,1.709],[.226,.024,.118],'#634832')
  for(const x of [2.753,2.959]) box(g,[x,.753,1.709],[.02,.156,.118],'#58402b')
  tin.position.set(2.837,.675,1.711)
  tin.rotation.y=.19
  g.add(tin)
  box(tin,[0,.029,0],[.123,.058,.079],'#79603f')
  box(tin,[0,.056,0],[.127,.012,.082],'#403827')
  const seal=new T.Mesh(new T.PlaneGeometry(.082,.036),print('\u9d09\u7247','#492412','#d3a357'))
  seal.position.set(0,.027,.04)
  tin.add(seal)
  //<story-tin
  storyCards(tin)
  //story-tin>
}
