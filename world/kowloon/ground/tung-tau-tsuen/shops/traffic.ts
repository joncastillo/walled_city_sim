import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { canvasMap } from '../../../../../materials/canvas-map'
import { batch } from '../../../../../engine/objects'
import { doubleDecker } from '../../../../../components/vehicles/double-decker'
import { taxi } from '../../../../../components/vehicles/taxi'
import { roadFilm } from '../../../../../components/vehicles/road-film'
import { onRoof } from '../../kwong-ming/upper/ascent'
import { gate as defaultGate } from '../approach/plan'
import { road } from './plan'

export function traffic(scene: T.Scene, low: boolean, origin: { x: number, z: number } = defaultGate, lanes = [road.lanes[2], road.lanes[1]], always = false) {
  const gate = origin
  const group = new T.Group()
  group.position.set(gate.x,0,gate.z)
  scene.add(group)
  const models = [doubleDecker(), taxi(), taxi('#40586c'), taxi('#b7ac93')]
  const shadow = new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,map:canvasMap(128,64,c=>{
      c.filter='blur(6px)'
      c.fillStyle='#0e0c0be6'
      c.fillRect(11,12,106,40)
    }),
  })
  for (const [i,model] of models.entries()) {
    batch(model,true)
    const contact = new T.Mesh(new T.PlaneGeometry(i?5.7:12.6,i?2.9:3.6),shadow)
    contact.rotation.x = -Math.PI/2
    contact.position.y = .006
    model.add(contact)
    roadFilm(model, i ? { length: 4.3, side: .854, low: .4, high: .82, wheels: [-1.42, 1.39], wheel: .39 }
      : { length: 9.9, side: 1.244, low: .45, high: 1.15, wheels: [-3.3, 3.3], wheel: .66 }, 40 + i)
  }
  const cars = [[0,1,3,2,1],[2,3,1,2,3]].flatMap((types,lane) =>
    types.map((type,i) => {
      const car = tag(models[type].clone(), ['road-bus', 'road-taxi-passing', 'road-car-blue', 'road-car-beige'][type])
      car.rotation.y = lane ? Math.PI : 0
      car.position.set((i*17+24+lane*9)%85-42.5,0,lane ? lanes[1] : lanes[0])
      group.add(car)
      return { car, lane, direction: lane ? -1 : 1, half: type ? 2.34 : 5.23 }
    }))
  const speeds = [5.8,4.7]
  function clear(x:number,z:number) {
    return !group.visible || cars.every(({car,half}) =>
      Math.abs(z-gate.z-car.position.z) > (half>3 ? 1.49 : 1.14) ||
      Math.abs(x-gate.x-car.position.x) > half+.21)
  }
  function update(dt: number, pos: T.Vector3) {
    const x = pos.x-gate.x, z = pos.z-gate.z
    group.visible = always || z < 9 || onRoof(pos.y)
    if (!group.visible) return
    for (const lane of [0,1]) {
      const crossing = cars.some(c => {
        const ahead = (x-c.car.position.x)*c.direction-c.half
        return lane===c.lane && Math.abs(z-c.car.position.z)<1.92 && ahead>0 && ahead<5.2
      })
      speeds[lane] = T.MathUtils.damp(speeds[lane], crossing ? 0 : lane ? 4.7 : 5.8, crossing ? 9 : 1.5, dt)
    }
    for (const {car,lane,direction} of cars) {
      car.position.x += speeds[lane]*dt*direction
      if (car.position.x*direction>42.5) car.position.x -= direction*85
      car.visible = Math.abs(car.position.x-x)<(low ? 23 : 52)
    }
  }
  return {update,clear}
}
