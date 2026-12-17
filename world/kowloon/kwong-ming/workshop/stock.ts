import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, random } from '../../../../engine/objects'
import { scan } from '../../../../materials/scans'

export function stockLabels() {
  return [
    ['\u9999\u8336','CHINESE TEA','#943526'],
    ['\u9905\u4e7e','BISCUITS','#b88639'],
    ['\u7da0\u8c46','MUNG BEANS','#386457'],
    ['\u85af\u7247','POTATO CHIPS','#c15d23'],
    ['\u82b1\u751f','PEANUTS','#704323'],
    ['\u725b\u5976','MILK','#345776'],
  ].map(([name,caption,color])=>{
    const map=canvasMap(192,192,c=>{
      c.fillStyle=color
      c.fillRect(0,0,192,192)
      c.strokeStyle='#e3bb71'
      c.lineWidth=4
      c.strokeRect(6,7,180,178)
      c.fillStyle='#f7e2b0'
      c.beginPath()
      c.ellipse(96,75,82,54,0,0,2*Math.PI)
      c.fill()
      c.textAlign='center'
      c.fillStyle=color
      c.font='900 59px "Microsoft JhengHei",sans-serif'
      c.fillText(name,96,96)
      c.fillStyle='#fff0c8'
      c.font='bold 23px Georgia'
      c.fillText(caption,96,161,162)
      const r=random(name.charCodeAt(0))
      for(let i=0;i<750;i++) c.fillRect(r()*192,r()*192,1,1)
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
