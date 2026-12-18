import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { insertArm, carryPoint } from '../../../components/characters/people/insert-arm'
import { rod } from '../../../engine/objects'

const ease = T.MathUtils.smootherstep
const V = T.Vector3
export const pickupTime = 1.22

export function shopping(scene: T.Scene, mei: Person, keeper: T.Object3D) {
  const receive = insertArm(scene, 'mei', 'L')
  const offer = insertArm(scene, 'keeper', 'L')
  const pick = insertArm(scene, 'mei', 'R')
  const grip = carryPoint(mei, 'L', .021)
  const bounce = new T.AmbientLight(0xffdab1,0)
  scene.add(bounce)
  const bottle = new T.Group()
  const start = new V(3.24,.888,1.35)
  bottle.position.copy(start)
  rod(bottle,[0,0,0],[0,.18,0],.042,'#482015',20)
  rod(bottle,[0,.045,0],[0,.141,0],.043,'#ffdf91',20)
  rod(bottle,[0,.18,0],[0,.25,0],.021,'#532c17',16)
  rod(bottle,[0,.244,0],[0,.273,0],.024,'#ed2015',16)
  scene.add(bottle)
  const point = new V(), along = new V(), palm = new V()
  const target = new V(3.24,1.068,1.29)
  let time = -1, carried = false
  let swing = 0, velocity = 0
  const last = new V()
  function exchange(dt: number, camera: T.PerspectiveCamera) {
    time += dt
    bounce.intensity = .48
    const reach = ease(time,0,.55)
    const lift = ease(time,.65,1.28)
    const take = ease(time,.95,1.52)
    const release = ease(time,1.69,2.18)
    const draw = ease(time,1.86,2.6)
    mei.model.visible = keeper.visible = false
    camera.position.set(2.89,1.275,1.18)
    camera.lookAt(target)
    bottle.position.copy(start)
    bottle.position.z -= .14*lift + .46*draw
    bottle.position.y += .095*lift + .026*Math.sin(Math.PI*lift) - .16*draw
    bottle.position.x += .025*lift + .08*draw
    const away = 1 - reach + release
    point.copy(bottle.position)
    point.x -= .05 + .065*away
    point.y += .102 + .09*away
    point.z += .39*away
    offer.place(point, along.set(.27,-.27,-1), palm.set(1,0,0),
      .12 + .63*(ease(time,.44,.68)-ease(time,1.56,1.8)))
    point.copy(bottle.position)
    point.x += .032 + .08*(1-take)
    point.y += .214 - .11*(1-take)
    point.z -= .43*(1-take)
    receive.place(point, along.set(-.2,.24,1), palm.set(-1,0,0), .13+.72*ease(time,1.36,1.6))
    if (time >= 2.6) {
      bounce.intensity = 0
      time = -1
      carried = true
      last.copy(mei.model.position)
      offer.hide()
      receive.hide()
    }
  }
  function carry(dt: number) {
    const { bones, model } = mei
    const speed = Math.min(4,last.distanceTo(model.position)/Math.max(dt,.001))
    last.copy(model.position)
    // A damped pendulum lags behind each step.
    velocity += ((bones.armR.rotation.x*speed*.08 - swing)*46 - velocity*8)*dt
    swing += velocity*dt
    bones.armL.rotation.set(.11 - swing*.36,0,-.28)
    bones.elbowL.rotation.x = .46
    mei.close('L',.85)
    grip.getWorldPosition(bottle.position)
    bottle.quaternion.copy(model.quaternion)
    bottle.rotateX(swing)
    bottle.position.add(point.set(0,-.215,0).applyQuaternion(bottle.quaternion))
    bottle.visible = model.visible
  }
  return {
    get busy() { return time >= 0 },
    collect() { time = 0 },
    putDown(table: T.Vector3) {
      carried = false
      mei.close('L',.32)
      mei.bones.armL.rotation.z = -.12
      bottle.visible = true
      bottle.rotation.set(0,0,0)
      bottle.position.copy(table).add(point.set(.028,0,-.115))
    },
    update(dt: number, camera: T.PerspectiveCamera) {
      if (time >= 0) exchange(dt,camera)
      else if (carried) carry(dt)
    },
    pickup(nest: T.Object3D, initial: T.Vector3, remaining: number) {
      const t = pickupTime - remaining
      const reach = ease(t,0,.48), lift = ease(t,.56,.9), withdraw = ease(t,.68,pickupTime)
      nest.position.copy(initial)
      nest.position.y += .115*lift + .025*Math.sin(Math.PI*withdraw)
      nest.position.z -= .68*withdraw
      nest.position.x -= .105*withdraw
      nest.rotation.x = .14*lift
      nest.getWorldPosition(point)
      point.x -= .027 + .12*(1-reach)
      point.y += .081 + .075*(1-reach)
      point.z -= .068 + .55*(1-reach)
      pick.place(point, along.set(.23,-.28,1), palm.set(0,-1,0), .09 + .66*ease(t,.38,.59))
      if (!remaining) pick.hide()
    },
  }
}
