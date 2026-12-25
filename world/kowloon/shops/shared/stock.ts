//<dried-shrimp
import { repaint } from '../../../../materials/painted'
import { shrimpScoop } from './shrimp-scoop'
//dried-shrimp>
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, paint, random, rod } from '../../../../engine/objects'
import { good } from '../../../../components/retail/goods'
import { packLabel } from '../../../../components/retail/goods/labels'
import { stakedCard } from '../../../../components/retail/price-card'
import { sauceBottle, sauceKinds } from '../../../../components/retail/sauce-bottle'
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
// Brush-written cards, each with its price by the catty. The golden hook and dried shrimp cards are painted pictures.
const cards=([['\u8766\u7c73','$8'],['',''],['','']] as const).map(([text,price],i)=>
  new T.MeshLambertMaterial({side:T.DoubleSide,emissive:'#24201a',alphaTest:i?.5:0,map:i?null:canvasMap(384,192,c=>{
    c.fillStyle='#eadfbe'
    c.fillRect(0,0,384,192)
    c.textAlign='center'
    c.fillStyle='#8f2416'
    c.font='bold 104px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(text,192,108)
    c.fillStyle='#1d140c'
    c.font='bold 48px "Comic Sans MS",cursive'
    c.fillText(price+' \u65a4',192,170)
  })}))
//card-gamngau>
//!card-gamngau const cards=['\u8766\u7c73','\u91d1\u9264','\u8766\u4e7e'].map(text=> new T.MeshLambertMaterial({map:canvasMap(192,96,c=>{ c.fillStyle='#eadfbe' c.fillRect(0,0,192,96) c.fillStyle='#9d2f20' c.font='bold 70px "KaiTi",serif' c.fillText(text,23,73) })}))

// Card stock that has taken the damp: bowed across and lifting at one corner.
function cockled(w:number,h:number,i:number){
  const sheet=new T.PlaneGeometry(w,h,12,6),at=sheet.attributes.position
  for(let v=0;v<at.count;v++){
    const x=at.getX(v)/w,y=at.getY(v)/h
    at.setZ(v,.009*x*x-.003*Math.cos(y*3)+Math.max(0,(i%2?x:-x)+y-.45)*.012)
  }
  sheet.computeVertexNormals()
  return sheet
}

// Kraft carton, greasy along the foot and creased, in three ages.
let kraft:T.Material[]|undefined
function binPaper(){
  return kraft??=['#a98458','#bd9b69','#9c8a68'].map((base,n)=>{
    const map=canvasMap(256,128,c=>{
      const r=random(811+n)
      c.fillStyle=base;c.fillRect(0,0,256,128)
      for(let i=0;i<1400;i++){c.fillStyle=i%2?'rgba(70,45,20,.2)':'rgba(255,232,188,.2)';c.fillRect(r()*256,r()*128,1+r()*5,1)}
      const oil=c.createLinearGradient(0,70,0,128);oil.addColorStop(0,'rgba(80,45,15,0)');oil.addColorStop(1,'rgba(80,45,15,.55)')
      c.fillStyle=oil;c.fillRect(0,70,256,58)
      for(let i=0;i<14;i++){c.fillStyle=`rgba(90,56,20,${.12+r()*.2})`;c.beginPath();c.ellipse(r()*256,50+r()*78,3+r()*18,2+r()*10,0,0,7);c.fill()}
      for(let i=0;i<5;i++){c.strokeStyle='rgba(72,48,24,.4)';c.lineWidth=1;const x=r()*256;c.beginPath();c.moveTo(x,0);c.lineTo(x+(r()-.5)*40,128);c.stroke()}
      // The cut rim, pale where it is new and black where hands reach in.
      c.fillStyle='rgba(240,218,176,.7)';c.fillRect(0,0,256,4)
    })
    return new T.MeshStandardMaterial({map,roughness:.92})
  })
}

// The three grades differ in colour: small peeled shrimp, golden hooks and the darker whole dried ones.
let grades:{heap:T.Material,pieces:T.Material}[]|undefined
function shrimpGrades(){
  return grades??=['#ffffff','#ffdca0','#d99a86'].map(tone=>{
    const under=shrimp.clone();under.color.set(tone)
    return {heap:under,pieces:new T.MeshStandardMaterial({vertexColors:true,color:tone,roughness:.55})}
  })
}

export function dryGoods(into:T.Group,y:number,seed:number) {
  // Loose small goods take the lamps as they are: in the lane's light map their heaps came out black.
  const g=new T.Group()
  g.userData.excludeFromBake=true
  into.add(g)
  for(let i=0;i<3;i++){
    const z=(i-1)*.263
    const paper=binPaper()[(i+seed)%3], grade=shrimpGrades()[i]
    box(g,[0,y+.006,z],[.35,.012,.253],paper)
    for(const side of [-1,1])
      box(g,[0,y+.094,z+side*.121],[.35,.164,.011],paper)
    box(g,[.169,y+.094,z],[.012,.164,.231],paper)
    box(g,[-.169,y+.069,z],[.012,.114,.231],paper)
    box(g,[0,y+.064,z],[.326,.104,.231],grade.heap)
    const pile=new T.Mesh(new T.SphereGeometry(1,16,9,0,Math.PI*2,0,Math.PI/2),grade.heap)
    pile.position.set(0,y+.108,z)
    pile.scale.set(.15,.074,.104)
    g.add(pile)
    good(g,'shrimps',[0,y+.108,z],i%2*Math.PI,{Shrimp:grade.pieces},[1,.95+.12*Math.sin(seed+i),1])
    //<card-gamngau
    // The golden hook card is carton with a back and an edge, and its stick really holds it.
    if(i===1){
      const at=new T.Vector3(-.13,y+.224,z+.01*Math.cos(seed+i)),turn=new T.Euler(0,-Math.PI/2,0)
      const lean=new T.Object3D()
      lean.rotation.copy(turn)
      lean.rotateX(-.41)
      lean.rotateZ(.115*Math.sin(i+seed))
      g.add(tag(stakedCard('cardgamngau',cockled(.124,.062,i),.062,at,lean.rotation,new T.Vector3(-.128,y+.105,z)),'shop-card-gamngau'))
      continue
    }
    //card-gamngau>
    const card=new T.Mesh(cockled(i?.124:.088,i?.062:.118,i),cards[i])
    // The dried shrimp card carries the seller's drawing.
    repaint(card,i?'cardhagon':'cardhaamai')
    card.position.set(-.13,y+.224,z+.01*Math.cos(seed+i))
    rod(g,[-.14,y+.11,z],[-.119,y+.215,z],.003,'#a18155',5)
    card.rotation.set(0,-Math.PI/2,0)
    card.rotateX(-.41)
    card.rotateZ(.115*Math.sin(i+seed))
    g.add(tag(card, i?'shop-card-hagon':'shop-card-haamai'))
  }
  //<dried-shrimp
  shrimpScoop(g,y)
  //dried-shrimp>
}

export function bottleRow(g:T.Group,y:number,seed:number) {
  const r=random(seed*97+5)
  for(let i=0;i<9;i++){
    // Bottles of one kind stand together, three at a time.
    const kind=sauceKinds[(Math.floor(i/3)+seed)%4]
    const tall=.93+.08*(((Math.floor(i/3)+seed)%4)%3)
    if(r()<.07) continue
    const bottle=sauceBottle(kind,seed*11+i)
    // The base stands just clear of the board. The holder undoes a narrowed cabinet's squeeze, so bottles stay round.
    const stand=new T.Group()
    stand.position.set(-.1+.014*(r()-.5),y-.0001,(i-4)*.087)
    stand.scale.x=1/g.scale.x
    bottle.rotation.y=-Math.PI/2+.5*(r()-.5)
    bottle.scale.set(1.1,tall,1.1)
    stand.add(bottle)
    g.add(stand)
  }
}
