import * as T from 'three'
import { loadClinicCast, person, type Clothes, type Person, type PersonName } from '../../../../../../components/characters/people'
import { palmFan } from '../../../../../../components/characters/people/palm-fan'
import { groundShade } from './canvas-lorry-skins'
import { atEase, plant } from './people-pose'
import { carrierBag } from './people-props'
import { shoes } from './people-tailor'
import { hold, sit } from './shop-people-east-pose'
import { cape, comb, loupe, purse, riceOnPaper, scissors, scoop, screwdriver, shoppingBag, stool, watch } from './shop-people-east-props'

// The people of lots 5 to 8: a watch repairer at his bench, a resident at the stair gate, the rice shopkeeper
// filling the pan of his hanging balance while a customer waits, a barber cutting a seated man's hair, and the
// provisions shopkeeper on a stool outside his door. Brief: ../plan.ts.
// Origin: the west front corner of lot 5 on the pavement; each lot is 3.1 m wide, shops go back to +z.
// Nobody is recorded here: who they are, what they wear and what they hold is invented. Where they stand follows
// the lots' own fittings (lot-5-ground.ts, lot-6-shop.ts, lot-7-barber.ts, lot-8-store.ts).
// Preview: ?preview=fable&object=shop-people-east. Three figures use the clinic cast; if a host has not loaded it
// this file loads it and adds them a moment later.
const LOT = 3.1, L6 = LOT, L7 = LOT * 2, L8 = LOT * 3
// Fittings of the lots that hands and seats must meet, in this object's own coordinates.
const BENCH = { x: 2.2, z: .78, seat: .46, top: .82 }                    // lot 5: the kiosk stool and the bench behind it
const PICKET = { x: .674, z: .16 }                                        // lot 5: the leading picket of the stair gate
const PAN = { x: L6 + 2.37, y: 1.35, z: -.14 }                            // lot 6: the pan of the steelyard
const CHAIR = { x: L7 + 2.15, z: 1.62, floor: .09, seat: .65, rest: .3 }  // lot 7: second barber's chair, its footrest
const STOOL = { x: L8 + 1.98, z: -.92 }                                   // lot 8: a stool of this file's own, by the crates

type Stage = {
  body: Person, holder: T.Group, heel: number
  at: (x: number, y: number, z: number) => T.Vector3    // a point of this object, in the world
  way: (x: number, y: number, z: number) => T.Vector3   // a direction of this object, in the world
  own: (x: number, y: number, z: number) => T.Vector3   // a point in the figure's own space (it faces -z), in the world
}
type Role = { name: string, who: PersonName, clothes: Clothes, x: number, z: number, floor?: number, turn: number, shade?: [number, number], dress: (s: Stage) => void }

// The turn that makes a figure face along (dx, dz) on the ground.
const facing = (dx: number, dz: number) => Math.atan2(-dx, -dz)
// Hang a bag from a hand so that it stays upright whatever the wrist is doing.
function hang(s: Stage, side: 'L' | 'R', thing: T.Object3D) { hold(s.body, side, thing, s.way(0, 1, 0), s.way(0, 0, 1), [0, 0, 0]) }

const roles: Role[] = [
  {
    // Lot 5. An old man on the kiosk stool with his back to the street, bent close over a watch on the bench mat:
    // loupe in his right eye, the case in his left fingers, a screwdriver in his right.
    name: 'watch-repairer', who: 'elder', clothes: { top: '#b9bbb0', bottom: '#3b3833' }, x: BENCH.x, z: BENCH.z, turn: facing(0, 1), shade: [.6, .6],
    dress(s) {
      const { body } = s, b = body.bones
      shoes(body, '#2a221c')
      sit(body, BENCH.seat + .09, 0, s.heel, .2, -.2)
      b.torso.rotation.x = -.42; b.neck.rotation.x = -.2; b.head.rotation.set(-.3, .06, 0)
      body.model.updateMatrixWorld(true)
      body.reach('L', s.at(BENCH.x + .07, BENCH.top + .07, BENCH.z + .38), s.way(.6, -.5, -.4)); body.reach('R', s.at(BENCH.x - .09, BENCH.top + .1, BENCH.z + .37), s.way(-.6, -.5, -.4))
      body.model.updateMatrixWorld(true)
      body.close('L', .6); body.close('R', .75)
      hold(body, 'L', watch(), s.way(0, 1, 0), s.way(0, 0, 1), [0, -.02, 0]); hold(body, 'R', screwdriver(), s.way(.35, 1, -.2), s.way(0, 0, 1), [0, -.015, 0])
      const glass = loupe(); glass.position.set(.033, .052, -.088); b.head.add(glass)
    },
  },
  {
    // Lot 5. A woman home from the market, stopped on the pavement at the stair: her left hand draws the folding
    // gate back by its leading picket, the shopping hangs from her right.
    name: 'resident-at-gate', who: 'patient', clothes: { top: '#7f95a4', bottom: '#34343b' }, x: .5, z: -.34, turn: facing(.16, 1),
    dress(s) {
      const { body } = s, b = body.bones
      shoes(body, '#1c1a1c')
      atEase(body, 'R')
      b.torso.rotation.x = -.06; b.torso.rotation.y = .1; b.head.rotation.set(-.14, .28, 0)
      plant(body, s.heel)
      body.reach('L', s.at(PICKET.x - .012, 1.16, PICKET.z - .035))
      body.reach('R', s.own(.23, .74, .03), s.own(.3, -.2, 1).sub(s.own(0, 0, 0)))
      body.model.updateMatrixWorld(true)
      body.grip('L', s.way(0, 1, 0), new T.Vector3())
      body.close('L', .8); body.close('R', .85)
      hang(s, 'R', carrierBag())
    },
  },
  {
    // Lot 6. The rice shopkeeper in a singlet, out on the pavement before his oil tins: he steadies the pan of the
    // steelyard with his right hand and pours the last of a scoop into it with his left, eyes up on the beam.
    name: 'rice-shopkeeper', who: 'porter', clothes: { top: '#d9d6cc', bottom: '#4a463f', vest: 'trousers', ownSkin: true }, x: L6 + 2.58, z: -.71, turn: facing(-.2, 1),
    dress(s) {
      const { body } = s, b = body.bones
      atEase(body, 'L')
      b.torso.rotation.x = -.26; b.neck.rotation.x = .14; b.head.rotation.set(.24, .1, 0)
      plant(body, s.heel)
      body.reach('R', s.at(PAN.x - .16, PAN.y + .07, PAN.z - .08), s.way(-.5, -1, -.3)); body.reach('L', s.at(PAN.x + .15, PAN.y + .17, PAN.z - .07), s.way(.8, -1, -.2))
      body.model.updateMatrixWorld(true)
      body.close('R', .55); body.close('L', .85)
      hold(body, 'L', scoop(), s.way(-.2, .8, .5), s.way(.5, .55, -.6))
    },
  },
  {
    // Lot 6. His customer, a housewife with her shopping bag, purse ready in her right hand, watching the beam too.
    name: 'rice-customer', who: 'nurse', clothes: { top: '#b4687a', bottom: '#2f3138' }, x: L6 + 1.9, z: -.9, turn: facing(.5, .8),
    dress(s) {
      const { body } = s, b = body.bones
      shoes(body, '#2a2422')
      atEase(body, 'R')
      b.torso.rotation.x = -.02; b.head.rotation.set(.14, -.06, 0)
      plant(body, s.heel)
      body.reach('L', s.own(-.26, .84, 0)); body.reach('R', s.own(.13, 1.02, -.2), s.way(0, -1, 0).add(s.own(1, 0, 0).sub(s.own(0, 0, 0)).multiplyScalar(.5)))
      body.model.updateMatrixWorld(true)
      body.close('L', .85); body.close('R', .7)
      hang(s, 'L', shoppingBag())
      hold(body, 'R', purse(), s.way(0, 1, 0), s.own(0, 0, 1).sub(s.own(0, 0, 0)), [0, -.01, 0])
    },
  },
  {
    // Lot 7. The man in the second chair, caped to the neck, feet on the rest, chin down while his neck is done.
    name: 'barber-customer', who: 'surgeon', clothes: { top: '#d9d6cc', bottom: '#3a3c44' }, x: CHAIR.x, z: CHAIR.z - .05, floor: CHAIR.floor, turn: facing(0, 1), shade: [.01, .01],
    dress(s) {
      const { body, holder } = s, b = body.bones
      shoes(body, '#201a16')
      const hip = CHAIR.seat - CHAIR.floor + .09
      sit(body, hip, CHAIR.rest - CHAIR.floor, s.heel, .1, .3)
      b.torso.rotation.x = .07; b.neck.rotation.x = -.1; b.head.rotation.set(-.14, 0, 0)
      // Hands folded in his lap, under the cloth.
      body.model.updateMatrixWorld(true)
      body.reach('L', s.own(-.05, hip + .12, -.2), s.own(-.3, -1, .4).sub(s.own(0, 0, 0))); body.reach('R', s.own(.05, hip + .14, -.22), s.own(.3, -1, .4).sub(s.own(0, 0, 0)))
      body.model.updateMatrixWorld(true)
      holder.add(cape(hip + b.neck.getWorldPosition(new T.Vector3()).y - b.hips.getWorldPosition(new T.Vector3()).y - .005))
    },
  },
  {
    // Lot 7. The barber in his white jacket at the man's left shoulder: comb lifting the hair in his left hand,
    // scissors closing over it in his right.
    name: 'barber', who: 'barber', clothes: { top: '#e2e0d6', bottom: '#33343a' }, x: CHAIR.x - .56, z: CHAIR.z - .14, floor: CHAIR.floor, turn: facing(1, .28), shade: [.01, .01],
    dress(s) {
      const { body } = s, b = body.bones
      shoes(body, '#17161a')
      atEase(body, 'R')
      b.torso.rotation.x = -.1; b.neck.rotation.x = -.12; b.head.rotation.set(-.2, -.05, 0)
      plant(body, s.heel)
      const crown = CHAIR.seat + .09 + .74
      body.reach('L', s.at(CHAIR.x - .2, crown - .03, CHAIR.z - .17), s.way(-.3, -1, -.6)); body.reach('R', s.at(CHAIR.x - .19, crown + .03, CHAIR.z + .0), s.way(-.3, -1, .6))
      body.model.updateMatrixWorld(true)
      // The fist closes on the comb's spine; thumb and fingers close through the scissors' rings.
      body.close('L', .92); body.close('R', .88)
      hold(body, 'L', comb(), s.way(1, .15, .1), s.way(0, -1, 0), [0, .035, -.012]); hold(body, 'R', scissors(), s.way(1, .1, -.35), s.way(0, 1, .2), [0, .03, -.02])
    },
  },
  {
    // Lot 8. The provisions shopkeeper in singlet and shorts on a stool by his drink crates, facing up the
    // pavement with an eye on the road: one hand on his knee, a palm-leaf fan in the other.
    name: 'provisions-shopkeeper', who: 'clerk', clothes: { top: '#dcd9cf', bottom: '#565a4e', vest: 'shorts', ownSkin: true }, x: STOOL.x, z: STOOL.z, turn: facing(-1, -.3), shade: [.75, .7],
    dress(s) {
      const { body, holder } = s, b = body.bones
      holder.add(stool())
      sit(body, .42 + .09, 0, s.heel, .26, .12)
      b.torso.rotation.x = -.16; b.neck.rotation.x = .06; b.head.rotation.set(.04, -.5, 0)
      body.model.updateMatrixWorld(true)
      body.reach('L', s.own(-.2, .57, -.32)); body.reach('R', s.own(.2, .86, -.3), s.own(.6, -.6, .2).sub(s.own(0, 0, 0)))
      body.model.updateMatrixWorld(true)
      body.close('L', .35); body.close('R', .8)
      hold(body, 'R', palmFan(), s.own(-.25, 1, -.15).sub(s.own(0, 0, 0)), s.own(-.3, 0, -1).sub(s.own(0, 0, 0)), [0, .02, 0])
    },
  },
]

export function build(): T.Object3D {
  const g = new T.Group(), waiting: (() => void)[] = []
  g.name = 'shop-people-east'
  let settled = false
  // The rice he is weighing lies in the pan of lot 6's steelyard.
  const rice = riceOnPaper()
  rice.position.set(PAN.x, PAN.y + .004, PAN.z)
  g.add(rice)
  const add = (role: Role) => {
    const body = person(role.who, role.clothes), holder = new T.Group()
    holder.name = role.name
    holder.add(body.model)
    holder.position.set(role.x, role.floor ?? 0, role.z)
    holder.rotation.y = role.turn
    g.add(holder)
    // The soft shade a figure keeps at its feet.
    const [w, d] = role.shade ?? [.8, .5], shade = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), groundShade())
    shade.position.y = .011
    holder.add(shade)
    // Poses reach for points in the world, so they are taken once the group stands in the scene.
    const settle = () => {
      holder.updateWorldMatrix(true, true)
      const turn = g.getWorldQuaternion(new T.Quaternion())
      const heel = body.bones.ankleL.getWorldPosition(new T.Vector3()).y - holder.getWorldPosition(new T.Vector3()).y
      role.dress({
        body, holder, heel,
        at: (x, y, z) => g.localToWorld(new T.Vector3(x, y, z)),
        way: (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(turn),
        own: (x, y, z) => body.model.localToWorld(new T.Vector3(x, y, z)),
      })
      holder.updateMatrixWorld(true)
      body.update(0, .5)
    }
    if (settled) settle(); else waiting.push(settle)
  }
  const late: Role[] = []
  for (const role of roles) { try { add(role) } catch { late.push(role) } }
  // The clinic cast is not part of every host's loading: fetch it and add those figures when it arrives.
  if (late.length) loadClinicCast().then(() => late.forEach(add)).catch(error => console.warn('fable shop people: clinic cast missing', error))
  g.userData.settle = () => { if (settled) return; settled = true; waiting.forEach(run => run()) }
  return g
}
