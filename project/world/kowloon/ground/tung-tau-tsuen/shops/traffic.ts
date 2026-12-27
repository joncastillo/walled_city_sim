import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { canvasMap } from '../../../../../materials/canvas-map'
import { batch } from '../../../../../../engine/objects'
import { fadeBy } from '../../../../../../engine/fade-by'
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
    // The cars carry their road film in their own paint.
    if (!i) roadFilm(model, { length: 9.9, side: 1.244, low: .45, high: 1.15, wheels: [-3.3, 3.3], wheel: .66 }, 40)
  }
  const cars = [[0,1,3,2,1],[2,3,1,2,3]].flatMap((types,lane) =>
    types.map((type,i) => {
      const car = tag(models[type].clone(), ['road-bus', 'road-taxi-passing', 'road-car-blue', 'road-car-beige'][type])
      car.rotation.y = lane ? Math.PI : 0
      car.position.set((i*17+24+lane*9)%85-42.5,0,lane ? lanes[1] : lanes[0])
      group.add(car)
      return { car, fade: fadeBy(car, scene.userData.nativeWebGPU === true), lane, direction: lane ? -1 : 1, half: type ? 2.34 : 5.23 }
    }))
  const speeds = [5.8,4.7]
  // How far the cars are drawn, and over how many metres they fade, there and at the ends of the road. 'shown' is all of
  // them together, for when she comes to the road or leaves it.
  const reach = low ? 23 : 52, fades = low ? 6 : 9, end = 42.5
  let shown = always ? 1 : 0
  function clear(x:number,z:number) {
    return !group.visible || cars.every(({car,half}) =>
      Math.abs(z-gate.z-car.position.z) > (half>3 ? 1.49 : 1.14) ||
      Math.abs(x-gate.x-car.position.x) > half+.21)
  }
  function update(dt: number, pos: T.Vector3) {
    const x = pos.x-gate.x, z = pos.z-gate.z
    const near = always || z < 9 || onRoof(pos.y)
    shown = T.MathUtils.clamp(shown + (near ? dt : -dt), 0, 1)
    group.visible = shown > 0
    if (!group.visible) return
    for (const lane of [0,1]) {
      const crossing = cars.some(c => {
        const ahead = (x-c.car.position.x)*c.direction-c.half
        return lane===c.lane && Math.abs(z-c.car.position.z)<1.92 && ahead>0 && ahead<5.2
      })
      speeds[lane] = T.MathUtils.damp(speeds[lane], crossing ? 0 : lane ? 4.7 : 5.8, crossing ? 9 : 1.5, dt)
    }
    for (const {car,fade,lane,direction} of cars) {
      car.position.x += speeds[lane]*dt*direction
      if (car.position.x*direction>end) car.position.x -= direction*2*end
      const left = Math.min(reach-Math.abs(car.position.x-x), end-Math.abs(car.position.x))
      fade(shown * T.MathUtils.clamp(left/fades, 0, 1))
    }
  }
  return {update,clear}
}
