import * as T from 'three'
import { street } from '../world/kowloon/kwong-ming/workshop/street'
import { openAt } from '../world/kowloon/kwong-ming/workshop/plan'
import { mei } from '../components/characters/mei'
import { controls } from './controls'
import { weather } from './weather'
import { errand } from '../game/stories/errand'
import { canvasMap } from '../materials/surfaces'

export function explore(scene:T.Scene,camera:T.PerspectiveCamera,canvas:HTMLCanvasElement,low:boolean) {
  document.querySelector('main')!.hidden=false
  street(scene,low)
  const updateWeather=weather(scene)
  const goal=errand()
  const input=controls(canvas)
  const girl=mei(),pos=girl.model.position
  pos.set(-.19,.006,4.15)
  scene.add(girl.model)
  const shade=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,3,64,64,64)
    g.addColorStop(0,'#080402ed')
    g.addColorStop(1,'#08040200')
    c.fillStyle=g
    c.fillRect(0,0,128,128)
  })
  const shadow=new T.Mesh(new T.PlaneGeometry(.97,.64),new T.MeshBasicMaterial({
    map:shade,transparent:true,depthWrite:false
  }))
  shadow.rotation.x=-Math.PI/2
  shadow.position.y=.007
  girl.model.add(shadow)
  const behind=new T.Vector3()
  return (time:number,dt:number)=>{
    const {direction,yaw,pitch}=input(dt)
    const step=direction.multiplyScalar(dt*1.82)
    const last=pos.clone()
    if(openAt(pos.x+step.x,pos.z))pos.x+=step.x
    if(openAt(pos.x,pos.z+step.z))pos.z+=step.z
    const speed=dt?pos.distanceTo(last)/dt:0
    if(speed>.01){
      const delta=Math.atan2(-step.x,-step.z)-girl.model.rotation.y
      girl.model.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*16))
    }
    girl.animate(time,dt,speed)
    goal(pos.x,pos.z)
    updateWeather(time,dt)
    // Shorten the camera boom at walls and door frames.
    behind.set(Math.sin(yaw),0,Math.cos(yaw))
    let distance=0
    while(distance<2.65&&openAt(pos.x+behind.x*distance,pos.z+behind.z*distance,.095))
      distance+=.045
    camera.position.copy(pos).addScaledVector(behind,distance)
    camera.position.y=1.33+distance*pitch
    camera.rotation.order='YXZ'
    camera.rotation.set(-pitch-.045,yaw,0)
    girl.model.visible=distance>.5
  }
}
