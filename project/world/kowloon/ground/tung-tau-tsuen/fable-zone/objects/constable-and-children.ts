import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { bareWrists, fit, shortSleeves, tuckIn } from './constable-and-children-fit'
import { cropped, fullCheeks, rattanCase, shirtFittings as schoolShirt, spectacles } from './constable-and-children-school'
import { belt, cap, GREEN, kitCell, kitSkins, shirtFittings } from './constable-and-children-uniform'
import { cast, hold, palm, roll, TO_ROAD, type Role, type Stage } from './hawker-stall-cast'
import { atEase, plant, turnIn } from './people-pose'
import { shoes, shorts } from './people-tailor'

// At the corner, waiting to cross to the estate side: a Royal Hong Kong Police constable in the green summer
// uniform, watching the traffic that comes from his right, his left hand held low to keep two primary school
// boys back from the kerb. The bigger boy holds his small brother by the sleeve; each carries a rattan school
// case. Brief: ../plan.ts. They stand within x -1 to 1, z -0.8 to 0.8 and face the road (-z).
// Nobody here is a record of a real person: the three are shared figures (the two boys are one figure at two
// sizes, so they read as brothers: the elder wears spectacles, the younger has fuller cheeks and cropped hair; the constable is the barber figure, whose hair is cut short), and the number, the school and what they carry are invented.
// Preview: ?preview=fable&object=constable-and-children&view=front.
const WHITE = '#e9e6dc'
// Sizes of the child figure, which stands 1.17 m at size 1.
const BIG = 1.15, SMALL = .98
let small: Stage | null = null

// Plain white cotton drill for the school shirt, in place of the printed jersey the child figure wears.
let drill: T.Texture | undefined
function cotton() {
  return drill ??= canvasMap(128, 128, c => {
    c.fillStyle = '#f6f4ee'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 2) { c.fillStyle = 'rgba(120,118,108,' + (.012 + (i * 7 % 5) * .004) + ')'; c.fillRect(0, i, 128, 1); c.fillRect(i, 0, 1, 128) }
  })
}

// A white shirt with short sleeves and the school badge, white shorts, white socks and black shoes.
function schoolUniform(s: Stage) {
  const waist = .592
  s.body.model.traverse(o => { if (o.name.endsWith('Top')) { const cloth = (o as T.Mesh).material as T.MeshPhysicalMaterial; cloth.map = cotton(); cloth.color.set('#f1efe8') } })
  shortSleeves(s.body, { finish: kitSkins().cloth, cell: kitCell('white') }, .5)
  shorts(s.body, .37, .13, .062)
  shoes(s.body, '#151517', .075)
  tuckIn(s.body, waist + .01, .11)
  schoolShirt(fit(s.body), waist)
  bareWrists(s.body)
}

const roles: Role[] = [
  {
    name: 'constable', who: 'barber', clothes: { top: GREEN, bottom: GREEN }, x: .48, z: -.02, turn: TO_ROAD - .12,
    pose(s) {
      const { body } = s, b = body.bones
      shoes(body, '#0f0f11')
      shortSleeves(body, { finish: kitSkins().cloth, cell: kitCell('green') }, .56)
      bareWrists(body)
      const waist = body.model.worldToLocal(b.torso.getWorldPosition(new T.Vector3())).y
      tuckIn(body, waist + .012)
      // The figure's loose strands are left off under the cap.
      body.model.traverse(o => { if (o.name.endsWith('Strands')) o.visible = false })
      const f = fit(body)
      cap(f)
      shirtFittings(f)
      belt(f, waist - .012)
      // Weight on the right leg, shoulders square, head turned to the traffic.
      atEase(body, 'R')
      b.torso.rotation.y = -.1
      b.neck.rotation.y = -.22
      b.head.rotation.set(.03, -.42, 0)
      plant(body, s.heel)
      // Left hand low and out toward the boys: wait. The right arm hangs easy by the holster.
      body.reach('L', s.at(-.4, .9, -.2), new T.Vector3(-.6, -1, .5))
      roll(body, 'L', 1.7)
      b.handL.rotation.x = -.35
      body.close('L', .12)
      b.armR.rotation.set(-.12, 0, .07)
      b.elbowR.rotation.set(.2, turnIn('R'), 0)
      body.close('R', .4)
    },
  },
  {
    // Six or seven, in his first year: looking up at the policeman, his case in his left hand.
    name: 'small-brother', who: 'boy', clothes: { top: WHITE, bottom: WHITE }, x: -.6, z: -.04, turn: TO_ROAD - .28, size: SMALL, shade: .7,
    pose(s) {
      const { body } = s, b = body.bones
      schoolUniform(s)
      // The same figure as his brother, told apart: a rounder face and his hair clipped close for the summer.
      fullCheeks(body)
      cropped(body)
      atEase(body, 'L')
      b.torso.rotation.y = -.12
      b.neck.rotation.set(.12, -.2, 0)
      b.head.rotation.set(.3, -.45, .05)
      plant(body, s.heel)
      // His right arm is drawn a little out from his side by the hand on his sleeve.
      body.reach('R', s.at(.2, .53, -.03))
      roll(body, 'R', 1)
      body.close('R', .4)
      b.elbowL.rotation.set(.06, turnIn('L'), 0)
      body.model.updateMatrixWorld(true)
      // The case is carried end on, clear of the leg, its catches outward.
      b.armL.rotation.z = -.09
      body.model.updateMatrixWorld(true)
      const box = rattanCase(.82)
      hold(body, 'L', box, .06)
      box.rotateY(-Math.PI / 2)
      body.close('L', .9)
      small = s
    },
  },
  {
    // Nine or ten, in charge of his brother: watching the road as the policeman does, his left hand closed on
    // the small boy's sleeve, his own case in his right.
    name: 'big-brother', who: 'boy', clothes: { top: WHITE, bottom: WHITE }, x: -.18, z: .02, turn: TO_ROAD - .05, size: BIG, shade: .8,
    pose(s) {
      const { body } = s, b = body.bones
      schoolUniform(s)
      spectacles(body)
      atEase(body, 'R')
      b.torso.rotation.y = .06
      b.neck.rotation.y = -.15
      b.head.rotation.set(.02, -.4, 0)
      // A ten-year-old's head is smaller for his height than the six-year-old's the figure was made as.
      b.head.scale.setScalar(.95)
      plant(body, s.heel)
      b.elbowR.rotation.set(.05, turnIn('R'), 0)
      body.model.updateMatrixWorld(true)
      b.armR.rotation.z = .09
      body.model.updateMatrixWorld(true)
      const box = rattanCase(1)
      hold(body, 'R', box, .068)
      box.rotateY(Math.PI / 2)
      body.close('R', .9)
      if (!small) return
      // His left arm hangs a little out and forward and bends until the hand is level with the hem of the small
      // boy's sleeve; then the small boy is stood where that sleeve is in the hand. (Reaching for the sleeve
      // from a fixed place folded the arm badly: the two stand closer than an arm's length.)
      const sb = small.body.bones, hemAt = () => sb.armR.getWorldPosition(new T.Vector3()).lerp(sb.elbowR.getWorldPosition(new T.Vector3()), .5).add(new T.Vector3(.03, 0, -.035))
      b.armL.rotation.set(.2, 0, -.2)
      let bent = 0, miss = Infinity
      for (let e = .1; e < 1.5; e += .05) {
        b.elbowL.rotation.set(e, turnIn('L') * .9, 0)
        body.model.updateMatrixWorld(true)
        const off = Math.abs(palm(body, 'L').y - hemAt().y)
        if (off < miss) { miss = off; bent = e }
      }
      b.elbowL.rotation.set(bent, turnIn('L') * .9, 0)
      body.model.updateMatrixWorld(true)
      const g = small.holder.parent!, move = g.worldToLocal(palm(body, 'L')).sub(g.worldToLocal(hemAt()))
      small.holder.position.x += T.MathUtils.clamp(move.x, -.2, .2)
      small.holder.position.z += T.MathUtils.clamp(move.z, -.15, .15)
      small.holder.updateMatrixWorld(true)
      body.close('L', .8)
    },
  },
]

export function build(): T.Object3D {
  const g = new T.Group()
  g.name = 'constable-and-children'
  small = null
  cast(g, roles)
  return g
}
