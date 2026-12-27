import * as T from 'three'
import { notices } from '../../shops/shared/notices'
import { salon } from '../../shops/barber/plan'
import { cleared } from './demolish'
import { bend } from '../../survey/south'
import { bikeShop, passage } from '../south/walk/plan'

const V = T.Vector3
export type Interest = {
  id:string
  label:string | (()=>string)
  at:T.Vector3
  size:T.Vector3
  view?:T.Vector3
  read?:string
  touch?:()=>void
  room?:string
  automatic?:boolean
}

export function surroundings(scene:T.Scene) {
  const items:Interest[] = []
  function add(id:string,label:Interest['label'],at:T.Vector3,size:T.Vector3,options:Partial<Interest> = {}) {
    items.push({id,label,at,size,...options})
  }
  for (const {id,label,at,normal,width,height} of notices(scene)) {
    const distance = Math.max(.43,width*.83,height*1.18)
    const size = Math.abs(normal.x) > .7 ? new V(.08,height,width) : new V(width,height,.08)
    add(id,id.startsWith('poster') ? 'Read poster' : 'Read sign',at,size,{read:label,view:normal.multiplyScalar(distance)})
  }
  // A street from finished files (engine/ready-made/) holds these as still shapes with no name, so nothing answers a touch.
  const get = (name:string) => scene.getObjectByName(name)
  const tap = get('street-tap'), sink = get('basin-tap')
  if (tap) add('tap',()=>tap.userData.isOpen()?'Close running tap':'Open tap',tap.position,new V(.28,.42,.25),
    {touch:tap.userData.toggle,view:new V(.12,.26,-.53),automatic:true})
  if (sink) add('sink',()=>sink.userData.isOpen()?'Turn off basin tap':'Run basin tap',sink.position,new V(.86,.55,.83),
    {touch:sink.userData.toggle,view:new V(-.65,.33,-.16)})
  const cans = ['A','B','C'].flatMap(id=>{
    const model = get('can-'+id)
    if (!model) return []
    let knock = 0
    add(model.name,'Knock on the water can',model.position.clone().add(new V(0,.24,0)),new V(.4,.52,.4),
      {touch:()=>{knock=1},view:new V(-.04,.24,-.63)})
    return (dt:number)=>{
      knock = Math.max(0,knock-dt*1.25)
      model.rotation.z = .068*knock*knock*Math.sin(19*(1-knock))
    }
  })
  if (salon.enabled && !salon.closed)
  for (const z of [7.1,1.5,-6.6,-11.2])
    add('wires','Follow the wires',new V(0,2.72,z),new V(2.4,.8,3.4))
  for (const [x,z] of [[1.31,4.2],[-1.31,-12],[.78,-4.6],[-.78,.36],[1.31,-7.64]])
    add('wires','Follow the wires',new V(x,1.65,z),new V(.32,2.15,.32))
  for (const [x,z] of [[1.33,4.72],[.8,2.34],[.8,-4.38],[1.33,-7.42],[-.8,4.02],[-.8,.15],[-1.33,-6.08],[-1.33,-9.95]])
    add('pipe','Listen to pipe',new V(x,1.02,z),new V(.19,2.1,.19))
  add('meter','Watch sparking meter',new V(1.25,1.75,4.38),new V(.36,.55,.36),{automatic:true})
  add('candle','Watch the candle',new V(.925,.96,1.36),new V(.19,.29,.18))
  add('bicycle','Look at the bicycles',new V(bikeShop.x,1.15,passage.north+bend(bikeShop.x)-.54),new V(2.35,2,.95))
  for (let i=0;i<3;i++) {
    const towel = get('wash-towel-'+i)
    if (towel) add('towel','Brush the towel',towel.position.clone().add(new V(0,-.49,0)),new V(.14,.65,.41),
      {touch:()=>towel.userData.flick?.(),view:new V(-.56,-.11,-.04)})
  }
  const room = 'Repair stall'
  const repair = repairBench(get,add,room)
  add('clock','Check the clocks',new V(3.41,2,-5.3),new V(2.42,1.02,.16),{room})
  // Nothing is left to read or touch on the cleared lot.
  const standing = items.filter(({ at }) => !(at.x < cleared.east && at.z > cleared.north && at.z < cleared.south))
  return {
    items: standing,
    update(dt:number) {
      tap?.userData.update(dt)
      sink?.userData.update(dt)
      for (const tick of cans) tick(dt)
      repair?.(dt)
    },
  }
}

// What works on the repairer's bench: a fan, a lamp and a test set.
function repairBench(get:(name:string)=>T.Object3D | undefined,
  add:(id:string,label:Interest['label'],at:T.Vector3,size:T.Vector3,options:Partial<Interest>)=>void, room:string) {
  const bench = get('bench-fan'), rotor = bench?.getObjectByName('fan-rotor'), lamp = get('bench-lamp'), beam = get('bench-beam')
  const tv = get('test-screen') as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial> | undefined
  if (!bench || !rotor || !lamp || !beam || !tv) return
  let fan = false, speed = 0
  add('fan',()=>fan?'Stop fan':'Start fan',bench.localToWorld(new V(0,.19,0)),new V(.42,.4,.25),
    {room,touch:()=>{fan=!fan},view:new V(-.08,.25,-.57)})
  add('lamp',()=>lamp.visible?'Switch lamp off':'Switch lamp on',lamp.localToWorld(new V(-.16,.36,.28)),new V(.23,.43,.29),
    {room,touch:()=>{beam.visible=lamp.visible=!lamp.visible},view:new V(-.08,.12,.58)})
  const snowy = tv.material.map!
  const bars = document.createElement('canvas')
  bars.width=140
  bars.height=102
  const paint = bars.getContext('2d')!
  const colors = ['#ddd','#dd4','#3dd','#3c4','#d4c','#d43','#34e']
  colors.forEach((color,i)=>{
    paint.fillStyle=color
    paint.fillRect(i*20,0,20,102)
  })
  const pattern = new T.CanvasTexture(bars)
  pattern.colorSpace = T.SRGBColorSpace
  snowy.wrapT = T.RepeatWrapping
  add('tv','Tune the test set',tv.getWorldPosition(new V()),new V(.55,.42,.45),
    {room,touch:()=>{tv.material.map=tv.material.map===snowy ? pattern : snowy},view:new V(-.43,.14,.45)})
  return (dt:number) => {
    speed = T.MathUtils.damp(speed,fan ? 17 : 0,fan ? 3 : 1.5,dt)
    rotor.rotation.z -= speed*dt
    snowy.offset.y = (snowy.offset.y+dt*3.1)%1
  }
}
