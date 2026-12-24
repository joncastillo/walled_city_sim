//<meat-freezer
import { freezerFrost } from './freezer-frost'
//meat-freezer>
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { box, glow, paint, rod } from '../../../engine/objects'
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
  const body=new T.Mesh(new RoundedBoxGeometry(.764,.679,.586,2,.032),paint('#b9b69b'))
  body.position.y=.379
  g.add(body)
  for(const x of [-.304,.304]) for(const z of [-.23,.23])
    box(g,[x,.023,z],[.074,.046,.074],trim)
  badge(g,'\u51cd\u8089','FROZEN MEAT',.465,.299,.396)
  for(let i=0;i<8;i++) box(g,[.26,.153+i*.019,.295],[.143,.008,.007],trim)
  for(const s of [-1,1]){
    box(g,[s*.362,.802,0],[.042,.17,.588],'#557877')
    box(g,[0,.802,s*.271],[.68,.17,.046],'#557877')
    box(g,[s*.166,.886+s*.009,0],[.35,.012,.5],glass)
    box(g,[s*.267,.904+s*.009,0],[.021,.024,.21],trim)
  }
  for(let i=0;i<9;i++){
    const x=-.207+i%3*.209,z=-.154+Math.floor(i/3)*.154
    box(g,[x,.747,z],[.195,.054,.142],'#dbd0b3')
    const pack=new T.Mesh(new RoundedBoxGeometry(.18,.071,.13,2,.022),paint(i%2?'#97534b':'#a76c60'))
    pack.position.set(x,.792,z)
    pack.rotation.y=.073*Math.sin(i)
    g.add(pack)
    box(g,[x+.044,.829,z],[.045,.004,.103],'#d5cbb4')
  }
  //<meat-freezer
  freezerFrost(g)
  //meat-freezer>
  return g
}
