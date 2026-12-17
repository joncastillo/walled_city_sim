import * as T from 'three'
import { box,rod,random } from '../../../../engine/objects'
import { painted } from '../../../../materials/painted'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { layout } from './layout'

export function gate(g:T.Group, closed:boolean) {
  const rail = aged('#655f51'), paint = painted('teal')
  const lintel = layout.ceiling - 2.3
  box(g,[-.074,2.3+lintel/2,-.12],[.146,lintel,layout.entryEnd+layout.width/2],aged('#887f70'))
  const center = (layout.entryEnd-layout.width/2)/2
  const span = layout.entryEnd+layout.width/2
  box(g,[.148,2.467,center],[.299,.33,span+.14],paint)
  box(g,[.157,2.64,center],[.334,.017,span+.168],rail)
  for (const side of [-1,1]) {
    const z = center+side*(span/2+.023)
    box(g,[.106,1.154,z],[.19,2.3,.049],paint)
    box(g,[.182,1.157,z-side*.032],[.025,2.3,.016],rail)
  }
  const count = closed ? 35 : 3
  for (let j=0;j<count;j++) {
    const y = 2.27-j*.065
    box(g,[.167,y,center],[.023,.0648,span],rail)
    rod(g,[.181,y-.031,center-span/2],[.181,y-.031,center+span/2],.007,paint,6)
  }
  box(g,[.173,2.275-count*.065,center],[.057,.056,span+.011],paint)
  const width = span+.14
  box(g,[.041,2.76,center],[.076,.224,width],'#333a34')
  for (const y of [2.667,2.85])
    box(g,[.106,y,center],[.06,.031,width+.018],paint)
  for (let i=0;i<19;i++) {
    const a=center+width*(i/19-.5), b=a+width/19
    for(const s of [-1,1])
      rod(g,[.106,2.76-s*.09,a],[.106,2.76+s*.09,b],.009,rail,6)
  }
  const start = -layout.width/2+.035
  const end = closed ? layout.entryEnd : start+.318
  box(g,[.059,2.236,0],[.054,.059,layout.width-.027],rail)
  box(g,[.035,.009,.98],[.065,.018,1.084],rail)
  for(let i=0;i<=12;i++) {
    const z = start+(end-start)*i/12
    box(g,[.064,1.118,z],[.035,2.17,.019],paint)
    if (!i) continue
    for(const direction of [-1,1]) {
      const x=.064+direction*.026
      for(let j=0;j<5;j++){
        const y=.252+j*.428
        rod(g,[x,y-direction*.22,z-(end-start)/12],[x,y+direction*.22,z],.009,rail,6)
      }
    }
  }
  box(g,[.066,1.117,end+.027],[.066,2.175,.042],paint)
  rod(g,[.112,1.01,end+.028],[.112,1.215,end+.028],.014,rail)
}

// Static fittings are batched. Only the clear sheet rolls up with the weather.
export function rainSheet(scene:T.Scene,x:number,z:number) {
  const map=canvasMap(384,256,c=>{
    c.fillStyle='#dde4db24'
    c.fillRect(0,0,384,256)
    const r=random(33)
    for(let i=0;i<1100;i++) {
      c.fillStyle=i%4?'#ddefec57':'#4854523c'
      c.fillRect(r()*384,r()*256,.4+r(),.6+r()**9*16)
    }
  })
  const geo = new T.PlaneGeometry(1.69,1.22,54,13)
  const p = geo.attributes.position
  for(let i=0;i<p.count;i++) {
    const u=p.getX(i), v=p.getY(i)-.61
    p.setXYZ(i,u,v+.012*Math.cos(u*15),.019*Math.sin(29*u+v)+.012*Math.sin(57*u-v))
  }
  geo.computeVertexNormals()
  const sheet=new T.Mesh(geo,new T.MeshPhongMaterial({
    map,transparent:true,side:T.DoubleSide,depthWrite:false,shininess:53,specular:0x58584e,
  }))
  sheet.rotation.y=Math.PI/2
  sheet.position.set(x+.012,2.19,z-.52)
  scene.add(sheet)
  return (rain:number) => { sheet.scale.y = rain>.01 ? 1 : .06 }
}
