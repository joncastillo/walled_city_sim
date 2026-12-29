import { tag } from '../../../../../../engine/tag'
import { roofShift } from './ascent'
import * as T from 'three'
import { mei } from '../../../../../components/characters/mei'
import { HAND_SHAPES, mixShapes, type HandShape } from '../../../../../components/characters/people'

const WAVE: HandShape = { ...HAND_SHAPES.flat, index: [.04, .08, .04], middle: [.06, .1, .05], ring: [.1, .14, .07],
  little: [.14, .18, .09], thumb: [.05, .35, .08, .1], spread: .16 }

export function roofPlay(scene: T.Scene, height: number, shade: T.Texture, visitor: T.Vector3) {
  const children = ['#8b9d8c', '#c59b72'].map((shirt, index) => {
    const child = mei({shirt, shorts:index ? '#634c44' : '#344b5a', schoolbag:false, lead:false})
    child.model.scale.setScalar(index ? 0.91 : 0.95)
    const shadow = new T.Mesh(new T.PlaneGeometry(.81,.55),
      new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
    shadow.rotation.x = -Math.PI/2
    shadow.position.y = .011
    child.model.add(shadow)
    scene.add(tag(child.model, index ? 'home-roof-child-small' : 'home-roof-child-tall'))
    return child
  })
  let last = 0, phase = 0, greeting = 0, nearby = false
  const hand = new T.Vector3()
  return (time: number, active: boolean) => {
    for (const child of children) child.model.visible = active
    if (!active) return
    const dt = last ? Math.min(0.05, Math.max(0, time - last)) : 0
    last = time
    const distance = Math.hypot(visitor.x - (roofShift - 42.5), visitor.z + 2.1)
    if (!nearby && distance < 2.7) {
      nearby = true
      greeting = 2.8
    }
    if (distance > 3.6) nearby = false
    greeting = Math.max(0, greeting - dt)
    const attention = T.MathUtils.smoothstep(greeting, 0, .4) * T.MathUtils.smoothstep(2.8 - greeting, 0, .35)
    phase += dt * .8 * (1 - attention)
    children.forEach((child, index) => {
      const angle = phase - index * .85
      const pos = child.model.position
      pos.set(roofShift - 42.5 + 1.3 * Math.cos(angle), height, -2.1 + .9 * Math.sin(angle))
      const run = Math.atan2(1.3 * Math.sin(angle), -.9 * Math.cos(angle))
      const turn = Math.atan2(pos.x - visitor.x, pos.z - visitor.z) - run
      child.model.rotation.y = run + attention * Math.atan2(Math.sin(turn), Math.cos(turn))
      child.animate(time, dt, 1.4 * (1 - attention))
      if (attention > 0) {
        hand.set(.32 + .11 * Math.sin(10 * time + index), .65 + .68 * attention, -.16)
        child.person.reach('R', child.model.localToWorld(hand))
        // The waving hand opens out, fingers apart, as it rises and closes again as it comes down.
        child.person.shape('R', mixShapes(child.hands.now.R, WAVE, attention))
      }
    })
  }
}
