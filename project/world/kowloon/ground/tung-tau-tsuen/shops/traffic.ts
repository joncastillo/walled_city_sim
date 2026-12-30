import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { canvasMap } from '../../../../../materials/canvas-map'
import { batch } from '../../../../../../engine/objects'
import { fadeBy } from '../../../../../../engine/fade-by'
import { doubleDecker } from '../../../../../components/vehicles/double-decker'
import { taxi } from '../../../../../components/vehicles/taxi'
import { busGround, busShadow } from '../../../../../components/vehicles/double-decker/wheels'
import { onRoof } from '../../kwong-ming/upper/ascent'
import { gate as defaultGate } from '../approach/plan'
import { road } from './plan'
import { lampLevel } from '../../../../../components/street/lamp-post'
import { trafficLine } from '../../city/traffic-line'

export function traffic(scene: T.Scene, low: boolean, origin: { x: number, z: number } = defaultGate, lanes = [road.lanes[2], road.lanes[1]], always = false, lightRoad = false) {
  const gate = origin
  const group = new T.Group()
  group.position.set(gate.x,0,gate.z)
  scene.add(group)
  // Each lane reuses a pair of dipped headlights on its nearest car.
  const lights = lightRoad ? lanes.map(() => [-1, 1].map(side => {
    const beam = new T.SpotLight('#fff1dc', 0, 20, .29, .75, 2)
    beam.userData.alwaysLit = true
    beam.userData.trafficHeadlight = true
    scene.add(beam, beam.target)
    return { beam, side }
  })) : []
  const models = [doubleDecker(), taxi(), taxi('#40586c'), taxi('#b7ac93')]
  const busLift = .001 - busGround
  const shadow = new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,map:canvasMap(128,64,c=>{
      c.filter='blur(6px)'
      c.fillStyle='#0e0c0be6'
      c.fillRect(11,12,106,40)
    }),
  })
  for (const [i,model] of models.entries()) {
    batch(model,true)
    const contact = new T.Mesh(new T.PlaneGeometry(i?5.7:12.6,i?2.9:3.6), i ? shadow : busShadow())
    contact.rotation.x = -Math.PI/2
    contact.position.y = i ? .006 : .0005 - busLift
    model.add(contact)
  }
  const cars = [[0,1,3,2,1],[2,3,1,2,3]].flatMap((types,lane) =>
    types.map((type,i) => {
      const car = tag(models[type].clone(), ['road-bus', 'road-taxi-passing', 'road-car-blue', 'road-car-beige'][type])
      car.rotation.y = lane ? Math.PI : 0
      car.position.set((i*17+24+lane*9)%85-42.5, type ? 0 : busLift, lane ? lanes[1] : lanes[0])
      group.add(car)
      return { car, fade: fadeBy(car), lane, direction: lane ? -1 : 1, half: type ? 2.34 : 5.23, c:1, s:0 }
    }))
  const speeds = [5.8,4.7]
  // How far the cars are drawn, and over how many metres they fade, there and at the ends of the road. 'shown' is all of
  // them together, for when she comes to the road or leaves it.
  const reach = low ? 23 : 52, fades = low ? 6 : 9, end = 42.5
  let shown = always ? 1 : 0
  function clear(x:number,z:number) {
    return !group.visible || cars.every(({car,half,c,s}) => {
      const dx = x-gate.x-car.position.x, dz = z-gate.z-car.position.z
      return Math.abs(dz*c-dx*s) > (half>3 ? 1.49 : 1.14) || Math.abs(dx*c+dz*s) > half+.21
    })
  }
  function update(dt: number, pos: T.Vector3) {
    const x = pos.x-gate.x, z = pos.z-gate.z
    const near = always || z < 9 || onRoof(pos.y)
    shown = T.MathUtils.clamp(shown + (near ? dt : -dt), 0, 1)
    group.visible = shown > 0
    for (const pair of lights) for (const {beam} of pair) beam.intensity = 0
    if (!group.visible) return
    for (const lane of [0,1]) {
      const crossing = cars.some(c => {
        const dx=x-c.car.position.x, dz=z-c.car.position.z
        const ahead = (dx*c.c+dz*c.s)*c.direction-c.half
        return lane===c.lane && Math.abs(dz*c.c-dx*c.s)<1.92 && ahead>0 && ahead<5.2
      })
      speeds[lane] = T.MathUtils.damp(speeds[lane], crossing ? 0 : lane ? 4.7 : 5.8, crossing ? 9 : 1.5, dt)
    }
    const closest = [24 ** 2, 24 ** 2]
    for (const vehicle of cars) {
      const {car,fade,lane,direction,half} = vehicle
      car.position.x += speeds[lane]*dt*direction*vehicle.c
      if (car.position.x*direction>end) car.position.x -= direction*2*end
      if (origin === defaultGate) {
        const curve = trafficLine(car.position.x+gate.x,lane,half)
        const turn = curve?.angle ?? 0
        vehicle.c = Math.cos(turn)
        vehicle.s = Math.sin(turn)
        car.position.z = curve ? curve.z-gate.z : lanes[lane]
        car.rotation.y = (lane ? Math.PI : 0)-turn
      }
      const left = Math.min(reach-Math.abs(car.position.x-x), end-Math.abs(car.position.x))
      const visible = shown * T.MathUtils.clamp(left/fades, 0, 1)
      fade(visible)
      if (!lights[lane] || !lampLevel.value || visible <= .05) continue
      const forwardX = direction * vehicle.c, forwardZ = direction * vehicle.s
      const noseX = car.position.x + (half + .15) * forwardX
      const noseZ = car.position.z + (half + .15) * forwardZ
      const distance = (noseX - x) ** 2 + (noseZ - z) ** 2
      if (distance >= closest[lane]) continue
      closest[lane] = distance
      for (const {beam, side} of lights[lane]) {
        const width = half > 3 ? 1.08 : .66
        beam.position.set(gate.x + noseX - side * width * vehicle.s, half > 3 ? .8 : .61,
          gate.z + noseZ + side * width * vehicle.c)
        beam.target.position.set(beam.position.x + 11 * forwardX, -.55, beam.position.z + 11 * forwardZ)
        beam.intensity = 65 * visible
        beam.updateMatrixWorld()
        beam.target.updateMatrixWorld()
      }
    }
  }
  return {update,clear}
}
