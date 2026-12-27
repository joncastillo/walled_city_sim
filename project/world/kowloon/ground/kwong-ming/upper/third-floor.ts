import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { reclaimed } from '../../../../../materials/reclaimed'
import { washBucket } from '../../../interiors/washroom'
import { bowl } from './dining'

export function bunkScreen(g:T.Group,bed:number,y:number){
  const first = g.children.length
  const x=bed+.398
  const iron='#63594a'
  for(const z of [1.23,1.575])
    rod(g,[bed+.35,y,z],[bed+.35,y+1.79,z],.015,iron)
  for(let i=0;i<6;i++)
    rod(g,[bed+.35,y+.204+i*.263,1.23],[bed+.35,y+.204+i*.263,1.575],.013,iron)
  for(const h of [1.71,1.82]) rod(g,[bed+.32,y+h,1.58],[bed+.32,y+h,3.18],.013,iron)
  rod(g,[x,y+2.125,1.17],[x,y+2.125,3.264],.013,iron)
  for(const z of [1.2,3.205]) rod(g,[x,y+2.125,z],[x,y+2.4,z],.009,iron)

  const map=canvasMap(192,384,c=>{
    c.fillStyle='#ac9473'
    c.fillRect(0,0,192,384)
    for(let j=0;j<192;j++){
      c.fillStyle=j%24<4?'#733a2e':j%12===5?'#ded4af':'#6d51311c'
      c.fillRect(j,0,1,384)
    }
    for(let i=0;i<384;i+=3){
      c.fillStyle=i%48===0?'#593e3088':'#f9eac231'
      c.fillRect(0,i,192,1)
    }
  })
  const geo=new T.PlaneGeometry(1,1,63,20)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)+.5,v=.5-p.getY(i)
    const fold=14*Math.PI*u+.39*Math.sin(v*6)
    const tuck=.36*Math.sin(v*2.77)**2*(1-u)
    p.setXYZ(i,x+.035*Math.sin(fold),y+2.078-v*(1.92+.026*Math.cos(fold)),1.85+1.354*u+tuck)
  }
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo,new T.MeshLambertMaterial({map,side:T.DoubleSide})))
  for(let i=0;i<8;i++){
    const ring=new T.Mesh(new T.TorusGeometry(.041,.005,5,12),new T.MeshLambertMaterial({color:'#786440'}))
    ring.position.set(x,y+2.102,1.85+i*1.354/7)
    g.add(ring)
  }
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-bunk-curtain'
}

export function compactKitchen(parent:T.Group,x:number,y:number){
  const g=new T.Group()
  tag(g, 'home-kitchen-shelves')
  g.position.set(x,y,0)
  parent.add(g)
  const wood=reclaimed(1), iron='#61584a'
  for(const z of [.524,1.63,2.764]) box(g,[.203,.416,z],[.405,.832,.036],wood)
  for(const h of [.09,.809,1.54,1.91]){
    const d=h>1 ? .235 : .416
    box(g,[d/2,h,1.645],[d,.04,2.2],wood)
  }
  for(const z of [.65,2.62]){
    box(g,[.02,1.701,z],[.038,.527,.051],iron)
    rod(g,[.02,1.36,z],[.21,1.51,z],.01,iron)
  }
  about(g, 'home-kitchen-jars', () => { for(let i=0;i<10;i++){
    const z=.695+i*.195, h=1.716+(i%4)*.035
    rod(g,[.139,1.565,z],[.139,h,z],.069,['#896347','#385850','#a3844b'][i%3],12)
    rod(g,[.139,h,z],[.139,h+.02,z],.071,'#beb090',12)
  } })
  about(g, 'home-kitchen-stove', () => { box(g,[.208,.88,.952],[.386,.1,.57],'#99937e')
  rod(g,[.21,.929,.912],[.21,.967,.912],.129,iron)
  rod(g,[.213,.966,.917],[.213,1.103,.917],.152,'#303631',24)
  rod(g,[.22,1.079,1.03],[.32,1.093,1.29],.019,'#654336') })
  about(g, 'home-wash-bucket', () => { washBucket(g,.207,.829,2.487) })
  about(g, 'home-rice-bowls', () => { for(let i=0;i<4;i++) bowl(g,.22,.829+.028*i,1.431) })
  about(g, 'home-kitchen-hotplate', () => { box(g,[.21,.86,1.914],[.367,.057,.488],iron)
  box(g,[.21,.89,1.914],[.305,.008,.424],'#393b34') })
  about(g, 'home-kitchen-crocks', () => { rod(g,[.213,.11,1.09],[.213,.613,1.09],.148,'#93553b',20)
  for(const z of [1.946,2.352]) box(g,[.217,.294,z],[.33,.36,.374],'#8c714a') })
}
