import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, rod, wire, random } from '../../../../../../engine/objects'
import { wallFan } from '../../../../../components/household/wall-fan'
import { telephone } from '../../../../../components/props/telephone'
import { reclaimed } from '../../../../../materials/reclaimed'
import { canvasMap } from '../../../../../materials/canvas-map'
import { transfer } from './households'
import { wearSheet } from '../../../north-block/paper-wear'
import { bowl, television } from './dining'
import { washBucket } from '../../../interiors/washroom'

export function posters(g:T.Group,x=-10.34,z=-.669) {
  for(let i=0;i<2;i++){
    const map=canvasMap(256,352,c=>{
      c.fillStyle='#d4b98a'
      c.fillRect(0,0,256,352)
      c.fillStyle=i?'#a94327':'#33605f'
      c.fillRect(9,9,238,334)
      c.fillStyle='#f8c773'
      c.beginPath()
      c.arc(151,162,79,0,Math.PI*2)
      c.fill()
      c.fillStyle='#282731'
      for(let k=0;k<15;k++){
        const height=26+87*Math.sin(k*3.7+i)**2
        c.fillRect(10+16*k,260-height,16,height)
      }
      c.font='bold 39px serif'
      c.fillStyle='#efddb1'
      c.fillText(i?'\u590f\u65e5\u97f3\u6a02':'\u9999\u6e2f\u591c\u8272',31,59)
      c.font='bold 24px serif'
      c.fillText(i?'SUMMER 89':'HONG KONG',43,307)
      const r=random(20+i)
      for(let j=0;j<2800;j++) c.fillRect(r()*256,r()*352,1,1)
      // Years on a damp wall: yellowed, stained, creased and torn at the edges.
      wearSheet(c,61+i*7)
    })
    // The sheet ripples and one foot corner has worked loose.
    const flat=new T.PlaneGeometry(.43,.59,8,12), p=flat.attributes.position
    for(let k=0;k<p.count;k++){
      const u=p.getX(k)/.215, v=p.getY(k)/.295, loose=Math.max(0,(u*(i?-1:1)-v-.9)/1.1)
      p.setZ(k,.04*loose*loose+.0018*(1+Math.sin(u*7+v*4+i)*Math.sin(v*9-u*2)))
    }
    flat.computeVertexNormals()
    const sheet=new T.Mesh(flat,new T.MeshLambertMaterial({map,transparent:true}))
    sheet.position.set(x+i*.46,1.51-i*.11,z)
    sheet.rotation.z=.057-i*.089
    const id = i ? 'home-poster-summer' : 'home-poster-night'
    g.add(tag(sheet, id))
    tag(box(g,[-10.34+i*.46,1.80-i*.11,-.665],[.08,.029,.004],'#cabc91'), id)
  }
}

function waste(g:T.Group) {
  const r=random(1989)
  const bin=new T.Mesh(new T.CylinderGeometry(.163,.112,.35,16),new T.MeshLambertMaterial({color:'#52624c'}))
  bin.position.set(-9.66,.175,1.82)
  g.add(tag(bin, 'home-waste-bin'))
  const paper=['#cebd94','#a25439','#d4d4c3','#b8976e'].map(color=>new T.MeshLambertMaterial({color}))
  for(let i=0;i<27;i++){
    const scrap=new T.Mesh(new T.DodecahedronGeometry(.033+r()*.041),
      paper[i%4])
    const a=i*2.4, d=.14*r()
    scrap.position.set(-9.66+d*Math.cos(a),.35+.107*r()-.39*d,1.82+d*Math.sin(a))
    scrap.scale.y=.45+r()*.45
    scrap.rotation.set(i,a,r())
    g.add(tag(scrap, 'home-waste-paper'))
  }
}

// The sideboard with the black telephone on it.
export function phoneStand(g: T.Group) {
  const wood=reclaimed(2), dark=reclaimed(3)
  about(g, 'home-sideboard', () => { box(g,[-9.61,.35,.6],[.562,.7,1.77],wood)
  box(g,[-9.61,.723,.6],[.59,.046,1.82],dark)
  for(let i=0;i<4;i++){
    const z=-.042+.424*i
    box(g,[-9.905,.36,z],[.024,.61,.402],dark)
    rod(g,[-9.923,.55,z],[-9.955,.55,z],.016,'#c6a767')
  } })
  tag(telephone(g,-9.61,.746,.153,true), 'home-telephone').rotation.y=-1.41
  // A crocheted mat under the telephone, the directory beside it and the numbers that matter pinned above.
  about(g, 'home-telephone', () => {
    const lace=canvasMap(128,128,c=>{
      c.strokeStyle='#e8dfc8'; c.lineWidth=3
      for(let k=8;k<=56;k+=12){ c.beginPath(); c.arc(64,64,k,0,Math.PI*2); c.stroke() }
      for(let k=0;k<24;k++){ const a=k/24*Math.PI*2
        c.beginPath(); c.moveTo(64,64); c.lineTo(64+Math.cos(a)*58,64+Math.sin(a)*58); c.stroke()
        c.beginPath(); c.arc(64+Math.cos(a)*56,64+Math.sin(a)*56,6,0,Math.PI*2); c.stroke() }
    })
    const mat=new T.Mesh(new T.PlaneGeometry(.36,.36),new T.MeshLambertMaterial({map:lace,alphaTest:.3}))
    mat.rotation.x=-Math.PI/2; mat.position.set(-9.61,.7485,.153); g.add(mat)
    box(g,[-9.6,.764,.49],[.2,.034,.27],'#b8932f').rotation.y=.14
    box(g,[-9.6,.764,.49],[.188,.028,.274],'#d9d2ba').rotation.y=.14
    box(g,[-9.6,.7825,.49],[.2,.003,.27],'#b8932f').rotation.y=.14
    rod(g,[-9.66,.786,.42],[-9.54,.786,.55],.004,'#a83a2c',6)
  })
  about(g, 'home-telephone', () => { wire(g,[[-9.53,.808,.12],[-9.34,.76,.2],[-9.34,.3,.3]],.005,'#393730') })
}

export function joinedHome(parent:T.Group,y:number) {
  const g=new T.Group()
  tag(g, 'home-jar-shelves')
  parent.add(g)
  g.position.set(-transfer,y,0)
  const wood=reclaimed(2), dark=reclaimed(3)
  const fan=wallFan()
  fan.position.set(-9.54,1.97,-.68)
  g.add(tag(fan, 'home-wall-fan'))
  posters(g)
  waste(g)
  phoneStand(g)
  const set=new T.Group()
  set.position.set(-1.38,0,5.32)
  g.add(tag(set, 'home-neighbour-tv'))
  television(set,.746)
  about(g, 'home-jar-shelves', () => { for(const h of [.075,.85,1.48,1.94]){
    box(g,[-9.61,h,3.16],[.56,.042,1.92],wood)
    if(h<.8 || h>1.45) for(let j=0;j<9;j++){
      const z=2.35+j*.198, top=h+.14+.05*((j+Math.floor(h*7))%3)
      rod(g,[-9.53,h+.021,z],[-9.53,top,z],.073,['#506751','#ab7c4d','#713f30'][j%3],12)
      rod(g,[-9.53,top,z],[-9.53,top+.021,z],.07,'#d4b675',12)
    }
  } })
  for(const z of [2.176,4.144])
    box(g,[-9.61,.99,z],[.55,1.98,.042],dark)
  about(g, 'home-neighbour-wok', () => { box(g,[-9.6,.916,2.63],[.423,.089,.59],'#767872')
  rod(g,[-9.6,.962,2.63],[-9.6,1.08,2.63],.16,'#24271f',20)
  rod(g,[-9.65,1.053,2.74],[-9.83,1.097,2.94],.021,'#463428') })
  about(g, 'home-rice-bowls', () => { for(let i=0;i<3;i++) bowl(g,-9.719,.871+i*.028,3.16) })
  about(g, 'home-wash-bucket', () => { washBucket(g,-9.593,.872,3.794) })
  const tableX=-10.76+transfer
  about(g, 'home-neighbour-table', () => { box(g,[tableX,.703,2.37],[.69,.056,.84],wood)
  for(const dx of [-.293,.293]) for(const dz of [-.33,.33])
    box(g,[tableX+dx,.338,2.37+dz],[.061,.676,.061],dark) })
  about(g, 'home-rice-bowls', () => { for(let i=0;i<3;i++) bowl(g,tableX-.21+.21*i,.732,2.34+.19*Math.cos(i*3)) })
  for(let j=0;j<4;j++)
    tag(box(g,[tableX,.74+j*.012,2.65],[.23,.011,.162],j%2?'#c79e7b':'#dfd1aa'), 'home-paper-stack').rotation.y=.114*j
}
