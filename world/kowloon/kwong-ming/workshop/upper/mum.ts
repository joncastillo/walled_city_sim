import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { person } from '../../../../../components/characters/people'
import { box } from '../../../../../engine/objects'
import { homeY, tvSeats } from './plan'

export function readingMum(scene: T.Scene) {
  const mum = person('mum', { top: '#9aa59f', bottom: '#3f4047' })
  const { model, bones } = mum
  const [a,b,c,d] = tvSeats[0]
  model.position.set((a+b)/2, homeY, (c+d)/2)
  model.rotation.y = 2.07 - Math.PI
  scene.add(tag(model, 'home-mum'))
  bones.hips.position.set(0, .475, .035)
  const book = new T.Group()
  model.add(tag(book, 'home-mum-book'))
  for (const sign of [-1,1]) {
    const side = sign < 0 ? 'L' : 'R'
    bones[`hip${side}`].rotation.set(1.46, -sign * .04, 0)
    bones[`knee${side}`].rotation.x = -1.48
    bones[`ankle${side}`].rotation.x = .02
    mum.close(side, .48)
    const page = new T.Group()
    book.add(page)
    page.rotation.z = sign * .18
    box(page, [sign*.071,0,0], [.142,.015,.201], '#79342d')
    box(page, [sign*.071,.01,0], [.137,.008,.194], '#eee0ba')
    for (let i = 0; i < 10; i++) {
      const length = i === 9 ? .086 : .146
      box(page, [sign*(.019+.011*i),.0143,-.074+length/2], [.004,.0005,length], '#796752')
    }
  }
  const local = new T.Vector3(), hand = new T.Vector3()
  let attention = 0
  function update(time: number, dt: number, mei: T.Vector3, home: boolean) {
    model.visible = model.getWorldPosition(hand).distanceToSquared(mei) < 24
    if (!model.visible) return
    model.worldToLocal(local.copy(mei))
    attention = T.MathUtils.damp(attention, home && Math.abs(local.y) < .5 ? 1 : 0, 4, dt)
    const turn = T.MathUtils.clamp(Math.atan2(-local.x,-local.z), -1.45, 1.45) * attention
    bones.torso.rotation.set(-.12 + .09*attention + .009*Math.sin(time*2), turn*.32, 0)
    bones.head.rotation.set(-.51 + .62*attention, turn*.68 + .065*Math.sin(time*1.8)*(1-attention), 0)
    book.position.set(0, .735 - .11*attention + .004*Math.sin(time*2), -.345)
    book.rotation.x = .82 - .58*attention
    for (const sign of [-1,1]) {
      hand.set(sign*.139,.008,.048)
      mum.reach(sign < 0 ? 'L' : 'R', book.localToWorld(hand))
    }
    mum.update(time, dt, .48*attention)
  }
  return { model, person:mum, update }
}
