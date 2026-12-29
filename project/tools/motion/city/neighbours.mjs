import { walk, heading, wrap, point } from './route.mjs'
import { checkGround } from './errand.mjs'
import { passage, street, elbow } from './map.mjs'
import { business } from './act.mjs'

function roof(add) {
  // Same ellipse and relative phases as upper/roof-play.ts. The two children
  // slow together. Their waves remain under the hand solver's control.
  const orbit = a => [1.3 * Math.cos(a), .9 * Math.sin(a)]
  const tangent = a => Math.atan2(-1.3 * Math.sin(a), .9 * Math.cos(a))
  for (const [id, phase, pace] of [['tall', 0, .88], ['small', -.85, .82]]) {
    const name = 'home-roof-child-' + id
    const path = Array.from({ length: 13 }, (_, i) => orbit(phase + Math.PI * i / 6))
    const face = heading(path[6], [-2.5, 1.55])
    const rest = { lean: .033, head: -.13, turn: -.07 }
    add(name, 'spot-visitor', 'Slow round the bend and turn to the visitor.',
      walk(path.slice(0, 7), pace, { start: tangent(phase), end: face, arrive: rest, lean: .084 }), 'roof')
    add(name, 'resume-play', 'Lower the waving hand and follow the other child.',
      walk(path.slice(6), pace, { start: face, end: tangent(phase), ready: rest, lean: .072 }), 'roof')
  }
}

// Another possible walk for the young man with his hands behind his back.
// Leave space at the counter and ask about the shop before retracing the route.
function visitor(add) {
  const origin = street(11.65), turn = passage(8.4, -.08), bicycles = passage(4.8, -.07)
  const pipe = [.19, 7.69], cover = [-.15, 4.1], door = [.41, .68], counter = [1.93, .79]
  const home = heading(origin, street(9)), shop = heading(counter, [2.62, 1.93])
  let start = home, from = origin
  function go(action, cue, targets, speed, end, look) {
    const spec = walk([from, ...targets], speed, { start, end, look, lean: .043 })
    checkGround(action, spec)
    add('passage-walker', action, cue, spec, 'street')
    from = targets.at(-1)
    start = end
  }

  go('enter-passage', 'Look into the passage before rounding the corner.', [street(9), elbow], .67, heading(elbow, turn), .09)
  go('past-bicycles', 'Glance into the repair shop.', [turn, bicycles], .75, heading(turn, bicycles), .12)
  go('water-queue', 'Pass the man filling his can.', [passage(2.6), passage(1.66), [.76, 8.03], pipe], .64, -2.5, -.085)
  go('under-cover', 'Look ahead along the dark lane.', [[-.05, 6.45], cover], .71, -3.1, -.06)
  go('find-shop', 'Read the shop front from the lane.', [[-.08, 1.65], [.1, .92], door], .62, 1.65, -.12)
  go('approach-counter', 'Leave room for the shopkeeper to reach the shelves.', [[1.28, .62], counter], .47, shop, .04)
  // Full stop. This nod can be delayed until the keeper has finished his work.
  const at = [...counter, shop].map(n => +n.toFixed(6))
  add('passage-walker', 'acknowledge', 'Incline the head, listen and nod in reply.', {
    from: at, keys: [
      { at, seconds: .83, body: { turn: -.09, head: .14, lean: .11 } },
      { at, seconds: 1.14, body: { turn: .06, head: -.055, lean: .055 } },
      { at, seconds: .75, body: { turn: .03, head: .095, lean: .078 } },
      { at, seconds: .9, body: { head: 0, lean: .043 } }
    ]
  }, 'fixed')
  go('depart', 'Release the counter space before turning out.', [[1.58, .65], [1.18, .64], door], .44, -1.56, -.07)
  go('walk-south', 'Look back out into the lane.', [[.02, 1.27], [.14, 2.4], cover], .6, 0, -.12)
  go('pass-water', 'Watch the standpipe corner.', [point(cover, pipe, .5), pipe], .69, .81, .11)
  go('round-stack', 'Leave space for the baskets at the junction.',
    [[.8, 8], passage(1.67), passage(3.31), bicycles], .68, heading(bicycles, turn), .06)
  go('back-to-bend', 'Stay clear of the piles on the passage floor.',
    [turn, passage(9), elbow], .79, heading(elbow, street(9)), -.05)
  go('back-to-street', 'Let the hands fall free at the street.', [street(9), origin], .7, wrap(home + Math.PI), -.12)
  business(add, 'keung', 'fixed', 1.08, [.053, .053, 0], [
    ['notice-customer', 'Meet the gaze of the visitor at the counter.', [.066, -.04, .27]],
    ['answer-customer', 'Acknowledge the question, then return to the stock.', [.053, .053, 0], [.085, .14, .22]]
  ])
}

export function neighbours(add) {
  roof(add)
  visitor(add)
}
