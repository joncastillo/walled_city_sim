//<shelf-tags
//<milk
//<shelves
//<provisions-window
//<tea
//<provisions-shutter
import { paintedMap } from '../../../../materials/painted'
import { shelfTag } from '../../../../components/retail/shelf-tag'
//provisions-shutter>
import { teaBricks } from './tea-bricks'
//tea>
import { windowStickers } from '../shared/counter-goods'
//provisions-window>
import { shelfPaper } from '../shared/counter-goods'
//shelves>
import { milkPyramid } from './milk-pyramid'
//milk>
import { shelfPrice } from './shelf-prices'
//shelf-tags>
//<peanuts
import { nutCones } from './shelf-prices'
//peanuts>
//<potato-chips
import { chipString } from './shelf-prices'
//potato-chips>
//<mung-beans
import { beanSack } from './bean-sack'
//mung-beans>
import { sections } from '../shared/said'
import { hungRail } from './hung-rail'
//<coil-boxes
import { openedCoils } from './opened-coils'
//coil-boxes>
//<biscuits
import { biscuitTins } from './biscuit-tins'
//biscuits>
import { pulseBag } from '../../../../components/props/pulse-bag'
import { sundries, storyTin } from '../shared/sundries'
import { keeperCounter } from '../shared/counter-stock'
import { good } from '../../../../components/retail/goods'
import { canLabel, canMetal } from '../../../../components/retail/goods/can'
import { freshStock } from '../shared/fresh-stock'
import { reclaimed } from '../../../../materials/reclaimed'
import * as T from 'three'
import { tag } from '../../../../engine/tag'
import { box,rod,random,paint } from '../../../../engine/objects'
import { stockLabels, dryGoods, bottleRow } from '../shared/stock'
import { aged } from '../../../../materials/oxidation'
import { windowMesh } from '../shared/mesh'
import { coilBox } from '../../../../components/household/mosquito-coil'
import { keeperWall, counterClutter } from './keeper-wall'
import { shopTreats } from '../shared/shop-treats'
import { candlePack } from '../../../../components/household/candle'
import { plasticSheet } from '../../../../components/weather/plastic-sheet'
import { broomRack } from '../shared/broom-rack'
import { provisionsWear } from './provisions-wear'
import { provisionsKit } from './provisions-kit'

// Narration ids in the order of stockLabels.
const goodsIds = ['shop-tea','shop-biscuits','shop-mung-beans','shop-potato-chips','shop-peanuts','shop-milk']

export function provisions(g:T.Group,tile:T.Material,wall:T.Material) {
  const wood = reclaimed(2)
  const printed = stockLabels()
  ;(printed[3] as T.MeshLambertMaterial).map = paintedMap('chipbag', 'color')
  ;(printed[4] as T.MeshLambertMaterial).map = paintedMap('peanutbag', 'color')
  // Soda crackers come in their own printed cartons.
  ;(printed[1] as T.MeshLambertMaterial).map = paintedMap('crackers', 'color')
  // Some labels have yellowed or rusted.
  const scuff = random(613), worn = printed.map(label => ['#cbb58f', '#9c7c5c'].map(tone => {
    const faded = label.clone() as T.MeshLambertMaterial
    faded.color.multiply(new T.Color(tone))
    return faded
  }))
  const label = (kind: number) => scuff() < .45 ? worn[kind][Math.floor(scuff() * 2)] : printed[kind]
  const mung=pulseBag(printed[2],['#89953f','#798332','#acaa52','#767527'])
  const packages=['carton','packet','mung','packet','jar','can'] as const
  const frame = aged('#526758')
  const said = sections(g)
  box(g,[3.31,-.06,1.22],[3.62,.12,2.44],tile)
  box(g,[3.41,2.7,1.22],[3.42,.14,2.44],wall)
  for(const z of [-.05,2.49]) box(g,[3.41,1.315,z],[3.42,2.63,.1],wall)
  box(g,[5.93,-.06,.92],[1.62,.12,1.68],tile)
  box(g,[5.98,2.7,.92],[1.72,.14,1.68],wall)
  for(const z of [.13,1.71]) box(g,[5.93,1.313,z],[1.62,2.626,.1],wall)
  box(g,[6.79,1.313,.92],[.1,2.626,1.68],wall)
  box(g,[5.17,1.313,2.1],[.1,2.626,.68],wall)
  box(g,[5.17,1.313,.04],[.1,2.626,.08],wall)
  said('shop-provisions-walls')
  freshStock(g,wood)
  said('shop-vegetable-crates')
  const front=new T.Group()
  front.position.x=-.53
  g.add(front)
  const pane = sections(front)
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
  pane('shop-provisions-walls')
  for(let j=0;j<7;j++) rod(front,[1.391,.837,1.194+j*.19],[1.391,2.316,1.194+j*.19],.011,frame)
  windowMesh(front)
  pane('shop-provisions-window')
  broomRack(g)
  said('shop-brooms')
  // Sheeting over the grille keeps rain off the stock.
  const { model: sheeting } = plasticSheet(1.14, 1.5, 19)
  sheeting.position.set(1.306, 2.34, 1.685)
  sheeting.rotation.y = -Math.PI / 2
  front.add(sheeting)
  pane('shop-rain-sheet')
  box(front,[1.51,1.574,1.765],[.009,1.445,1.158],
    new T.MeshPhongMaterial({color:'#c5ddd2',transparent:true,opacity:.13,depthWrite:false}))
  box(front,[1.585,2.224,.625],[.224,.21,1],frame)
  for(const z of [.15,1.094])
    box(front,[1.448,1.06,z],[.07,2.12,.046],frame)
  //<provisions-window
  windowStickers(front)
  //provisions-window>
  pane('shop-provisions-window')
  for(let i=0;i<5;i++){
    const y=2.11-i*.054
    box(front,[1.452,y,.622],[.033,.053,.91],frame)
    rod(front,[1.434,y-.022,.17],[1.434,y-.022,1.074],.008,'#8c8876',8)
  }
  box(front,[1.445,1.838,.622],[.057,.052,.916],'#554f46')
  for(const z of [.55,.69]) rod(front,[1.44,1.84,z],[1.37,1.84,z],.01,frame)
  rod(front,[1.37,1.84,.55],[1.37,1.84,.69],.01,frame)
  //<provisions-shutter
  // A padlock on the hasp, rust under the louvres and a hand-written closing hour.
  rod(front,[1.424,1.838,.95],[1.424,1.79,.95],.004,'#8a8478',8)
  box(front,[1.424,1.776,.95],[.018,.038,.042],'#8a7440')
  const streak=random(905)
  for(let i=0;i<26;i++){const h=.012+streak()*.05;box(front,[1.4255,1.812-h/2,.19+streak()*.86],[.002,h,.003+streak()*.009],i%3?'#7a4020':'#9a5a2a')}
  const hours=shelfTag('\u665a\u5341\u4e00\u9ede\u6536','OPEN 7 - 11',.24)
  hours.position.set(1.418,1.985,.62)
  hours.rotation.y=-Math.PI/2
  front.add(hours)
  //provisions-shutter>
  pane('shop-provisions-shutter')
  said('shop-provisions-walls')
  hungRail(g,3.22,2.45,.61,1.99,2.63)
  said('shop-hanging-rail')
  keeperCounter(g,wood)
  said('shop-counter')
  storyTin(g)
  said('shop-story-tin')
  const rng=random(63)
  const parent=g
  function cabinet(x:number,z:number,yaw:number,base:number,rows:number,seed:number) {
    const g=new T.Group()
    const wood=reclaimed(seed)
    const shift=random(seed*943+13)
    g.rotation.y=yaw
    if(yaw>0) g.scale.x=.79
    g.position.set(x,base,z)
    parent.add(g)
    const stocked = sections(g)
    const height=rows*.39+.09
    for(const end of [-.43,.43]) box(g,[0,height/2,end],[.42,height,.05],wood)
    box(g,[.196,height/2,0],[.026,height,.81],wood)
    box(g,[0,height-.02,0],[.36,.04,.81],wood)
    const lids=[paint('#b98b3e'),paint('#8e3a28')]
    stocked('shop-shelves')
    //<shelf-tags
    const priced=new Set<string>()
    //shelf-tags>
    for(let row=0;row<rows;row++) {
      const y=.102+.39*row
      box(g,[0,y,0],[.36,.039,.80],wood)
      //<shelves
      shelfPaper(g,y)
      //shelves>
      stocked('shop-shelves')
      if(seed===2 && row===3){
        sundries(g,y+.0195)
        continue
      }
      if(rows>2 && row===2 && seed!==1){
        dryGoods(g,y+.039/2,seed)
        stocked('shop-dried-shrimp')
        continue
      }
      // Plain candles sell well when the power fails.
      if(yaw>0 && seed===1 && row===3) {
        for(let i=0;i<9;i++) {
          const tin=coilBox()
          tin.position.set(-.13+(i%3)*.036,y+.02,.12+Math.floor(i/3)*.134)
          tin.rotation.y=-Math.PI/2+.07*(rng()-.5)
          g.add(tin)
        }
        //<coil-boxes
        openedCoils(g,y+.0195)
        //coil-boxes>
        stocked('shop-coil-boxes')
        for(let i=0;i<10;i++) {
          const pack=candlePack()
          pack.position.set(i<5 ? -.12 : -.03,y+.02,-.33+(i%5)*.082)
          pack.rotation.y=-Math.PI/2+.16*(rng()-.5)
          g.add(pack)
        }
        stocked('shop-candle-packs')
        continue
      }
      if(row===rows-1 && (seed%2 || yaw<0)){
        bottleRow(g,y+.02,seed)
        stocked('shop-sauce-bottles')
        continue
      }
      for(let i=0;i<4;i++) {
        const z=-.295+i*.195+.014*rng()
        const h=.134+.154*rng()
        const kind=seed===2 && row===1 && i===0 ? 2 : Math.floor(rng()*packages.length)
        const pack=packages[kind]
        const turn=-Math.PI/2+.32*(rng()-.5)
        const front=pack==='carton' ? -.088+.016*(shift()-.5) : -.091+.033*(shift()-.5)
        const face={Print:printed[kind]}
        if(rng()>.14) good(g,'carton',[.092,y+.02,z],-Math.PI/2+.15*(shift()-.5),{Print:printed[(kind+seed)%6]},
          [1.02,(.14+rng()*.146)/.2,.78])
        stocked(goodsIds[(kind+seed)%6])
        if(pack==='mung') mung(g,y+.02,z)
        else if(pack==='packet') good(g,'packet',[front,y+.02,z],turn,face,[1,.87+.27*rng(),1])
        else if(pack==='jar') good(g,'tin',[front,y+.02,z],scuff()*Math.PI*2,{Print:label(kind),Trim:lids[i%2]},[.88,h/.2,.88])
        else if(pack==='can') {
          // Cans face the aisle with the label seam at the back. The draws match the old label picks.
          const yaw=-Math.PI/2+.5*(scuff()-.5), variant=scuff()<.45 ? (scuff()<.5 ? 2 : 3) : 1
          good(g,'can',[front,y+.02,z],yaw,{Print:canLabel(kind,variant),Metal:canMetal(variant)},[1.3,h/.14,1.3])
        }
        else good(g,'carton',[front,y+.02,z],turn,face,[1,h/.2,.82])
        stocked(pack==='mung' ? 'shop-mung-beans' : goodsIds[kind])
        //<shelf-tags
        if(pack!=='mung') shelfPrice(g,goodsIds[kind],y,z,priced)
        //shelf-tags>
        //<mung-beans
        if(pack==='mung') shelfPrice(g,'shop-mung-beans',y,z,priced)
        //mung-beans>
      }
    }
  }
  cabinet(4.86,1.86,0,0,5,2)
  for(let i=0;i<3;i++) cabinet(2.16+i*.94,.171,Math.PI/2,0,6,i+1)
  //<biscuits
  g.add(biscuitTins())
  //biscuits>
  //<mung-beans
  const sack=beanSack()
  sack.position.set(3.17,0,.53)
  sack.rotation.y=-.2
  g.add(tag(sack,'shop-mung-beans'))
  //mung-beans>
  //<milk
  g.add(milkPyramid())
  //milk>
  //<peanuts
  const cones=new T.Group()
  cones.userData.excludeFromBake=true
  g.add(cones)
  nutCones(cones)
  //peanuts>
  //<potato-chips
  const hanging=new T.Group()
  hanging.userData.excludeFromBake=true
  g.add(hanging)
  chipString(hanging)
  //potato-chips>
  //<tea
  g.add(teaBricks())
  //tea>
  keeperWall(g)
  counterClutter(g)
  shopTreats(g)
  provisionsWear(g)
  provisionsKit(g)
}
