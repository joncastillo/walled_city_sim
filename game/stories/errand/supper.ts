import * as T from 'three'
import { homeY, table } from '../../../world/kowloon/kwong-ming/workshop/upper/plan'
import { insertArm } from '../../../components/characters/people/insert-arm'
import { rod } from '../../../engine/objects'

export function supper(scene: T.Scene) {
  const [left, right, back, front] = table
  const centre = new T.Vector3((left + right) / 2, homeY + .765, (back + front) / 2 + .302)
  const meal = new T.Group()
  meal.position.copy(centre)
  scene.add(meal)
  const eggs = [-1, 1].map(side => {
    const egg = new T.Group()
    meal.add(egg)
    for (const yolk of [false, true]) {
      const part = new T.Mesh(new T.SphereGeometry(1, 20, 12),
        new T.MeshStandardMaterial({ color: yolk ? '#ffab18' : '#fff5da' }))
      part.scale.setScalar(yolk ? .014 : .024)
      part.scale.z *= 1.24
      part.scale.y *= .55
      part.position.y = yolk ? .008 : 0
      egg.add(part)
    }
    egg.scale.setScalar(side > 0 ? 1.12 : .88)
    return egg
  })
  const bowls = [-1, 1].map(side => {
    const food = new T.Group()
    food.position.set(side * .193, .047, 0)
    meal.add(food)
    rod(food, [0,0,0], [0,.006,0], .059, '#af5220', 32)
    return food
  })
  const spoon = new T.Group()
  const scoop = new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshPhongMaterial({color:'#e4e2cc'}))
  scoop.scale.set(.038,.008,.05)
  spoon.add(scoop)
  rod(spoon,[0,0,.032],[0,.036,.165],.009,'#c6d7d7')
  meal.add(spoon)
  const child = insertArm(scene,'mei','R'), adult = insertArm(scene,'mum','L')
  const hand = new T.Vector3(), fingers = new T.Vector3(), palm = new T.Vector3(0,-1,0)
  const ease = T.MathUtils.smootherstep
  let cooking = -1, sharing = -1
  function serve(x:number,y:number,z:number,mum:boolean,tilt:number) {
    spoon.visible = true
    spoon.position.set(x,y,z)
    spoon.rotation.set(tilt,mum ? -1.1 : .38,0,'YXZ')
    spoon.localToWorld(hand.set(0,.052,.148))
    fingers.set(0,-.24,-1).applyQuaternion(spoon.quaternion)
    const arm = mum ? adult : child
    arm.place(hand,fingers,palm,.78)
  }
  return {
    centre,

    cook(nests: T.Object3D[]) {
      cooking = 0
      nests.forEach((nest, i) => {
        bowls[i].add(nest)
        nest.position.set(0, -.013, 0)
        nest.rotation.x = 0
        nest.scale.setScalar(.59)
        nest.visible = true
      })
    },
    share() { sharing = 0 },
    update(dt: number) {
      if (cooking >= 0) cooking += dt
      if (sharing >= 0) sharing += dt
      spoon.visible = false
      child.hide()
      adult.hide()
      bowls.forEach((food,i) => {
        const time = cooking - i*1.45
        const x = (i ? 1 : -1)*.193
        const pour = ease(time,.46,.84)
        const approach = 1-ease(time,0,.55)
        food.visible = time > 0
        food.position.set(x+.12*approach,.047+.09*(1-pour)+.045*approach,.58*approach)
        if (time >= 0 && time < 1.45) {
          const withdraw = ease(time,.74,1.45)
          serve(food.position.x+.09*withdraw,food.position.y-.006+.085*withdraw,
            food.position.z+.58*withdraw,false,-.35*pour)
        }
        const egg = eggs[i]
        egg.visible = sharing >= 0
        if (sharing < 0) return
        const give = 1-ease(sharing,0,.84)
        const split = i*ease(sharing,1.86,2.76)
        const lift = i*(ease(sharing,1.66,2.07)-ease(sharing,2.52,2.94))
        egg.position.set(-.175-.03*(1-i)+.368*split+.18*give,
          .085+.093*give+.081*lift, (i ? .021 : -.021)*(1-split)+.59*give)
        if (i === 0) return
        if (sharing < 1.28) {
          const away = ease(sharing,.78,1.28)
          serve(-.19+.18*give,.07+.093*give+.034*away,.59*(give+away),false,-.18*away)
        } else if (sharing < 3.6) {
          const away = 1-ease(sharing,1.28,1.72)+ease(sharing,2.93,3.6)
          serve(egg.position.x-.69*away,egg.position.y-.016+.075*away,
            egg.position.z+.17*away,true,.08*lift)
        }
      })
    },
  }
}
