//<dried-shrimp
import { repaint } from '../../../../materials/painted'
import { shrimpScoop } from './shrimp-scoop'
//dried-shrimp>
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, paint, random, rod } from '../../../../engine/objects'
import { good } from '../../../../components/retail/goods'
import { packLabel, paperLabel } from '../../../../components/retail/goods/labels'
import { scan } from '../../../../materials/scans'
import { tag } from '../../../../engine/tag'

export const stockLabels = () => [
  ['\u9999\u8336', 'CHINESE TEA', '#943526', '#d9a441', 'tea'],
  ['\u9905\u4e7e', 'BISCUITS', '#b07a2c', '#7c2a1c', 'biscuits'],
  ['\u7da0\u8c46', 'MUNG BEANS', '#386457', '#e0b65a', 'beans'],
  ['\u85af\u7247', 'POTATO CHIPS', '#b5481f', '#f0c04c', 'chips'],
  ['\u82b1\u751f', 'PEANUTS', '#6b3a1e', '#d99a3a', 'peanuts'],
  ['\u725b\u5976', 'MILK', '#2f5479', '#e6cf8a', 'milk'],
].map(([name, caption, color, accent, picture], seed) => packLabel({ name, caption, color, accent, picture }, seed))

export function noodleTray(g:T.Group) {
  const wood=new T.MeshStandardMaterial({...scan('wood_table_001'),roughness:.92})
  const tray=new T.Group()
  tray.name='birthday-tray'
  tray.position.set(2.88,.91,-1.19)
  tray.rotation.y=.07
  g.add(tray)
  box(tray,[0,.009,0],[.67,.018,.484],wood)
  // Boards lapped at the corners, with a rounded top edge rubbed smooth and two battens underneath.
  for(const s of [-1,1]){
    box(tray,[.33*s,.04,0],[.014,.046,.488],wood)
    box(tray,[0,.04,.237*s],[.646,.046,.014],wood)
    rod(tray,[.33*s,.064,-.244],[.33*s,.064,.244],.008,wood,10)
    rod(tray,[-.337,.064,.237*s],[.337,.064,.237*s],.008,wood,10)
    box(tray,[.21*s,-.008,0],[.045,.016,.49],wood)
    for(const t of [-1,1]) for(const y of [.028,.052])
      rod(tray,[.337*s,y,.222*t],[.34*s,y,.222*t],.0035,'#3a3028',6)
  }
  // A split bamboo mat lines the floor, dusted with the flour shaken off the nests.
  const mat=new T.Mesh(new T.PlaneGeometry(.644,.458).rotateX(-Math.PI/2),matting)
  mat.position.y=.0188
  tray.add(mat)
  const r=random(357)
  const noodle=['#e1bf77','#ead090','#d3ab62'].map(color=>new T.MeshStandardMaterial({color,roughness:.78}))
  // Each nest is one long hank wound by hand: several thin strands that wander and cross, with loose ends.
  for(let i=0;i<6;i++){
    const whole=i===1 || i===5
    const nest=new T.Group()
    nest.name='noodle-nest'
    nest.userData.whole=whole
    for(let n=0;n<9;n++){
      const path:T.Vector3[]=[], start=r()*7, size=.045+.027*r(), cx=(r()-.5)*.022, cz=(r()-.5)*.02
      for(let j=0;j<=44;j++){
        const a=start+j*Math.PI/6.5, radius=size+.011*Math.sin(a*2.3+n)+r()*.007
        path.push(new T.Vector3(cx+radius*Math.cos(a)*1.15,.022+n*.0042+.006*Math.sin(a*3.1+n*2)+j*.0001,cz+radius*Math.sin(a)))
      }
      // A loose end trails out of the top of the hank.
      const end=path[path.length-1]
      path.push(end.clone().multiplyScalar(1.22).setY(end.y-.008),end.clone().multiplyScalar(1.36).setY(.022))
      const strand=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),150,.00235,4),noodle[n%3])
      if(!whole){
        // The served hanks are part eaten: a wedge is missing from one side.
        const indices=strand.geometry.index!, p=strand.geometry.attributes.position, kept:number[]=[]
        for(let j=0;j<indices.count;j+=3){
          const k=indices.getX(j)
          if(p.getX(k)<Math.abs(p.getZ(k))*1.6) kept.push(k,indices.getX(j+1),indices.getX(j+2))
        }
        strand.geometry.setIndex(kept)
      }
      nest.add(strand)
    }
    nest.position.set((i%3-1)*.207,0,(i<3?-.098:.098)+.009*r())
    nest.rotation.y=r()*.8
    tray.add(nest)
  }
}

const matting=new T.MeshStandardMaterial({roughness:.85,map:canvasMap(512,360,c=>{
  const r=random(358)
  c.fillStyle='#4a3718'
  c.fillRect(0,0,512,360)
  // Over and under weave: short lengths of split cane, alternating across and along.
  for(let x=0;x<512;x+=16) for(let y=0;y<360;y+=16){
    const across=(x/16+y/16)%2===0
    for(let k=1;k<16;k+=5){
      c.fillStyle=['#b69458','#a5834a','#c6a768','#94733d'][Math.floor(r()*4)]
      if(across) c.fillRect(x,y+k,15,3.6)
      else c.fillRect(x+k,y,3.6,15)
    }
  }
  for(let i=0;i<5200;i++){
    c.fillStyle=`rgba(238,230,208,${.2+r()*.6})`
    c.fillRect(r()*512,r()*360,1+r()*2.4,1+r()*2)
  }
})})

const shrimp=new T.MeshStandardMaterial({roughness:.87,map:canvasMap(256,256,c=>{
  const r=random(159)
  c.fillStyle='#873e24'
  c.fillRect(0,0,256,256)
  c.lineWidth=3
  for(let i=0;i<4000;i++){
    const a=r()*6
    c.strokeStyle=['#d07942','#923a22','#eda968','#b45826','#6e3523'][i%5]
    c.beginPath()
    c.arc(256*r(),256*r(),2+r()*4,a,a+3.6)
    c.stroke()
  }
})})

//<card-gamngau
// Brush-written cards, each with its price by the catty.
const cards=([['\u8766\u7c73','$8'],['\u91d1\u9264','$14'],['\u8766\u4e7e','$11']] as const).map(([text,price],i)=>
  new T.MeshLambertMaterial({side:T.DoubleSide,emissive:'#24201a',map:canvasMap(384,192,c=>{
    c.fillStyle='#eadfbe'
    c.fillRect(0,0,384,192)
    for(let k=0;k<420;k++){
      c.fillStyle=k%2?'#8a6a3426':'#fff6da33'
      c.fillRect((k*97+i*31)%384,(k*53)%192,2+k%7,1+k%2)
    }
    c.strokeStyle='#9d2f20'
    c.lineWidth=6
    c.strokeRect(8,8,368,176)
    c.textAlign='center'
    c.fillStyle='#8f2416'
    c.font='bold 104px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(text,192,108)
    c.fillStyle='#1d140c'
    c.font='bold 48px "Comic Sans MS",cursive'
    c.fillText(price+' \u65a4',192,170)
    //<card-haamai
    if(i===0){
      // The keeper's red seal for the good grade.
      c.strokeStyle=c.fillStyle='#b3271e'
      c.lineWidth=5
      c.beginPath();c.arc(334,142,28,0,7);c.stroke()
      c.font='bold 34px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText('\u975a',334,154)
    }
    //card-haamai>
    //<card-hagon
    if(i===2){
      // A strip of red paper pasted over one corner: just in.
      c.save();c.translate(52,40);c.rotate(-.62)
      c.fillStyle='#b3271e';c.fillRect(-66,-18,132,36)
      c.fillStyle='#f4e3ae';c.font='bold 30px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText('\u65b0\u5230',0,11)
      c.restore()
    }
    //card-hagon>
    if(i===1){
      // A teacup ring and the old price struck through on the golden hook card.
      c.strokeStyle='#7a4a1c55';c.lineWidth=7;c.beginPath();c.arc(318,58,34,.4,5.9);c.stroke()
      c.strokeStyle='#2a1c10b0';c.lineWidth=3;c.beginPath();c.moveTo(20,150);c.lineTo(92,132);c.stroke()
    }
    if(i===2){
      // Damp has crept up this card and a brass pin holds its torn corner.
      const damp=c.createLinearGradient(0,120,0,192);damp.addColorStop(0,'#6a4a2000');damp.addColorStop(1,'#6a4a20a0')
      c.fillStyle=damp;c.fillRect(0,120,384,72)
      c.fillStyle='#3a2c1c';c.beginPath();c.moveTo(384,0);c.lineTo(334,0);c.lineTo(384,42);c.fill()
      c.fillStyle='#b8913c';c.beginPath();c.arc(192,18,10,0,7);c.fill()
    }
  })}))
//card-gamngau>
//!card-gamngau const cards=['\u8766\u7c73','\u91d1\u9264','\u8766\u4e7e'].map(text=> new T.MeshLambertMaterial({map:canvasMap(192,96,c=>{ c.fillStyle='#eadfbe' c.fillRect(0,0,192,96) c.fillStyle='#9d2f20' c.font='bold 70px "KaiTi",serif' c.fillText(text,23,73) })}))

export function dryGoods(g:T.Group,y:number,seed:number) {
  for(let i=0;i<3;i++){
    const z=(i-1)*.263
    const paper=['#987349','#bd9b69','#958367'][(i+seed)%3]
    box(g,[0,y+.006,z],[.35,.012,.253],paper)
    for(const side of [-1,1])
      box(g,[0,y+.094,z+side*.121],[.35,.164,.011],paper)
    box(g,[.169,y+.094,z],[.012,.164,.231],paper)
    box(g,[-.169,y+.069,z],[.012,.114,.231],paper)
    box(g,[0,y+.064,z],[.326,.104,.231],shrimp)
    const pile=new T.Mesh(new T.SphereGeometry(1,16,9,0,Math.PI*2,0,Math.PI/2),shrimp)
    pile.position.set(0,y+.108,z)
    pile.scale.set(.15,.074,.104)
    g.add(pile)
    good(g,'shrimps',[0,y+.108,z],i%2*Math.PI,{},[1,.95+.12*Math.sin(seed+i),1])
    const card=new T.Mesh(new T.PlaneGeometry(i?.124:.088,i?.062:.118),cards[i])
    // The dried shrimp card carries the seller's drawing.
    if(i===0) repaint(card,'cardhaamai')
    card.position.set(-.13,y+.224,z+.01*Math.cos(seed+i))
    rod(g,[-.137,y+.11,z],[-.127,y+.223,z],.003,'#a18155',5)
    card.rotation.set(0,-Math.PI/2,0)
    card.rotateX(-.41)
    card.rotateZ(.115*Math.sin(i+seed))
    g.add(tag(card, ['shop-card-haamai','shop-card-gamngau','shop-card-hagon'][i]))
  }
  //<dried-shrimp
  shrimpScoop(g,y)
  //dried-shrimp>
}

const sauces=[
  {name:'\u751f\u62bd',caption:'LIGHT SOY',ink:'#9b2a1c',paper:'#efdfb4',accent:'#c8922f'},
  {name:'\u8001\u62bd',caption:'DARK SOY',ink:'#26392c',paper:'#e8d5a0',accent:'#a5311f'},
  {name:'\u8814\u6cb9',caption:'OYSTER SAUCE',ink:'#7d1f1a',paper:'#e9c766',accent:'#8c4a1c'},
  {name:'\u9ebb\u6cb9',caption:'SESAME OIL',ink:'#5d3414',paper:'#f0e2bd',accent:'#c0762a'},
]
let sauceLabels:T.Material[]|undefined

export function bottleRow(g:T.Group,y:number,seed:number) {
  sauceLabels??=sauces.map(paperLabel)
  const caps=['#a8321f','#c39a3b','#2d4b38','#d8cfae'].map(color=>paint(color))
  const r=random(seed*97+5)
  for(let i=0;i<9;i++){
    const kind=(Math.floor(i/3)+seed)%4
    const tall=.93+.08*(kind%3)
    if(r()<.07) continue
    good(g,'sauce',[-.1+.014*(r()-.5),y,(i-4)*.087],-Math.PI/2+.5*(r()-.5),
      {Print:sauceLabels[kind],Cap:caps[kind]},[1.1,tall,1.1])
  }
}
