import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'

export function keeperCounter(g:T.Group,wood:T.Material) {
  box(g,[3.29,.421,1.47],[1.11,.842,.36],wood)
  box(g,[3.29,.865,1.47],[1.18,.046,.44],reclaimed(3))
  for(const x of [3.12,3.4]) for(const z of [1.91,2.19])
    rod(g,[x,.01,z],[x,.51,z],.022,wood)
  rod(g,[3.26,.5,2.05],[3.26,.55,2.05],.215,'#8a4031',24)
  box(g,[3.58,.947,1.47],[.35,.113,.286],'#495347')
  box(g,[3.58,.951,1.62],[.33,.074,.02],'#252e29')
  rod(g,[3.58,.951,1.63],[3.58,.951,1.659],.016,'#ddad66')
  for(let i=0;i<4;i++)
    box(g,[3.03,.895+i*.013,1.48],[.255,.012,.183],i===3?'#dccda9':'#967a51').rotation.y=.05*i
  rod(g,[2.95,.95,1.41],[3.08,.95,1.54],.005,'#1b3037')
}

export function packet(g:T.Group,y:number,z:number,label:T.Material,color:string,seed:number) {
  const h=.208+.065*seed
  const geo=new T.PlaneGeometry(.15,h,8,8)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)/.075,v=p.getY(i)*2/h
    p.setZ(i,.051*(1-u*u)*(1-v*v)+.004*Math.sin(22*u+3*v+seed))
  }
  geo.computeVertexNormals()
  for(const sign of [-1,1]){
    const face=new T.Mesh(geo.clone(),label)
    face.rotation.y=sign*Math.PI/2
    face.position.set(-.086,y+h/2,z)
    g.add(face)
    box(g,[-.086,y+h/2+sign*h*.5,z],[.011,.012,.151],color)
  }
  geo.dispose()
}
