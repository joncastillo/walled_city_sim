import * as T from 'three'
import { loadClinicCast, person, type Clothes, type Person, type PersonName } from '../../../../../../components/characters/people'
import { atEase, plant, stride, turnIn } from './people-pose'
import { carrierBag, schoolBag, walkingStick } from './people-props'
import { collar } from './people-collar'
import { shoulderStraps } from './people-straps'
import { openJacket, schoolShirt, shoes, shortSleeves, shorts } from './people-tailor'
import { groundShade } from './canvas-lorry-skins'

// Four pedestrians of the junction photograph on the city pavement: a man in a blue jacket in mid stride, a woman
// carrying her shopping, an old man with a stick and a boy in school uniform. Brief: ../plan.ts.
// Origin: the pavement; all four stand within x -3 to 3, z -1 to 0.5, clear of goods set out from the shops (+z).
// Who they were is not recorded: faces, clothes and what they carry are invented.
// Preview: ?preview=fable&object=people&view=front. The woman and the boy use the clinic cast (clinic.glb); if a
// host has not loaded it this file loads it and adds the two a moment later.
type Dress = (body: Person, holder: T.Group, heel: number) => void
type Walker = { name: string, who: PersonName, clothes: Clothes, x: number, z: number, turn: number, size?: number, dress: Dress }

const EAST = -Math.PI / 2, WEST = Math.PI / 2, TO_SHOPS = Math.PI
// A point given in the figure's own space (it faces -z, x to its right, metres), as a point in the world.
const spot = (body: Person, x: number, y: number, z: number) => body.model.localToWorld(new T.Vector3(x, y, z))

// Hang a thing from a hand so that it stays upright whatever the wrist is doing.
function hang(body: Person, side: 'L' | 'R', thing: T.Object3D) {
  const hand = body.bones[`hand${side}`]
  hand.updateWorldMatrix(true, false)
  thing.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert()).multiply(body.model.getWorldQuaternion(new T.Quaternion()))
  thing.position.set(0, -.085, 0)
  hand.add(thing)
}

const walkers: Walker[] = [
  {
    // A blue cotton working jacket worn open over a white vest, grey trousers, walking east at a working pace and
    // glancing at the road.
    name: 'man-blue-jacket', who: 'porter', clothes: { top: '#2c5a92', bottom: '#55565a' }, x: -1.9, z: -.25, turn: EAST + .06,
    dress(body, _holder, heel) {
      shoes(body, '#2a211b')
      openJacket(body, 1.33, .8, .9, '#55565a')
      stride(body, 'R', 1)
      body.bones.head.rotation.set(.02, .3, 0)
      plant(body, heel)
    },
  },
  {
    // Home from the market, going west: the full bag pulls her right shoulder down and that arm hangs still.
    name: 'woman-shopping-bag', who: 'patient', clothes: { top: '#c7b08e', bottom: '#2e2f36' }, x: .55, z: .2, turn: WEST - .08,
    dress(body, _holder, heel) {
      shoes(body, '#17161a')
      stride(body, 'L', .62)
      const b = body.bones
      b.torso.rotation.z = -.05; b.torso.rotation.y *= .5
      b.head.rotation.set(.06, -.2, 0)
      plant(body, heel)
      body.reach('R', spot(body, .25, .8, -.02))
      // Thumb forward and the wrist straight under the weight, the fingers hooked shut round the two handles.
      b.elbowR.rotation.y = turnIn('R')
      body.model.updateMatrixWorld(true)
      body.close('R', 1)
      hang(body, 'R', carrierBag())
    },
  },
  {
    // Stopped to look at a shop front, a little stooped, his weight shared with the stick.
    name: 'old-man-stick', who: 'elder', clothes: { top: '#8c8f80', bottom: '#3a3632' }, x: 2.25, z: -.1, turn: TO_SHOPS + .35,
    dress(body, holder, heel) {
      shoes(body, '#241d18')
      atEase(body, 'L')
      const b = body.bones
      b.torso.rotation.x = -.17; b.neck.rotation.x = .08; b.head.rotation.set(.04, -.25, 0)
      b.hipL.rotation.x += .07; b.kneeL.rotation.x -= .12; b.hipR.rotation.x += .1; b.kneeR.rotation.x -= .1
      plant(body, heel)
      // His palm lies on top of the crook, fingers wrapped over it; the stick's foot stands a short step ahead.
      const ahead = new T.Vector3(0, 0, -1).applyQuaternion(holder.getWorldQuaternion(new T.Quaternion()))
      body.reach('R', spot(body, .26, .87, -.2))
      b.armL.rotation.x = .06; b.elbowL.rotation.set(.22, turnIn('L'), 0)
      body.model.updateMatrixWorld(true)
      const crookTop = body.grip('R', ahead, new T.Vector3())
      body.close('R', .92); body.close('L', .35)
      // Built in the holder's space: foot on the ground, the shaft rising to just behind the hand, crook forward.
      const foot = holder.worldToLocal(spot(body, .28, 0, -.31)), top = holder.worldToLocal(crookTop).add(new T.Vector3(0, -.012, .052))
      const up = top.clone().sub(foot).normalize(), across = new T.Vector3().crossVectors(up, new T.Vector3(0, 0, 1)).normalize()
      const stick = walkingStick(top.distanceTo(foot))
      stick.position.copy(foot)
      stick.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across, up, new T.Vector3().crossVectors(across, up)))
      holder.add(stick)
    },
  },
  {
    // Nine or ten, on his way home from primary school: a short-sleeved white shirt with a collar and a badge on
    // the pocket, tucked into navy shorts, white socks, black shoes, a brown satchel on his back and one thumb
    // hooked in its strap.
    name: 'schoolboy', who: 'boy', clothes: { top: '#ebe8df', bottom: '#27314b' }, x: -.45, z: -.62, turn: EAST - .1, size: 1.14,
    dress(body, _holder, heel) {
      shoes(body, '#151517', .075)
      shorts(body, .37, .13, .062)
      shortSleeves(body, .62, .031, .022)
      schoolShirt(body, .6, .912, .1)
      collar(body, { y: .95, z: -.004, rx: .04, rz: .04, drop: .03, stand: .024, leaf: .03, point: .046, color: '#e6e3d9' })
      const b = body.bones, shoulder = body.model.worldToLocal(b.armL.getWorldPosition(new T.Vector3())).y
      const back = b.torso.worldToLocal(spot(body, 0, shoulder - .13, .078)), bag = schoolBag(.2, .24, .085)
      bag.position.copy(back)
      b.torso.add(bag)
      shoulderStraps(body, { half: .078, bagY: shoulder - .13, bagHigh: .24, bagZ: .078, low: shoulder - .14 })
      stride(body, 'L', .85)
      b.head.rotation.set(-.1, -.35, 0)
      // A six-year-old's proportions grown to ten: a slightly smaller head for the height.
      b.head.scale.setScalar(.96)
      plant(body, heel)
      // His left fist is closed round the strap on his chest, elbow down by his ribs (the hint is in the torso's
      // own frame: -x is his left, +z behind him).
      body.reach('L', spot(body, -.082, shoulder - .15, -.118), new T.Vector3(-.55, -1, .25))
      b.elbowL.rotation.y = turnIn('L')
      body.model.updateMatrixWorld(true)
      body.grip('L', new T.Vector3(.1, 1, .12).applyQuaternion(body.model.getWorldQuaternion(new T.Quaternion())), new T.Vector3())
      body.close('L', .9)
    },
  },
]

export function build(): T.Object3D {
  const g = new T.Group(), waiting: (() => void)[] = []
  g.name = 'people'
  let settled = false
  const add = (w: Walker) => {
    const body = person(w.who, w.clothes), holder = new T.Group()
    holder.name = w.name
    holder.add(body.model)
    holder.position.set(w.x, 0, w.z)
    holder.rotation.y = w.turn
    holder.scale.setScalar(w.size ?? 1)
    g.add(holder)
    // The soft shade a standing figure keeps at its feet.
    const shade = new T.Mesh(new T.PlaneGeometry(.8, .5).rotateX(-Math.PI / 2), groundShade())
    shade.position.y = .011
    holder.add(shade)
    // Poses reach for points in the world, so they are taken once the group stands in the scene.
    const settle = () => {
      holder.updateWorldMatrix(true, true)
      const heel = (body.bones.ankleL.getWorldPosition(new T.Vector3()).y - holder.getWorldPosition(new T.Vector3()).y) / holder.getWorldScale(new T.Vector3()).y
      w.dress(body, holder, heel)
      holder.updateMatrixWorld(true)
      body.update(0, .5)
    }
    if (settled) settle(); else waiting.push(settle)
  }
  const late: Walker[] = []
  for (const w of walkers) { try { add(w) } catch { late.push(w) } }
  // The clinic cast is not part of every host's loading: fetch it and add those figures when it arrives.
  if (late.length) loadClinicCast().then(() => late.forEach(add)).catch(error => console.warn('fable people: clinic cast missing', error))
  g.userData.settle = () => { if (settled) return; settled = true; waiting.forEach(run => run()) }
  return g
}
