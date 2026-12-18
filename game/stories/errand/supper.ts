import * as T from 'three'
import { homeY, table } from '../../../world/kowloon/kwong-ming/workshop/upper/plan'
import { rod } from '../../../engine/objects'

export function supper(scene: T.Scene) {
  const [left, right, back, front] = table
  const centre = new T.Vector3((left + right) / 2, homeY + .765, (back + front) / 2 + .302)
  const meal = new T.Group()
  meal.position.copy(centre)
  scene.add(meal)
  const bottle = new T.Group()
  bottle.position.set(3.24, .888, 1.35)
  rod(bottle, [0,0,0], [0,.18,0], .042, '#482015', 20)
  rod(bottle, [0,.045,0], [0,.141,0], .043, '#ffdf91', 20)
  rod(bottle, [0,.18,0], [0,.25,0], .021, '#532c17', 16)
  rod(bottle, [0,.244,0], [0,.273,0], .024, '#ed2015', 16)
  scene.add(bottle)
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
  let handoff = -1, cooking = -1, sharing = -1
  return {
    centre,
    collect() { handoff = 0 },
    cook(nests: T.Object3D[]) {
      cooking = 0
      nests.forEach((nest, i) => {
        bowls[i].add(nest)
        nest.position.set(0, -.013, 0)
        nest.scale.setScalar(.59)
        nest.visible = true
      })
    },
    share() { sharing = 0 },
    update(dt: number) {
      if (handoff >= 0 && handoff < 1) {
        handoff = Math.min(1, handoff + dt)
        bottle.position.y = .888 + .24 * Math.sin(handoff * Math.PI)
        bottle.position.z = 1.35 - .36 * handoff
        bottle.scale.setScalar(1 - T.MathUtils.smoothstep(handoff, .55, 1))
        bottle.visible = handoff < 1
      }
      if (cooking >= 0) cooking += dt
      if (sharing >= 0) sharing += dt
      bowls.forEach((food, i) => {
        const t = T.MathUtils.smoothstep(cooking - i * .4, 0, .65)
        food.visible = t > 0
        food.scale.setScalar(t)
        const egg = eggs[i]
        egg.visible = sharing >= 0
        const give = T.MathUtils.smoothstep(sharing, 0, .85)
        const split = i * T.MathUtils.smoothstep(sharing, 1.35, 2.4)
        egg.position.set(-.16 * give + .353 * split - .032 * (1 - i),
          .091 + .14 * (1 - give) + .115 * Math.sin(Math.PI * split), (i ? 1 : -1) * .024 * (1 - split))
      })
    },
  }
}
