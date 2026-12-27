import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { plasticChair } from '../../../../components/household/plastic-chair'

export function stationery(text:string, ruled=false) {
  const map = canvasMap(768,384,c=>{
    c.fillStyle=ruled?'#e5d9b7':'#ded1a8'
    c.fillRect(0,0,768,384)
    const rng=random(1987)
    c.fillStyle='#663c2210'
    for(let i=0;i<2300;i++) c.fillRect(rng()*768,rng()*384,1+rng()*6,3)
    c.textAlign='center'
    c.fillStyle='#782b22'
    c.font='bold '+(ruled?40:Math.min(148,680/text.length))+'px serif'
    c.fillText(text,384,ruled?48:227)
    c.strokeStyle='#863e32'
    c.lineWidth=ruled?2:6
    c.strokeRect(15,15,738,354)
    if(!ruled) return
    for(let i=0;i<12;i++) c.strokeRect(23,60+i*25,722,25)
    c.font='18px monospace'
    for(let i=0;i<6;i++){
      c.strokeRect(23+i*120,60,120,300)
      c.fillStyle=i===5?'#914638':'#424459'
      for(let j=0;j<10;j++) if(rng()<.88) c.fillText(String(Math.floor(950*rng())),83+i*120,80+j*25)
    }
  })
  return new T.MeshLambertMaterial({map})
}

function phone(g:T.Group,x:number,y:number,z:number){
  const black = new T.MeshStandardMaterial({color:'#282321',roughness:.32})
  const base=new T.Mesh(new RoundedBoxGeometry(.22,.084,.19,3,.024),black)
  base.position.set(x,y+.042,z)
  g.add(base)
  rod(g,[x,y+.084,z+.022],[x,y+.09,z+.022],.057,'#b0a17f',32)
  for(let i=0;i<10;i++){
    const a=i*.54, u=x+.043*Math.cos(a), v=z+.022+.043*Math.sin(a)
    rod(g,[u,y+.09,v],[u,y+.092,v],.008,black)
  }
  for(const u of [x-.093,x+.093])
    rod(g,[u,y+.084,z-.061],[u,y+.135,z-.061],.037,black,20)
  wire(g,[[x-.094,y+.12,z-.061],[x,y+.136,z-.061],[x+.094,y+.12,z-.061]],.018,black)
  const cord:T.Vector3[]=[]
  for(let i=0;i<=120;i++){
    const a=i*Math.PI/4
    cord.push(new T.Vector3(x-.095-.075*Math.sin(i/120*Math.PI),y+.108-i*.0007+.006*Math.cos(a),z-.06+i*.0008+.006*Math.sin(a)))
  }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cord),160,.002,5,false),black))
}

function abacus(g:T.Group){
  const frame='#402319'
  for(const z of [.09,.15,.26]) box(g,[-.43,.813,z],[.37,.024,.011],frame)
  for(const x of [-.61,-.25]) box(g,[x,.813,.175],[.012,.024,.16],frame)
  for(let i=0;i<13;i++){
    const x=-.583+i*.0255
    rod(g,[x,.813,.09],[x,.813,.26],.002,'#bb9267',6)
    for(let j=0;j<7;j++){
      const z=j<2?.103+j*.016:.165+(j-2)*.015+(j-2<i%5?0:.022)
      rod(g,[x,.813,z-.006],[x,.813,z+.006],.011,i%3?frame:'#8d3922')
    }
  }
}

export function desk(parent:T.Group,x:number,z:number,payment:boolean,heading:string){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,0,z)
  const wood=aged('#71442e')
  box(g,[0,.77,0],[1.50,.06,.73],wood)
  box(g,[0,.8,0],[1.47,.002,.71],payment?'#4e6254':'#966644')
  box(g,[0,.455,.31],[1.42,.565,.042],wood)
  for(const u of [-.68,.68]){
    box(g,[u,.37,0],[.055,.74,.64],wood)
    for(const v of [-.28,.28]) box(g,[u,.024,v],[.063,.048,.068],'#403629')
  }
  for(const side of [-1,1]) {
    const chair=plasticChair(side>0?'#994938':'#4c625c')
    chair.position.set(side>0?-.1:.12,0,side*(side>0?.84:.68))
    chair.rotation.y=side>0?Math.PI-.25:.06
    if(!payment||side<0)g.add(chair)
  }
  phone(g,.48,.801,.095)
  const page=stationery(heading,true)
  for(let i=0;i<2;i++){
    const x=i===0?-.47:-.045, z=i===0?-.152:.03
    const top=.801+(i===0?.086:.024)
    const layer=box(g,[x,(.801+top)/2,z],[.367,top-.801,.239],'#c4b08b')
    layer.rotation.y=i===0?.08:-.18
    const slip=new T.Mesh(new T.PlaneGeometry(.367,.239),page)
    slip.rotation.order='YXZ'
    slip.rotation.set(-Math.PI/2,layer.rotation.y,0)
    slip.position.set(x,top+.001,z)
    g.add(slip)
  }
  rod(g,[.02,.833,-.01],[.056,.833,.13],.006,'#222536')
  if(payment) abacus(g)
  else {
    box(g,[-.46,.813,.145],[.32,.024,.19],'#733a2b')
    box(g,[-.46,.827,.145],[.304,.004,.17],'#ba9e62')
  }
  // Rubber stamp and ink pad.
  box(g,[.316,.813,-.217],[.12,.024,.087],'#77251e')
  box(g,[.18,.814,-.219],[.073,.026,.062],wood)
  rod(g,[.18,.827,-.219],[.18,.888,-.219],.014,wood)
  rod(g,[.18,.888,-.219],[.18,.913,-.219],.026,wood,18)
}
