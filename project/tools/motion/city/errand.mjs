import { street, passage, elbow, mid, open } from './map.mjs'
import { walk, heading, distance, point, wrap } from './route.mjs'
import assert from 'node:assert/strict'

const far = street(20.9), clinic = street(15.2, mid + .09), corner = street(9)
const bikes = passage(5.48, -.09), pipe = [.23, 7.8], lane = [.04, 2.07]
const door = [1.24, .62], wait = [1.98, .88], keeper = [2.62, 1.93]
const watching = { lean: .032, head: -.13, turn: -.06 }
const listening = { lean: .064, turn: .11, head: .13 }

export function checkGround(name, spec) {
  let start = spec.from, length = 0
  for (const { at } of spec.keys) {
    const n = Math.max(1, Math.ceil(distance(start, at) / .025))
    for (let j = 0; j <= n; j++) {
      const [x, z] = point(start, at, j / n)
      assert.ok(open(x, z), name + ' blocked at ' + [x, z])
    }
    length += distance(start, at)
    start = at
  }
  return length
}

export function errand(add) {
  let last, body
  function go(action, cue, path, pace, end, arrive, look = 0) {
    const spec = walk(path, pace, { start: last?.[2], end, ready: body, arrive, look })
    if (last) assert.deepEqual(spec.from, last)
    last = spec.keys.at(-1).at
    body = arrive
    checkGround(action, spec)
    add('mei', action, cue, spec, 'street')
  }

  // South Street is turned relative to the alley. Keep the actual survey elbow.
  const west = heading(far, clinic), towardsBikes = heading(elbow, bikes)
  go('pass-clinic', 'Look past the basin for a gap.', [far, clinic], .85, west, { turn: .19, lean: .04 })
  go('street-elbow', 'Look into the darker passage.', [clinic, street(12.1), corner], .84, west + .2)
  go('round-elbow', 'Follow the bend past the boards.', [corner, elbow, passage(9), passage(8, -.1)], .86, towardsBikes)
  go('cycle-shop', 'Glance into the repair shop.', [passage(8, -.1), bikes], .72, towardsBikes, { turn: .24, head: .08 })
  go('pass-standpipe', 'Give the man and the water can room.', [bikes, passage(3.4), passage(1.56), [.8, 8], pipe],
    .78, -2.34, { turn: -.19, head: .09 })
  go('up-the-lane', 'Look ahead under the covered lane.', [pipe, [-.1, 6.77], [.08, 4.14], lane], .84, 2.99)
  go('ask-keung', 'Clear the jamb, face Keung and wait for the last reply.',
    [lane, [.2, 1.13], [.53, .72], door, wait], .55, heading(wait, keeper), watching, -.05)
  // A separate turn and step out gives her a chance to acknowledge the answer.
  go('leave-counter', 'Nod, step clear of the jars and look out.', [wait, [1.68, .66], door],
    .41, -1.57, { turn: -.15, lean: .05 })
  go('rejoin-lane', 'Yield at the doorway and turn towards the standpipe.',
    [door, [.63, .65], [.21, 1.06], [.14, 2.37]], .59, -.04)
  go('down-the-lane', 'Keep to the clear side of the fallen sheet.', [[.14, 2.37], [.1, 4.29], [.2, 6.89], pipe], .82, .84)
  go('return-bikes', 'Round the basket, check the repair shop entrance.',
    [pipe, [.84, 8.04], passage(1.6), passage(3.38), bikes], .76, wrap(towardsBikes + Math.PI))
  go('return-elbow', 'Watch the sacks beside the passage.', [bikes, passage(8, -.13), passage(9), elbow],
    .83, heading(elbow, corner), { turn: -.09, lean: .05 })
  go('return-street', 'Adapt to the wider street.', [elbow, corner, street(11.96, mid + .1)], .87, wrap(west + Math.PI))
  go('return-clinic', 'Check for anyone stepping out of the clinic.', [street(11.96, mid + .1), clinic],
    .72, wrap(west + Math.PI), { turn: -.24, lean: .06 })
  go('back-to-start', 'Slow down and settle at the original spot.', [clinic, street(17.4, mid + .14), far], .83,
    wrap(west + Math.PI))

  const counter = [2.95, 1.92], facing = heading(counter, wait)
  add('keung', 'greet-mei', 'Step along the counter and lower his gaze to Mei.',
    walk([keeper, counter], .33, { start: 2.85, end: facing, arrive: listening }), 'keeper')
  add('keung', 'mind-candle', 'Watch her leave, turn back to the wick.',
    walk([counter, keeper], .32, { start: facing, end: 2.85, ready: listening, arrive: { head: .19 } }), 'keeper')
}
