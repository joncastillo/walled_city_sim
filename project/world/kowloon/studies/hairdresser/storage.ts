import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { nickel } from './chair'
import { layout } from './layout'
import { barberBrush } from '../../../../components/props/barber-brush'

function foldedTowels(g: T.Group) {
  const r = random(391)
  const map = canvasMap(256,128,c=>{
    c.fillStyle='#eee7d5'
    c.fillRect(0,0,256,128)
    for(const x of [21,210]){
      c.fillStyle='#577293'
      c.fillRect(x,0,18,128)
      c.fillRect(x+21,0,3,128)
    }
    for(let i=0;i<13000;i++){
      c.fillStyle=i%2?'#fcf6e644':'#43322938'
      c.fillRect(r()*256,r()*128,1,2)
    }
  })
  const cotton = new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0007,roughness:1})
  for (const [x,n] of [[-.221,4],[.213,3]]) {
    for(let i=0;i<n;i++){
      const geo = new RoundedBoxGeometry(.368,.058,.234,3,.025)
      const p = geo.attributes.position
      for(let j=0;j<p.count;j++){
        const u=p.getX(j), v=p.getZ(j)
        p.setY(j,p.getY(j)+.003*Math.sin(u*41+i)+.002*Math.cos(v*57))
        p.setZ(j,v+.004*Math.sin(u*28+i))
      }
      geo.computeVertexNormals()
      const towel = new T.Mesh(geo,cotton)
      towel.position.set(x+(r()-.5)*.032,1.591+i*.056,-.005+r()*.012)
      towel.rotation.y=(r()-.5)*.08
      g.add(towel)
    }
  }
}

export function storage(room:T.Group, wood:T.Material) {
  const c=layout.cupboard, width=c.right-c.left
  const g = new T.Group()
  g.position.set((c.left+c.right)/2,0,layout.width/2-c.depth/2)
  room.add(g)
  box(g,[0,1.595,.135],[width-.03,.65,.018],'#412e22')
  for (const s of [-1,1])
    box(g,[s*(width/2-.011),1.596,0],[.022,.692,c.depth],wood)
  for (const y of [1.262,1.55,1.93])
    box(g,[0,y,0],[width-.044,.023,.292],wood)
  box(g,[0,1.74,0],[.018,.357,.29],wood)
  const said=sections(g)
  foldedTowels(g)
  said('shop-folded-towels')
  for (const x of [-.31,0,.31]){
    box(g,[x,1.341,-.005],[.286,.132,.25],wood)
    box(g,[x,1.344,-.139],[.304,.139,.016],wood)
    wire(g,[[x-.051,1.35,-.147],[x-.044,1.333,-.172],[x+.044,1.333,-.172],
      [x+.051,1.35,-.147]],.006,nickel)
  }
  said('shop-salon-cupboard')
  for(const x of [-.32,.32])
    rod(g,[x,1.25,.115],[x,1.133,-.066],.009,nickel)
  rod(g,[-.36,1.133,-.066],[.36,1.133,-.066],.011,nickel)
  for (let i=0;i<3;i++){
    const x=-.28+.095*i
    wire(g,[[x,1.11,-.05],[x,1.15,-.06],[x,1.13,-.086],[x,.96,-.088]],.005,nickel)
    const brush=barberBrush(nickel,i+3)
    brush.position.set(x,.958,-.088)
    brush.rotation.y=i*.9
    g.add(brush)
  }
  said('shop-brushes')
}
