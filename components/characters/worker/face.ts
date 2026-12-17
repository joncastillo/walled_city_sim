import * as T from 'three'
import { profile } from '../profile'
import { batch, rod, wire, type XYZ } from '../../../engine/objects'

export function oval(g:T.Group,at:XYZ,size:XYZ,color:string){
  const m=new T.Mesh(new T.SphereGeometry(1,14,9),new T.MeshLambertMaterial({color}))
  m.scale.set(...size)
  m.position.set(...at)
  g.add(m)
  return m
}

export function face(skin:string,bun:boolean){
  const g=new T.Group()
  const hair=bun ? '#312521' : '#201917'
  profile(g,skin,[
    [.205,.018,.023],[.182,.071,.076],[.126,.082,.092],
    [.084,.079,.09,-.009],[.043,.067,.076,-.018],
    [.009,.043,.047,-.043],[0,.026,.027,-.054],
  ])
  profile(g,hair,[
    [.234,0,0],[.221,.063,.067],[.189,.089,.095],[.151,.091,.101,.001],
    [.131,.089,.072,.03],[.077,.08,.051,.047],[.035,.058,.034,.057],[.029,0,0,.059],
  ],.025)
  if(bun)oval(g,[0,.102,.104],[.078,.071,.057],hair)
  else oval(g,[-.027,.184,-.064],[.063,.035,.041],hair).rotation.z=.21
  const eyes=[]
  for(const s of [-1,1]){
    oval(g,[s*.079,.082,.001],[.014,.024,.016],skin)
    oval(g,[s*.079,.122,-.026],[.009,.03,.024],hair)
    rod(g,[s*.017,.119,-.099],[s*.053,.121,-.079],.0045,hair,7)
    const eye=oval(g,[s*.034,.099,-.092],[.013,.004,.0035],'#221714')
    eye.rotation.y=-s*.45
    eyes.push(eye)
  }
  oval(g,[0,.077,-.097],[.012,.022,.012],skin)
  wire(g,[[-.021,.044,-.091],[0,.042,-.095],[.021,.044,-.091]],.0024,'#74392c')
  g.remove(...eyes)
  batch(g,true)
  g.add(...eyes)
  return {head:g,eyes}
}
