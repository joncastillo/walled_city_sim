import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { box, batch, light, random, rod } from '../../../../../engine/objects'
import { wallFan } from '../../../../components/household/wall-fan'
import { wallClock } from '../../../../components/household/wall-clock'
import { hungTube } from '../../../../components/household/hung-tube'
import { aged } from '../../../../materials/oxidation'
import { worn } from '../../../../materials/surfaces'
import { desk, stationery } from './desk'
import { offices } from './places'

function records(room:T.Group, x:number, face:number, seed:number) {
  const wood=aged('#784830'), r=random(seed)
  const colours=['#59635a','#ad754b','#744233','#afa389','#6d7675']
  for(const dx of [-.55,.55]) box(room,[x+dx,1,face+.18],[.042,2,.36],wood)
  for(let row=0;row<5;row++){
    const y=.08+row*.46
    box(room,[x,y,face+.176],[1.07,.038,.35],wood)
    if(row===4)break
    for(let j=0;j<14;j++){
      if (r()<.13)continue
      const u=x-.48+j*.073, h=.298+r()*.081,z=face-r()*.026
      box(room,[u,y+.019+h/2,z+.145],[.067,h,.29],colours[Math.floor(r()*5)])
      box(room,[u,y+.245,z-.003],[.043,.087,.005],'#ddcfa5')
      rod(room,[u,y+.09,z],[u,y+.09,z-.006],.012,'#29281f',10)
    }
  }
}

export function preview(scene:T.Scene,camera:T.PerspectiveCamera,canvas:HTMLCanvasElement){
  const key=new URLSearchParams(location.search).get('start')
  const office=offices.find(item=>item.key===key)??offices[0]
  const pair=office.key==='association', payment=office.key==='rent'
  const room=new T.Group(), w=pair?2.54:1.93, back=-1.96
  const plaster=worn('plaster',payment?40:176), trim=aged('#5d4739')
  box(room,[0,-.05,0],[2*w,.1,5],worn('tile',41))
  box(room,[0,1.4,back-.05],[2*w,2.8,.1],plaster)
  box(room,[0,2.85,0],[2*w,.1,5],plaster)
  for(const side of [-1,1]){
    box(room,[side*(w+.05),1.4,0],[.1,2.8,5],plaster)
    box(room,[side*(w-.018),.43,0],[.035,.86,5],aged('#727968'))
    box(room,[side*(w-.03),.87,0],[.047,.04,5],trim)
  }
  const tube=hungTube(1.34,1.4,.29)
  tube.position.set(0,2.51,-.05)
  tube.rotation.y=Math.PI/2
  room.add(tube)
  const clock=wallClock(), fan=wallFan()
  clock.position.set(-w+.35,2.28,back+.014)
  fan.position.set(w-.44,2.17,back)
  room.add(clock,fan)
  const signZ=payment?.465:back+.056
  box(room,[0,2.18,signZ],[1.52,.47,.081],trim)
  const sign=new T.Mesh(new T.PlaneGeometry(1.46,.41),stationery(office.label))
  sign.position.set(0,2.18,signZ+.042)
  room.add(sign)
  const names=payment?'\u79df\u91d1\u6c34\u8cbb':pair?'\u8857\u574a\u6703':'\u6a13\u5b87\u8cb7\u8ce3'
  records(room,-w+.64,back+.36,1)
  if(!pair)records(room,w-.64,back+.36,2)
  if(pair){
    // A doorway into the adjoining function room described on p. 176.
    box(room,[w-.66,1.08,back+.025],[1.12,2.16,.05],trim)
    for(const u of [w-.92,w-.4]){
      box(room,[u,1.09,back+.059],[.512,2.105,.04],'#846144')
      box(room,[u,1.50,back+.082],[.41,.82,.018],'#b3b694')
      box(room,[u,.54,back+.082],[.41,.87,.018],'#654431')
    }
  }
  for(const x of pair?[-.94,.94]:[0]) desk(room,x,payment?.08:-.1,payment,names)
  const notice=stationery(names,true)
  for(let i=0;i<4;i++){
    const form=new T.Mesh(new T.PlaneGeometry(.31,.42),notice)
    form.position.set((i%2-.5)*.35,1.59-Math.floor(i/2)*.46,back+.012)
    form.rotation.z=.032*(i-2)
    room.add(form)
  }
  if(payment){
    for(const side of [-1,1]){
      box(room,[side*1.13,.45,.46],[1.45,.9,.096],trim)
      box(room,[side*.75,1.41,.46],[.047,2.78,.08],trim)
      for(let j=0;j<8;j++){
        const x=side*(.86+j*.13)
        rod(room,[x,.9,.46],[x,2.45,.46],.012,'#393b32')
      }
    }
    box(room,[0,2.45,.46],[2*w,.07,.097],trim)
    box(room,[0,.827,.53],[.814,.05,.163],trim)
    for(let i=-5;i<=5;i++) rod(room,[i*.125,1.49,.46],[i*.125,1.95,.46],.011,'#393b32')
    box(room,[0,1.48,.46],[1.48,.038,.066],trim)
  }
  batch(room)
  scene.background=new T.Color('#181e1c')
  scene.add(room,new T.HemisphereLight(0xd6dbef,0x796651,.62))
  light(scene,[-.45,2.36,-.01],'#ffe9c7',6,5.5)
  light(scene,[1.38,1.75,1.53],'#bed6e6',3,4.5)
  canvas.setAttribute('data-orbit','')
  const orbit=new OrbitControls(camera,canvas)
  camera.position.set(payment?.14:.41,1.52,2.21)
  orbit.target.set(0,1.21,-.27)
  orbit.enablePan=false
  orbit.minDistance=1.45
  orbit.maxDistance=2.68
  orbit.minAzimuthAngle=-.58
  orbit.maxAzimuthAngle=.58
  orbit.minPolarAngle=1.06
  orbit.maxPolarAngle=1.55
  orbit.update()
  const info=document.createElement('a')
  info.textContent=office.name+' / Inferred study / City of Darkness p. '+office.pages+' / Locations'
  info.href='?locations'
  info.style.cssText='position:fixed;bottom:18px;left:4%;max-width:80%;color:#fff8e2;background:#15231dea;padding:10px 14px;font:14px system-ui;border-radius:4px;z-index:5'
  document.body.append(info)
  return ()=>orbit.update()
}
