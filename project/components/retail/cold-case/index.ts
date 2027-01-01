//<meat-freezer
import { freezerFrost } from './freezer-frost'
//meat-freezer>
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { box, glow, rod } from '../../../../engine/objects'
import { freezerLid, motorCover } from './freezer-hardware'
import { freezerEnamel } from './freezer-enamel'
import { frozenCuts } from './frozen-cuts'
import { glossy } from '../../../materials/shop-reflection'
import { good } from '../goods'
import { paperLabel } from '../goods/labels'
import { enamel } from '../../signs/enamel'

import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const trim='#514f44'
const drinks=[
  {name:'\u6c7d\u6c34',caption:'SODA',ink:'#9a3725',paper:'#efe0b8',accent:'#d49531'},
  {name:'\u6a59\u6c41',caption:'ORANGE',ink:'#b4631c',paper:'#f2dfa6',accent:'#4c6b38'},
  {name:'\u8c46\u5976',caption:'SOY MILK',ink:'#2d5547',paper:'#ded6ae',accent:'#a53c26'},
]
const glass=new T.MeshPhongMaterial({color:'#b1d0cd',transparent:true,opacity:.17,depthWrite:false,shininess:65})

function badge(g:T.Group,name:string,sub:string,y:number,z:number,width:number){
  const sign=enamel(name,width,.144,'#8d3526','#efdda7',0,sub)
  sign.position.set(0,y,z)
  g.add(sign)
  return sign
}

export function drinksCase(powered=true){
  const g=new T.Group()
  const shell=pbrFinish(maps,'prop-fridge-enamel',{color:'#c6c3a8',envMapIntensity:.5,metalness:.1})
  shell.userData.grain=.8
  box(g,[0,.946,-.272],[.648,1.87,.074],shell)
  for(const s of [-1,1]){
    box(g,[s*.304,.946,.019],[.04,1.87,.508],shell)
    box(g,[s*.275,.981,.289],[.042,1.462,.036],trim)
  }
  box(g,[0,.132,.019],[.568,.241,.508],shell)
  for(let j=0;j<6;j++)box(g,[0,.062+j*.026,.275],[.466,.011,.009],trim)
  box(g,[0,1.794,.019],[.568,.174,.508],'#8d3526')
  badge(g,'\u51cd\u98f2','COLD DRINKS',1.794,.278,.54)
  const amber=glossy({color:'#52291c'},.2), green=glossy({color:'#265139'},.2)
  const labels=drinks.map(paperLabel)
  for(let i=0;i<5;i++){
    const y=.275+i*.284
    box(g,[0,y,.018],[.56,.017,.488],'#a49f89')
    for(let j=0;j<12;j++){
      if((j*11+i*7)%19===0)continue
      const x=-.215+.086*(j%6),z=j<6?.17:.046
      const tint=i%2?green:amber
      good(g,'soda',[x,y+.009,z],.4*Math.sin(i*5+j*3),
        {Glass:tint,Print:labels[(i+Math.floor(j/4))%3]},[1.2,1.12,1.2])
    }
  }
  rod(g,[-.25,1.679,.21],[.25,1.679,.21],.014,powered ? glow('#e1e7cd',1.5) : '#9a9c90')
  box(g,[0,.981,.29],[.512,1.45,.009],glass)
  for(const y of [.76,1.18])rod(g,[-.275,y,.302],[-.275,y,.36],.015,trim)
  rod(g,[-.275,.75,.36],[-.275,1.19,.36],.014,trim)
  return g
}

export function meatFreezer(){
  const g=new T.Group()
  const shell = new T.MeshStandardMaterial({ color: '#afa98f', roughness: .49, metalness: .16 })
  const body = new T.Mesh(new RoundedBoxGeometry(.764, .67, .586, 2, .016), freezerEnamel())
  body.position.y = .375
  g.add(body)
  for (const x of [-.304, .304]) for (const z of [-.23, .23]) {
    rod(g, [x, .0007, z], [x, .016, z], .035, trim, 28)
    rod(g, [x, .0164, z], [x, .0396, z], .025, trim, 24)
  }
  // Recessed toe strip and capped drain above the damp patch.
  const toe = new T.Mesh(new RoundedBoxGeometry(.732, .016, .014, 2, .004), new T.MeshStandardMaterial({
    color: '#575348', roughness: .62, metalness: .28,
  }))
  toe.position.set(0, .0315, .27)
  g.add(toe)
  // Closed ends even on the phone tier, where rod omits its caps.
  function plug(radius: number, start: number, end: number, color: string, sides = 24) {
    const shape = new T.CylinderGeometry(radius, radius, end - start, sides)
    const cap = new T.Mesh(shape, new T.MeshStandardMaterial({ color, roughness: .56 }))
    cap.rotation.x = Math.PI / 2
    cap.position.set(-.135, .097, (start + end) / 2)
    g.add(cap)
  }
  plug(.022, .2933, .296, trim)
  plug(.017, .2963, .303, '#a79b78')
  plug(.013, .3033, .311, '#766548', 8)
  box(g, [-.135, .097, .3113], [.016, .0024, .0004], '#392f20')
  // Keep the existing price board clear of the enamel plate.
  box(g, [.088, .465, .296], [.399, .147, .005], trim)
  badge(g,'\u51cd\u8089','FROZEN MEAT',.465,.299,.396).position.x = .088
  motorCover(g, shell)
  freezerLid(g)
  frozenCuts(g)
  //<meat-freezer
  freezerFrost(g)
  //meat-freezer>
  return g
}
