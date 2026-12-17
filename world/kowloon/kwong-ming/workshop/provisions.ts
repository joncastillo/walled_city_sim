import { pulseBag } from '../../../../components/props/pulse-bag'
import { sundries, storyTin } from './sundries'
import { keeperCounter, packet } from './counter-stock'
import { freshStock } from './fresh-stock'
import { reclaimed } from '../../../../materials/reclaimed'
import * as T from 'three'
import { box,rod,glow,random } from '../../../../engine/objects'
import { stockLabels, dryGoods, bottleRow } from './stock'
import { aged } from '../../../../materials/oxidation'
import { windowMesh } from './mesh'

export function provisions(g:T.Group,tile:T.Material,wall:T.Material) {
  const wood = reclaimed(2)
  const printed = stockLabels()
  const mung=pulseBag(printed[2],['#89953f','#798332','#acaa52','#767527'])
  const packages=['carton','packet','mung','packet','jar','can'] as const
  const frame = aged('#526758')
  box(g,[3.31,-.06,1.22],[3.62,.12,2.44],tile)
  box(g,[3.41,2.7,1.22],[3.42,.14,2.44],wall)
  for(const z of [-.05,2.49]) box(g,[3.41,1.315,z],[3.42,2.63,.1],wall)
  box(g,[5.93,-.06,.92],[1.62,.12,1.68],tile)
  box(g,[5.98,2.7,.92],[1.72,.14,1.68],wall)
  for(const z of [.13,1.71]) box(g,[5.93,1.313,z],[1.62,2.626,.1],wall)
  box(g,[6.79,1.313,.92],[.1,2.626,1.68],wall)
  box(g,[5.17,1.313,2.1],[.1,2.626,.68],wall)
  box(g,[5.17,1.313,.04],[.1,2.626,.08],wall)
  freshStock(g,wood)
  const front=new T.Group()
  front.position.x=-.53
  g.add(front)
  box(g,[1.229,.003,1.22],[.542,.018,2.434],tile)
  box(g,[1.435,2.7,1.22],[.53,.14,2.44],wall)
  box(g,[1.435,1.313,-.05],[.53,2.626,.1],wall)
  // Continue the shop corner up to the lintel and back to the tiled washstand wall.
  box(g,[1.335,1.665,2.49],[.73,3.33,.1],wall)
  box(g,[1.10,1.575,2.392],[.14,1.53,.096],tile)
  box(front,[1.6,2.835,1.22],[.2,.99,2.44],tile)
  box(front,[1.6,.405,1.785],[.2,.81,1.31],tile)
  box(front,[1.6,1.17,.045],[.2,2.34,.09],frame)
  for(const z of [.103,1.144,2.394]) box(front,[1.49,1.16,z],[.14,2.32,.062],frame)
  for(const y of [.828,2.319]) box(front,[1.456,y,1.765],[.21,.04,1.24],frame)
  for(let j=0;j<7;j++) rod(front,[1.391,.837,1.194+j*.19],[1.391,2.316,1.194+j*.19],.011,frame)
  windowMesh(front)
  box(front,[1.51,1.574,1.765],[.009,1.445,1.158],
    new T.MeshPhongMaterial({color:'#c5ddd2',transparent:true,opacity:.13,depthWrite:false}))
  box(front,[1.585,2.224,.625],[.224,.21,1],frame)
  for(const z of [.15,1.094])
    box(front,[1.448,1.06,z],[.07,2.12,.046],frame)
  for(let i=0;i<5;i++){
    const y=2.11-i*.054
    box(front,[1.452,y,.622],[.033,.053,.91],frame)
    rod(front,[1.434,y-.022,.17],[1.434,y-.022,1.074],.008,'#8c8876',8)
  }
  box(front,[1.445,1.838,.622],[.057,.052,.916],'#554f46')
  for(const z of [.55,.69]) rod(front,[1.44,1.84,z],[1.37,1.84,z],.01,frame)
  rod(front,[1.37,1.84,.55],[1.37,1.84,.69],.01,frame)
  rod(g,[3.22,2.45,.61],[3.22,2.45,1.99],.023,glow('#ffdda1',2))
  keeperCounter(g,wood)
  storyTin(g)
  const rng=random(63)
  const parent=g
  function cabinet(x:number,z:number,yaw:number,base:number,rows:number,seed:number) {
    const g=new T.Group()
    const wood=reclaimed(seed)
    g.rotation.y=yaw
    if(yaw>0) g.scale.x=.79
    g.position.set(x,base,z)
    parent.add(g)
    const height=rows*.39+.09
    for(const end of [-.43,.43]) box(g,[0,height/2,end],[.42,height,.05],wood)
    box(g,[.196,height/2,0],[.026,height,.81],wood)
    box(g,[0,height-.02,0],[.36,.04,.81],wood)
    const labels=['#973525','#caa058','#51706a','#cd6021','#895532','#455e78']
    for(let row=0;row<rows;row++) {
      const y=.102+.39*row
      box(g,[0,y,0],[.36,.039,.80],wood)
      if(seed===2 && row===3){
        sundries(g,y+.0195)
        continue
      }
      if(rows>2 && row===2 && seed!==1){
        dryGoods(g,y+.039/2,seed)
        continue
      }
      if(row===rows-1 && (seed%2 || yaw<0)){
        bottleRow(g,y+.02,seed)
        continue
      }
      for(let i=0;i<4;i++) {
        const z=-.295+i*.195+.014*rng()
        const h=.134+.154*rng()
        const kind=seed===2 && row===1 && i===0 ? 2 : Math.floor(rng()*packages.length)
        const pack=packages[kind]
        const label=labels[kind]
        if(rng()>.14){
          const backHeight=.14+rng()*.146
          box(g,[.092,y+.02+backHeight/2,z],[.153,backHeight,.157],labels[(kind+seed)%6])
          box(g,[.014,y+.02+backHeight*.57,z],[.005,.033,.158],'#c6b490')
        }
        if(pack==='mung'){
          mung(g,y+.02,z)
        } else if(pack==='packet'){
          packet(g,y+.02,z,printed[kind],label,rng())
        } else if(pack==='jar' || pack==='can') {
          rod(g,[-.09,y+.021,z],[-.09,y+h,z],.066,label,12)
          const wrap=new T.Mesh(new T.CylinderGeometry(.067,.067,kind===4 ? h*.48 : h-.04,12,1,true,-2.71,2.28),printed[kind])
          wrap.position.set(-.09,y+(h+.021)/2,z)
          g.add(wrap)
          if(kind===4){
            rod(g,[-.09,y+h,z],[-.09,y+h+.022,z],.049,'#574122',14)
            rod(g,[-.09,y+h+.022,z],[-.09,y+h+.044,z],.055,'#bb8e48',16)
          } else {
            for(const top of [y+.021,y+h]) rod(g,[-.09,top,z],[-.09,top+.009,z],.069,frame,12)
          }
        } else {
          box(g,[-.086,y+.021+h/2,z],[.183,h,.146],label)
          const face=new T.Mesh(new T.PlaneGeometry(.14,h-.009),printed[kind])
          face.rotation.y=-Math.PI/2
          face.position.set(-.18,y+.021+h/2,z)
          g.add(face)
        }
      }
    }
  }
  cabinet(4.86,1.86,0,0,5,2)
  for(let i=0;i<3;i++) cabinet(2.16+i*.94,.171,Math.PI/2,0,6,i+1)
  for(const i of [0,2]) cabinet(2.15+i*.94,2.225,-Math.PI/2,1.36,2,i)
}
