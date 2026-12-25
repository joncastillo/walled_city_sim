import * as T from 'three'
import { finishes } from './lot-1-paint'
import { atEase } from './people-pose'
import { shoes } from './people-tailor'
import { cast, EAST, greyHair, hold, mouth, palm, roll, settle, sit, stick, TO_ROAD, TO_SHOPS, WEST, type Role, type Stage } from './hawker-stall-cast'
import { bowl, duster, neckband, pail, spoon } from './shop-people-west-props'

// The people of lots 1 to 4: the dentist at his door, the cook at the noodle counter and two customers at the
// pavement table, the hardware man dusting his stock, the old woman at the tea urns and a man drinking a bowl.
// Brief: ../plan.ts. Origin: the west front corner of lot 1; lot n starts at x (n-1)*3.1; the wall is on z 0.
// Nobody is recorded in these shops (the shops themselves are invented): every figure, pose and thing held is
// invented. Places of counters, stools and urns are read from lot-1-shop.ts, lot-2-shop.ts, lot-3-shop.ts and
// lot-4-shop.ts; if those move, the numbers here must follow.
// Preview: ?preview=fable&object=shop-people-west&view=front.
const LOT = 3.1, L2 = LOT, L3 = LOT * 2, L4 = LOT * 3
const STOOL = .458

// Put a thing made about its own origin at a place given in the object's space.
function set(st: Stage, thing: T.Object3D, x: number, y: number, z: number, turn = 0) {
  thing.position.set(x, y, z); thing.rotation.y = turn
  st.add(thing)
  return thing
}
// Where the figure's mouth is, in its own space, for bringing a hand to it.
const lipsOf = (st: Stage) => st.body.model.worldToLocal(mouth(st.body))

const roles: Role[] = [
  {
    // The dentist has come out for air between patients: white coat, one hand on the folded gate, one in a pocket.
    name: 'dentist', who: 'surgeon', clothes: { top: '#efede6', bottom: '#3b3e45' }, x: 2.36, z: -.36, turn: TO_ROAD + .25,
    pose(st) {
      const { body } = st, b = body.bones
      shoes(body, '#2b2623')
      atEase(body, 'R')
      b.head.rotation.set(0, .3, 0)
      settle(st)
      // The gate's folded uprights stand at x 1.98 to 2.03 just proud of the wall (lot-1-shop.ts).
      body.reach('L', st.from(2.06, 1.14, -.05), new T.Vector3(-.2, -1, .3))
      b.armR.rotation.set(.05, 0, 0); b.elbowR.rotation.x = .2; roll(body, 'R', 1)
      roll(body, 'L', 1.9)
      body.close('L', .75); body.close('R', .35)
    },
  },
  {
    // The cook, in a white shirt with the sleeves rolled (the rig's singlet leaves this figure's collar standing
    // off an open throat), behind his counter, stirs the congee with the long ladle; his free hand is on the steel.
    name: 'cook', who: 'porter', clothes: { top: '#e9e6dc', bottom: '#3b3f46', rolled: true }, x: L2 + 2.2, y: .03, z: .72, turn: TO_ROAD + .12,
    pose(st) {
      const { body } = st, b = body.bones
      atEase(body, 'L')
      b.torso.rotation.x = -.14; b.head.rotation.set(-.2, .2, 0)
      const band = neckband(); band.position.set(0, -.02, -.005); b.neck.add(band)
      settle(st)
      // The ladle's handle ends at (2.08, 1.30, 0.29) in lot 2 (lot-2-shop.ts, counter).
      body.reach('L', st.from(L2 + 2.085, 1.33, .31), new T.Vector3(-.6, -.7, .4))
      body.reach('R', st.from(L2 + 2.66, .985, .36))
      roll(body, 'R', 2.1)
      body.grip('L', new T.Vector3(.17, .32, .1), new T.Vector3())
      body.close('L', .85); body.close('R', .15)
    },
  },
  {
    // A clerk on his break at the pavement table, bent over a bowl of congee, the spoon half way to his mouth.
    name: 'customer-congee', who: 'clerk', clothes: { top: '#73848f', bottom: '#33353a', rolled: true }, x: L2 + .666, z: -.03, turn: TO_ROAD - .06,
    pose(st) {
      const { body } = st, b = body.bones
      sit(st, STOOL)
      b.torso.rotation.x = -.3; b.neck.rotation.x = -.1; b.head.rotation.set(-.12, 0, 0)
      body.model.updateMatrixWorld(true)
      set(st, bowl('#e9e4d2'), L2 + .72, .7535, -.31)
      const m = lipsOf(st)
      body.reach('R', st.at(m.x + .1, m.y - .16, m.z - .1), new T.Vector3(1, -.5, 0).applyQuaternion(body.model.getWorldQuaternion(new T.Quaternion())))
      body.reach('L', st.from(L2 + .63, .815, -.3))
      roll(body, 'L', 1.2); roll(body, 'R', 1)
      body.close('L', .5)
      // The spoon lies from his fist toward his lips, its bowl leading; the fingers wrap its handle.
      const root = st.holder.parent!, lips = mouth(body)
      const hand = root.worldToLocal(body.grip('R', lips.clone().sub(palm(body, 'R')), new T.Vector3()))
      body.close('R', 1.5) // these two figures' fingers need more than the rig's 1 to shut on a thin handle
      const way = root.worldToLocal(lips).sub(hand).normalize()
      const s = spoon()
      s.scale.setScalar(.8)
      s.position.copy(hand).addScaledVector(way, .075)
      s.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), way.clone().negate())
      st.add(s)
    },
  },
  {
    // A woman from the flats upstairs with noodles: she holds the bowl steady and lifts a mouthful on chopsticks.
    name: 'customer-noodles', who: 'nurse', clothes: { top: '#9c5468', bottom: '#2f3138' }, x: L2 + 1.107, z: -.456, turn: WEST - .75,
    pose(st) {
      const { body } = st, b = body.bones
      shoes(body, '#2a2422')
      sit(st, STOOL, .04)
      b.torso.rotation.x = -.22; b.head.rotation.set(-.22, 0, 0)
      body.model.updateMatrixWorld(true)
      set(st, bowl('#d9c48a'), L2 + .87, .7535, -.63)
      body.reach('L', st.from(L2 + .8, .835, -.66))
      body.reach('R', st.from(L2 + .95, .99, -.56))
      roll(body, 'L', 1.2); roll(body, 'R', 1.2)
      body.close('L', .4)
      // Chopsticks run through her fist down to the noodles.
      const hand = body.grip('R', st.from(L2 + .87, .82, -.63).sub(palm(body, 'R')), new T.Vector3()), wood = finishes().plain
      body.close('R', 1.5)
      for (const d of [-.006, .006]) {
        const tip = st.from(L2 + .87, .82, -.63 + d), back = hand.clone().sub(tip).normalize().multiplyScalar(.07).add(hand)
        back.z += d * 2
        stick(st, wood, back, tip, .0025, 4).name = 'chopstick'
      }
    },
  },
  {
    // The hardware man keeps the dust of the road off his flasks and kettles; a new pail hangs from his other hand.
    name: 'hardware-keeper', who: 'barber', clothes: { top: '#7d8468', bottom: '#4a4640', rolled: true }, x: L3 + 1.74, z: -.52, turn: EAST + .3,
    pose(st) {
      const { body } = st, b = body.bones
      atEase(body, 'R')
      b.torso.rotation.x = -.12; b.head.rotation.set(-.2, -.15, 0)
      settle(st)
      body.reach('R', st.from(L3 + 2.05, 1.0, -.44))
      body.reach('L', st.at(-.25, .84, -.03))
      roll(body, 'R', 1.5); roll(body, 'L', 1)
      body.close('R', .85); body.close('L', .8)
      // The duster lies from his fist down to the flasks on the trestle (lot-3-shop.ts: flasks at x 2.12 to 2.5).
      // The wrist turns until the fingers wrap the cane, and the cane passes through the place the rig gives.
      const d = duster(), root = st.holder.parent!, aim = st.from(L3 + 2.38, .86, -.43)
      const fist = body.grip('R', aim.clone().sub(palm(body, 'R')), new T.Vector3())
      body.close('R', 1)
      d.position.copy(root.worldToLocal(fist))
      d.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), root.worldToLocal(aim).sub(d.position).normalize())
      st.add(d)
      hold(body, 'L', pail('#3f6a9a'), .09)
    },
  },
  {
    // The old woman of the tea counter, small and stooped, one hand on an urn's ring handle and a bowl in the other.
    name: 'tea-woman', who: 'patient', clothes: { top: '#56637a', bottom: '#2c2c30' }, x: L4 + 2.375, y: .06, z: .5, turn: TO_ROAD - .05, size: .95,
    pose(st) {
      const { body } = st, b = body.bones
      greyHair(body)
      shoes(body, '#1f1d1c')
      atEase(body, 'L')
      b.torso.rotation.x = -.1; b.neck.rotation.x = .04; b.head.rotation.set(-.04, -.15, 0)
      settle(st)
      // She looks out between the two urns. Urn 2 stands at (2.58, 0.93, 0.04) at 0.88 size; its west ring handle
      // is 0.16 out and 0.24 up.
      body.reach('R', st.from(L4 + 2.445, 1.17, .08))
      body.reach('L', st.at(-.15, 1.0, -.24))
      roll(body, 'R', 1.2); roll(body, 'L', .7)
      body.close('L', .5); body.close('R', .45)
      hold(body, 'L', bowl('#5a2f1c', .9), .1)
    },
  },
  {
    // A man on his way home sits at the counter and drinks his bowl of bitter tea in three swallows.
    name: 'tea-drinker', who: 'porter', clothes: { top: '#8d826c', bottom: '#3d3a36' }, x: L4 + 2.15, z: -.72, turn: TO_SHOPS + .6,
    pose(st) {
      const { body } = st, b = body.bones
      sit(st, .455, .12)
      b.torso.rotation.x = -.06; b.head.rotation.set(.12, 0, 0)
      const band = neckband(); band.position.set(0, -.02, -.005); b.neck.add(band)
      body.model.updateMatrixWorld(true)
      const m = lipsOf(st)
      body.reach('R', st.at(m.x + .06, m.y - .14, m.z - .03))
      const hip = body.model.worldToLocal(b.hipL.getWorldPosition(new T.Vector3()))
      body.reach('L', st.at(-.13, hip.y + .1, hip.z - .34))
      roll(body, 'L', 2); roll(body, 'R', .5)
      body.close('R', .5); body.close('L', .3)
      hold(body, 'R', bowl('#5a2f1c', .9), .1)
    },
  },
]

export function build(): T.Object3D {
  const g = new T.Group()
  g.name = 'shop-people-west'
  cast(g, roles)
  return g
}
