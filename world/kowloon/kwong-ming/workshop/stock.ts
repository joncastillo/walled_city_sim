import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, paint, random, rod } from '../../../../engine/objects'
import { good } from '../../../../components/retail/goods'
import { paperLabel } from '../../../../components/retail/goods/labels'
import { scan } from '../../../../materials/scans'

export function stockLabels() {
  return [
    ['\u9999\u8336','CHINESE TEA','#943526'],
    ['\u9905\u4e7e','BISCUITS','#b88639'],
    ['\u7da0\u8c46','MUNG BEANS','#386457'],
    ['\u85af\u7247','POTATO CHIPS','#c15d23'],
    ['\u82b1\u751f','PEANUTS','#704323'],
    ['\u725b\u5976','MILK','#345776'],
  ].map(([name,caption,color],kind)=>{
    const scale=matchMedia('(pointer:coarse)').matches ? 1 : 2
    const map=canvasMap(192*scale,192*scale,c=>{
      c.scale(scale,scale)
      c.fillStyle=color
      c.fillRect(0,0,192,192)
      c.strokeStyle='#e3bb71'
      c.lineWidth=4
      if(kind%2===0) c.strokeRect(6,7,180,178)
      else for(const y of [7,13,178,184]) c.fillRect(0,y,192,2)
      c.fillStyle='#f7e2b0'
      c.beginPath()
      if(kind%3===0) c.ellipse(96,75,82,54,0,0,2*Math.PI)
      else if(kind%3===1) c.rect(0,31,192,81)
      else {
        c.moveTo(5,74)
        c.lineTo(96,14)
        c.lineTo(187,74)
        c.lineTo(96,134)
        c.closePath()
      }
      c.fill()
      c.textAlign='center'
      c.fillStyle=color
      c.font='900 59px "Microsoft JhengHei",sans-serif'
      if(kind%3===2) c.font='bold 44px serif'
      c.fillText(name,96,kind%3===2?88:96)
      c.fillStyle='#fff0c8'
      c.font='bold 23px Georgia'
      c.fillText(caption,96,161,162)
      const r=random(name.charCodeAt(0))
      for(let i=0;i<2300;i++){
        c.fillStyle=i%2?'#fff7dc45':'#4e301629'
        c.fillRect(r()*192,r()*192,.7+r(),.7+r())
      }
      for(const x of [3,187]) for(let i=0;i<100;i++)
        c.fillRect(x+r()*3,r()*192,1,1+r()*6)
    })
    return new T.MeshLambertMaterial({map})
  })
}

export function noodleTray(g:T.Group) {
  const wood=new T.MeshStandardMaterial({...scan('wood_table_001'),roughness:.92})
  const tray=new T.Group()
  tray.position.set(2.88,.91,-1.19)
  tray.rotation.y=.07
  g.add(tray)
  box(tray,[0,.009,0],[.67,.018,.484],wood)
  for(const s of [-1,1]){
    box(tray,[.33*s,.043,0],[.012,.05,.48],wood)
    box(tray,[0,.043,.235*s],[.647,.05,.012],wood)
  }
  const r=random(357)
  const noodle=new T.MeshStandardMaterial({color:'#e1bf77',roughness:.91})
  for(let i=0;i<6;i++){
    const path:T.Vector3[]=[]
    for(let j=0;j<=144;j++){
      const a=j*Math.PI/6, radius=.061+.013*Math.sin(a*1.07)+r()*.006
      path.push(new T.Vector3(radius*Math.cos(a)*1.15,.024+j*.00034+.005*Math.sin(a*2.2),radius*Math.sin(a)))
    }
    const nest=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),216,.0035,5),noodle)
    nest.position.set((i%3-1)*.207,0,(i<3?-.098:.098)+.009*r())
    nest.rotation.y=r()*.8
    tray.add(nest)
  }
}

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

const cards=['\u8766\u7c73','\u91d1\u9264','\u8766\u4e7e'].map(text=>
  new T.MeshLambertMaterial({map:canvasMap(192,96,c=>{
    c.fillStyle='#eadfbe'
    c.fillRect(0,0,192,96)
    c.fillStyle='#9d2f20'
    c.font='bold 70px "KaiTi",serif'
    c.fillText(text,23,73)
  })}))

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
    pile.position.set(0,y+.115,z)
    pile.scale.set(.162,.108+.018*Math.sin(seed+i),.115)
    g.add(pile)
    const card=new T.Mesh(new T.PlaneGeometry(.124,.062),cards[i])
    card.position.set(-.13,y+.224,z+.01*Math.cos(seed+i))
    rod(g,[-.137,y+.11,z],[-.127,y+.223,z],.003,'#a18155',5)
    card.rotation.set(0,-Math.PI/2,0)
    card.rotateX(-.41)
    card.rotateZ(.115*Math.sin(i+seed))
    g.add(card)
  }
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
