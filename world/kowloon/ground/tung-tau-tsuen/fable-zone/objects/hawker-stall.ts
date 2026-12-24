import * as T from 'three'
import { groundShade } from './canvas-lorry-skins'
import { atEase } from './people-pose'
import { shoes, shorts } from './people-tailor'
import { cast, mouth, palm, hold, roll, settle, stick, TO_SHOPS, WEST, type Role } from './hawker-stall-cast'
import { ballShape, cart, LADLE, paperBag, POLE, POT, TOP, Z0 } from './hawker-stall-cart'
import { skins, type Skins } from './hawker-stall-paint'
import { umbrella } from './hawker-stall-umbrella'

// A cooked-food hawker's barrow at the kerb of Tung Tau Tsuen Road, open toward the shops (+z). Brief: ../plan.ts.
// Origin: the middle of the stall on the pavement. The cart, the hawker behind it and the boy at its east end
// stand within x -1 to 1, z -0.6 to 0.6; only the umbrella's cloth, two metres up, reaches further.
// Unlicensed barrows of fish balls and siu mai worked this pavement in the 1980s, but none is recorded at this
// spot: the cart, its name (Shun Kee), its card, the hawker and the boy are all invented.
// Preview: ?preview=fable&object=hawker-stall&view=front.

// Steam off the curry: a few soft sheets standing crossed over the pot. The material makes the vapour climb and
// waver and thins it toward the top (hawker-stall-paint.ts), so the sheets themselves stay where they are.
function steam(g: T.Group, s: Skins) {
  for (let i = 0; i < 5; i++) {
    const puff = new T.Mesh(new T.PlaneGeometry(.36 + (i % 2) * .08, .78), s.steam)
    puff.position.set(POT.x + (i % 2 ? .025 : -.025), POT.rim + .36, POT.z + (i > 1 ? .025 : -.02))
    puff.rotation.y = i * .63 + .3
    puff.renderOrder = 3
    g.add(puff)
  }
}

const roles = (s: Skins): Role[] => [
  {
    // An old man in a singlet who has stood behind this pot for years: he leans in to turn the fish balls with the
    // wire ladle, his other hand on the rail.
    name: 'hawker', who: 'elder', clothes: { top: '#e3dfd2', bottom: '#4a4d52', vest: 'trousers' }, x: .3, z: -.47, turn: TO_SHOPS + .08,
    pose(st) {
      const { body } = st, b = body.bones
      atEase(body, 'L')
      b.torso.rotation.x = -.2; b.neck.rotation.x = -.1; b.head.rotation.set(-.2, -.12, 0)
      settle(st)
      // The ladle hand hangs over the near side of the pot, elbow out to his right and low (the hint is in the
      // torso's own frame: +x is his right, +z behind him), thumb uppermost so the fist can wrap an upright handle.
      body.reach('R', st.from(POT.x - .13, POT.rim + .25, POT.z - .25), new T.Vector3(.75, -.6, .35))
      roll(body, 'R', 1)
      // The other hand lies palm down on the back rail.
      body.reach('L', st.from(.46, TOP + .075, Z0 - .0), new T.Vector3(-.5, -.5, .7))
      roll(body, 'L', 2)
      body.model.updateMatrixWorld(true)
      const ladle = st.from(...LADLE), grip = body.grip('R', ladle.clone().sub(palm(body, 'R')), new T.Vector3())
      body.close('R', .95); body.close('L', .3)
      // The ladle's wire runs up into a turned wooden handle, which runs on through the fist.
      const along = grip.clone().sub(ladle).normalize(), back = along.clone().multiplyScalar(.075).add(grip)
      stick(st, s.iron, grip.clone().addScaledVector(along, -.05), ladle, .003)
      stick(st, s.wood, back, grip.clone().addScaledVector(along, -.06), .0095, 8)
    },
  },
  {
    // A boy on his way home from school, a bag of fish balls in one hand and a stick of them at his mouth.
    name: 'boy-eating', who: 'boy', clothes: { top: '#c9b23e', bottom: '#39445c', rolled: true }, x: .82, z: .12, turn: WEST + .3, size: 1.14, shade: .8,
    pose(st) {
      const { body } = st, b = body.bones
      shoes(body, '#e6e2d8', .075)
      shorts(body, .37, .13, .062)
      atEase(body, 'R')
      b.torso.rotation.x = -.05; b.head.rotation.set(-.14, .1, 0)
      settle(st)
      body.model.updateMatrixWorld(true)
      const lips = mouth(body), m = body.model.worldToLocal(lips.clone())
      // The elbow hangs out to his right and low (the hint is in the torso's own frame), thumb uppermost.
      body.reach('R', st.at(m.x + .1, m.y - .12, m.z - .1), new T.Vector3(.6, -.8, .2))
      roll(body, 'R', 1)
      body.reach('L', st.at(-.1, m.y - .38, -.17))
      body.model.updateMatrixWorld(true)
      // His fist closes round the stick, which runs from it to his lips with two fish balls still on it.
      const hand = body.grip('R', lips.clone().sub(palm(body, 'R')), new T.Vector3())
      body.close('R', .95); body.close('L', .55)
      hold(body, 'L', paperBag(s), .07)
      const tip = lips.clone().lerp(hand, .03), rod = stick(st, s.wood, hand.clone().lerp(tip, -.25), tip, .0016, 4)
      for (const f of [.34, .44]) {
        const ball = new T.Mesh(ballShape(s), s.sheet)
        ball.scale.setScalar(.0155 / rod.scale.x)
        ball.position.y = (.5 - f) * (rod.geometry as T.CylinderGeometry).parameters.height
        rod.add(ball)
      }
    },
  },
]

export function build(): T.Object3D {
  const g = new T.Group(), s = skins()
  g.name = 'hawker-stall'
  cart(g, s)
  // The umbrella leans at its knuckle toward the road, where the afternoon sun comes from.
  const knuckle = new T.Group(), top = umbrella(s)
  knuckle.position.set(POLE.x, POLE.top - .62, POLE.z)
  knuckle.rotation.set(-.12, .2, .04)
  top.position.y = .62
  knuckle.add(top)
  g.add(knuckle)
  steam(g, s)
  // Shade and old grease on the slabs under the cart.
  const shade = new T.Mesh(new T.PlaneGeometry(2.1, 1.05).rotateX(-Math.PI / 2), groundShade())
  shade.position.set(-.2, .012, .05)
  g.add(shade)
  cast(g, roles(s))
  return g
}
