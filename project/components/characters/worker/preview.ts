import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { worker } from './index'
import { loadPeople } from '../people'
import { rod } from '../../../../engine/objects'

export async function preview(scene:T.Scene,camera:T.PerspectiveCamera,canvas:HTMLCanvasElement){
  await loadPeople()
  const barber=worker(false), keeper=worker(true)
  barber.model.position.x=.42
  keeper.model.position.x=-.42
  scene.background=new T.Color('#273031')
  scene.add(barber.model,keeper.model,new T.GridHelper(4,20),new T.HemisphereLight(0xffeedc,0xcdcab9,1.5))
  rod(scene,[-.42,.5,0],[-.42,.55,0],.215,'#8a4031')
  for(const x of [-.56,-.28]) for(const z of [-.14,.14])
    rod(scene,[x,0,z],[x,.5,z],.022,'#704932')
  const key=new T.DirectionalLight(0xffe3ca,1.8)
  key.position.set(2,3,-2)
  scene.add(key)
  camera.position.set(.44,1.38,-2.25)
  const controls=new OrbitControls(camera,canvas)
  controls.target.y=.87
  controls.update()
  return (t:number,dt:number)=>{
    barber.update(t,dt,camera.position)
    keeper.update(t+2.45,dt,camera.position)
  }
}
