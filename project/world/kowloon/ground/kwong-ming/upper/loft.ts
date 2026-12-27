import { tag } from '../../../../../../engine/tag'
import { reclaimed } from '../../../../../materials/reclaimed'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { box,light,rod,random } from '../../../../../../engine/objects'
import { extension,homeY,loftY } from './plan'
import { shaft } from './loft-plan'

export function loft(g:T.Group,scene:T.Scene,slab:T.Material) {
  const [a,b,c,d]=extension
  const {right,bottom,top}=shaft
  const h=loftY-homeY
  function piece(l:number,r:number,start:number,end:number) {
    tag(box(g,[(l+r)/2,loftY-.14,(start+end)/2],[r-l,.28,end-start],slab), 'home-loft-floor')
  }
  piece(right,b,c,d)
  piece(a,right,c,bottom)
  piece(a,right,top,d)
  const rng=random(901)
  const broken = g.children.length
  for(let i=0;i<14;i++) {
    const z=bottom+(top-bottom)*(i+.5)/14
    box(g,[right-.012,loftY-.14,z],[.025+.082*rng(),.17+.09*rng(),.064],slab).rotation.z=rng()*.32
  }
  const rubble = new T.MeshStandardMaterial({color:'#746d60',roughness:.98,flatShading:true})
  for (let i=0;i<85;i++) {
    const edge = i%3
    const shard = new T.Mesh(new T.DodecahedronGeometry(.048+rng()*.049),rubble)
    shard.position.set(edge===0 ? right : a+rng()*(right-a),loftY-.04-rng()*.19,
      edge===0 ? bottom+rng()*(top-bottom) : edge===1 ? bottom : top)
    shard.scale.y=.34+.41*rng()
    shard.rotation.set(.48*rng(),rng()*4,rng()*.45)
    g.add(shard)
  }
  for (let i=0;i<4;i++) {
    const z=bottom+.13+i*.22
    rod(g,[right+.02,loftY-.12,z],[right-.12,loftY-.14-rng()*.071,z+.017],.006,'#6c412c')
  }
  for (const part of g.children.slice(broken)) tag(part, 'home-loft-broken-edge')
  const ladderStart = g.children.length
  const wood=reclaimed(1)
  for (const x of [a+.077,right-.077]) {
    const rail=box(g,[x,homeY+h/2,(bottom+top)/2],[.058,Math.hypot(h,top-bottom),.061],wood)
    rail.rotation.x=Math.atan2(top-bottom,h)
    rod(g,[x,loftY-.08,top],[x,loftY+.78,top],.021,wood)
  }
  for(let i=1;i<=10;i++) {
    const t=i/10
    box(g,[(a+right)/2,homeY+t*h-.016,bottom+t*(top-bottom)],[.62,.036,.09],i%3?wood:'#957459')
  }
  for (const part of g.children.slice(ladderStart)) tag(part, 'home-ladder')
  const cupboard = g.children.length
  box(g,[-11.071,loftY+.858,-5.1],[.365,1.716,1.04],reclaimed(3))
  for(const z of [-5.36,-4.84]) {
    box(g,[-11.26,loftY+.89,z],[.02,1.58,.489],reclaimed(2))
    rod(g,[-11.28,loftY+.81,z],[-11.28,loftY+.98,z],.012,'#aa8847')
  }
  for (const part of g.children.slice(cupboard)) tag(part, 'home-loft-wardrobe')
  const cases = g.children.length
  for (const [i,z] of [-5.37,-4.87].entries()) {
    box(g,[-11.07,loftY+1.894,z],[.334,.35,.45],i?'#a48a5b':'#8c704a')
    box(g,[-11.239,loftY+2.01,z],[.007,.118,.047],'#c1a476')
    box(g,[-11.239,loftY+1.86,z],[.006,.067,.131],'#e1d3ae')
  }
  for (const part of g.children.slice(cases)) tag(part, 'home-loft-boxes')
  const folds = g.children.length
  for(const h of [.61,1.61]) box(g,[-11.51,loftY+h,-5.596],[.46,.03,.203],wood)
  for(const [i,color] of ['#536882','#bd8866','#8c5949','#c6b48f','#495745'].entries()) {
    const folded = new T.Mesh(new RoundedBoxGeometry(.32,.052,.203,2,.02),
      new T.MeshLambertMaterial({color}))
    folded.position.set(-11.55,loftY+.644+.053*i,-5.59)
    folded.rotation.y = .11*Math.sin(i*4)
    g.add(folded)
  }
  for (const part of g.children.slice(folds)) tag(part, 'home-loft-folded')
  const hung = g.children.length
  rod(g,[-10.99,loftY+1.81,-4.5],[-10.99,loftY+1.81,-3.14],.014,wood)
  for(const [i,color] of ['#7b4640','#d6bd84','#455766','#506048','#ae8268'].entries()) {
    const z = -4.3+.226*i
    rod(g,[-10.99,loftY+1.81,z],[-10.99,loftY+1.67,z],.008,wood)
    const geo = new T.PlaneGeometry(.36,.68,18,14)
    const p = geo.attributes.position
    for(let k=0;k<p.count;k++){
      const v=p.getY(k),t=p.getX(k)
      p.setXYZ(k,t,v-.46*Math.abs(t)+.01*Math.sin(36*t),.026*Math.cos(t*51+v*3+i))
    }
    geo.computeVertexNormals()
    const shirt = new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
    shirt.position.set(-11.035,loftY+1.33,z)
    g.add(shirt)
  }
  for (const part of g.children.slice(hung)) tag(part, 'home-loft-shirts')
  light(scene,[-11.58,loftY+1.97,-3.69],'#ffd7a0',3.5,3)
}
