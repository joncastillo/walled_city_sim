import { treatment } from './treatment'
import * as T from 'three'
import { box, glow, light, rod, wire } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { reclaimed } from '../../../../materials/reclaimed'
import { aged } from '../../../../materials/oxidation'
import { gateHalfWidth } from '../shops/plan'
import { centerAt, northStalls } from './plan'

type Stall = typeof northStalls[number]

function tins(g: T.Group, tea: boolean) {
  for (let i=0; i<8; i++) {
    const x=(i-3.5)*.173
    const y=i%2 ? 1.475 : 1.435
    const color=['#785230','#576254','#994633','#868173'][i%4]
    if (tea) {
      rod(g,[x,1.23,-1.49],[x,y,-1.49],.078,color,14)
      rod(g,[x,y,-1.49],[x,y+.022,-1.49],.081,'#a59765',14)
      box(g,[x,1.34,-1.411],[.081,.128,.006],'#c1aa71')
      box(g,[x,1.35,-1.406],[.041,.068,.005],'#853828')
    }
    for (let k=0; k<(tea ? 1 : 2+i%3); k++) {
      const h=tea ? .19 : .053
      const y0=.877+(k+.5)*h
      const z=-.235-.04*Math.sin(i*3.1)
      const x0=x+.006*Math.cos(k*3+i)
      box(g,[x0,y0,z],[.139,h-.003,.117],tea ? color : ['#cda56e','#9da55e','#c38964'][i%3])
      box(g,[x0,y0,z],[.057,h+.001,.119],'#decaaa')
      box(g,[x0,y0,z+.061],[.032,h*.63,.004],color)
    }
  }
}

function repairs(g:T.Group, plumbing:boolean) {
  const steel=aged('#64645c'), brass=aged('#ab8346')
  const rack=reclaimed(2)
  box(g,[.485,.057,-1.17],[.43,.112,.31],rack)
  box(g,[.44,1.02,-1.225],[.41,.044,.048],steel)
  for(const x of [.235,.645]) box(g,[x,1.02,-1.47],[.038,.045,.409],steel)
  box(g,[-.265,1.5,-1.59],[.99,.151,.117],rack)
  for(let i=0;i<6;i++){
    const x=.35+.054*i
    const top=1.47+.27*Math.sin(i*7)
    rod(g,[x,.08,-1.17],[x-.08,top,-1.35],.021,i%3 ? steel : brass)
  }
  for (let i=0;i<5;i++){
    const x=-.56+i*.149
    const y=1.49+.011*i
    for(const dx of [-.028,.028])
      rod(g,[x+dx,y-.055,-1.56],[x+dx,y-.055,-1.303],.009,steel)
    rod(g,[x,y,-1.34],[x,y-.32,-1.34],.016,i%2?steel:'#885333')
    box(g,[x,y-.025,-1.34],[.094,.053,.047],steel)
    if (i%2===0) rod(g,[x+.042,y-.025,-1.34],[x+.066,y-.025,-1.34],.024,steel)
  }
  if(plumbing) {
    for(let i=0;i<4;i++){
      const x=-.55+i*.175
      const z=-.23+.049*Math.cos(i*8)
      const finish=i%2 ? brass : steel
      rod(g,[x,.879,z],[x,.984,z],.041,finish)
      rod(g,[x,.961,z],[x,.961,z+.116],.036,finish)
      rod(g,[x,.961,z+.09],[x,.961,z+.127],.043,finish)
      rod(g,[x,.961,z+.127],[x,.961,z+.129],.028,'#211f18')
    }
    for(let i=0;i<3;i++){
      const coil=new T.Mesh(new T.TorusGeometry(.19,.017,7,28),brass)
      coil.position.set(.41,1.082,-.29+i*.039)
      g.add(coil)
    }
  } else {
    rod(g,[.28,.878,-.24],[.28,1.05,-.24],.13,steel)
    box(g,[.24,1.07,-.24],[.38,.105,.158],steel)
    for(const x of [.064,.204]) box(g,[x,1.14,-.24],[.085,.126,.19],steel)
    rod(g,[-.12,1.07,-.24],[.26,1.07,-.24],.026,brass)
    rod(g,[-.1,.94,-.24],[-.1,1.19,-.24],.012,steel)
    for(let i=0;i<4;i++)
      rod(g,[-.71,.9,-.12-i*.06],[-.26,.9,-.12-i*.06],.02,steel)
  }
}

export function stall(parent:T.Group,scene:T.Scene, spec:Stall,span:number,z:number,wall:T.Material) {
  const g=new T.Group()
  g.position.set(spec.side*gateHalfWidth,0,z)
  g.rotation.y=-spec.side*Math.PI/2
  parent.add(g)
  const width=span-.34
  const wood=reclaimed(spec.bay%4)
  const depth=spec.trade==='treatment'?2.52:1.64
  box(g,[0,1.3,-depth-.08],[span,2.6,.16],wall)
  for(const side of [-1,1]){
    box(g,[side*(width+.17)/2,1.3,-depth/2],[.17,2.6,depth],wall)
    box(g,[side*(width-.047)/2,1.07,-.034],[.047,2.14,.056],wood)
  }
  box(g,[0,2.37,-depth/2],[width,.46,depth],wall)
  box(g,[0,-.035,-depth/2],[width,.07,depth],wall)
  const retail=spec.trade==='tea'||spec.trade==='soap'
  if (spec.trade==='treatment') treatment(g,width,wood)
  else {
    box(g,[0,.413,-.226],[width,.826,.372],retail?wood:aged('#595749'))
    box(g,[0,.85,-.228],[width,.05,.446],wood)
    if(retail) {
      box(g,[0,1.2,-1.5],[width,.06,.28],wood)
      if(spec.trade==='soap') {
        for(let i=0;i<5;i++)
          box(g,[(i-2)*.273,1.37,-1.49],[.26,.28,.23],i%2?'#866042':'#a48362')
      }
      tins(g,spec.trade==='tea')
    } else repairs(g,spec.trade==='plumber')
    const label=enamel(spec.title,.72,.205,'#c6ae80','#592b1e',.055)
    label.position.set(-.13,.633,-.035)
    g.add(label)
  }
  wire(g,[[.7,2.14,-.65],[.13,2.12,-.65],[.08,1.969,-.65]],.009)
  rod(g,[.08,1.975,-.65],[.08,1.919,-.65],.032,'#392924')
  const bulb=new T.Mesh(new T.SphereGeometry(.046,10,8),glow('#ffe2a6',2.3))
  bulb.position.set(.08,1.89,-.65)
  g.add(bulb)
  const worldZ=parent.position.z+z+.08*spec.side
  light(scene,[centerAt(worldZ)+spec.side*(gateHalfWidth+.65),1.823,worldZ],
    retail?'#ffd494':'#ffebce',2.49,2.83)
}
