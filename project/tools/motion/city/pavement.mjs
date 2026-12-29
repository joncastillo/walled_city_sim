import { bench, business, tend } from './act.mjs'
import { walk } from './route.mjs'

// These takes are in a clear test strip. +Z follows the person's travel, not
// the street compass. The origin is the stop, where the scene places them.
// Only the director may move the feet after checking traffic and neighbours.
export function pass(add, actor, pace, side, glance, approach, pause, depart, length = 2.1, lean = .052) {
  const stop = { lean, head: glance, turn: .24 * Math.sign(side) }
  const first = [[side, -length], [side * .81, -length * .47], [0, 0]]
  const next = [[0, 0], [-side * .36, .57], [-side, length * .92]]
  add(actor, approach, pause, walk(first, pace, { end: 0, arrive: stop, look: -.08 * Math.sign(side), lean }), 'strip')
  add(actor, 'continue', depart, walk(next, pace * .93, { start: 0, ready: stop, end: 0, lean }), 'strip')
}

export function notice(add, actor, dur, side, high, cue, back) {
  const rest = [.042, .028, 0]
  business(add, actor, 'fixed', dur, rest, [
    ['notice', cue, [.071, high, side], [.046, high * .85, side * .35]],
    ['settle', back, rest, [.05, high * .42, -.13 * side], 1.13]
  ])
}

export function pavement(add) {
  const watch = (id, ...args) => notice(add, 'street-front-' + id, ...args)
  const past = (id, ...args) => pass(add, 'street-front-' + id, ...args)
  const work = (id, ...args) => tend(add, 'street-front-' + id, ...args)
  watch('a1', 1.1, -.28, .29, 'Check the bag at the railing.', 'Look back towards the road.')
  watch('a2', 1.26, .41, -.07, 'Watch an approaching vehicle.', 'Settle back by the junction.')
  past('a3', .78, .25, .04, 'yield', 'Wait for a gap at the railing.', 'Step past the first pair.')
  past('a4', .81, -.21, -.06, 'catch-up', 'Stop just behind the first walker.', 'Follow through the gap.')
  past('a5', .74, .31, .21, 'check-bag', 'Check the red bag before the kerb.', 'Keep the bag on the inside.', 1.82)
  watch('a6', .92, -.33, -.13, 'Turn towards the junction.', 'Face the pavement again.')

  watch('b1', 1.07, .32, .17, 'Look down the pavement at the child.', 'Look up at the rest of the group.')
  past('b2', .7, .25, .07, 'give-way', 'Let the group come by.', 'Step into the gap behind it.', 2.43)
  past('b3', .89, -.26, .12, 'avoid-sack', 'Look down before rounding the sacks.', 'Take a wider step clear of the pile.')
  past('b4', .86, .16, -.08, 'meet-group', 'Pause for the people coming the other way.', 'Head towards the road.')
  // The child and adult cover equal ground in the same time, with shorter steps on the smaller rig.
  past('b5', .68, .17, -.25, 'find-adult', 'Look up at the adult before stopping.', 'Wait for the adult to set off.', 1.71)
  past('b6', .68, .15, .26, 'wait-for-child', 'Look down to check the child is close.', 'Lead the child past the sacks.', 1.71)
  past('b7', .54, -.13, .16, 'watch-step', 'Check the uneven paving.', 'Clear the crowd at an easy pace.', 1.75, .084)
  past('b8', .77, .29, .015, 'avoid-cart', 'Look around the cart.', 'Take the open side of the pavement.', 2.84)
  watch('b9', 1.14, -.27, .24, 'Inspect the nearest sack.', 'Look for the man beside it.')
  watch('b10', 1.16, .39, .03, 'Check the route for the loaded cart.', 'Turn to the woman by the sacks.')
  work('b11', 1.24, -1, 'brace', 'rest', 'Load the handles with the knees flexed.', 'Ease the pull as the cart stops.', .095)
  watch('b12', .98, .35, .22, 'Check the cans on the cart.', 'Give the handler a nod.')
  bench(add, 'street-front-b13', 1.51, -1, 'rest', 'look-past', 'Rest forward on the perch.', 'Look past the moving cart.')

  past('c1', .73, -.27, .095, 'steady-bag', 'Wait for the can carrier.', 'Step past without swinging the bag into him.')
  watch('c2', 1.15, -.31, .08, 'Look along the kerb.', 'Follow the passing pair.')
  past('c3', .8, .12, .085, 'approach-truck', 'Notice the sack truck ahead.', 'Walk beside the truck.', 2.42)
  work('c4', 1.29, 1, 'tip-truck', 'balance', 'Take up the weight on the handles.', 'Let the wheels take the load.', .082)
  past('c5', .76, -.25, .16, 'step-aside', 'Check the basin stand.', 'Pass behind the pair in white.', 1.94)
  watch('c6', 1.38, .25, .21, 'Look down at the red basin.', 'Look back to the person serving.')
  work('c7', 1.06, -1, 'select', 'serve', 'Lean towards the goods.', 'Face the customer before handing them over.', .027)
  watch('c8', 1.04, .36, -.085, 'Look towards the awning.', 'Return attention to the stall.')

  watch('d2', .94, -.32, .2, 'Check the striped bag.', 'Look at the seller.')
  past('d3', .72, .26, .11, 'browse', 'Pause to look at the stall.', 'Continue along the frontage.', 1.92)
  past('d4', .83, -.19, .075, 'queue', 'Slow behind the customer in front.', 'Take the next place in line.', 1.45)
  work('d5', 1.36, -1, 'check-order', 'offer', 'Check the order on the stand.', 'Straighten before passing the parcel.', .034)
  watch('e1', 1.02, .29, -.17, 'Look up at the awning.', 'Check the room under it.')
  watch('e2', 1.31, -.37, .075, 'Watch the customers approach.', 'Face the stall again.')
  past('e3', .71, -.23, .14, 'pass-post', 'Keep the bag close at the post.', 'Let the bag settle clear of the post.', 2.32)
  past('e4', .6, .29, .1, 'turn-in', 'Make room for the striped shirt.', 'Continue under the awning.', 1.84, .082)
  watch('e5', 1.09, .22, .12, 'Look at the person under the awning.', 'Watch for a gap to the west.')

  bench(add, 'street-man-squatting', 1.12, 1, 'lean', 'look-up', 'Lean over the knees.', 'Look up at the kerb.', 'fixed')
  notice(add, 'street-man-at-shop', 1.08, .35, -.11, 'Read the shop board.', 'Look into the doorway.')
  pass(add, 'street-man-white-shirt', .82, .18, .13, 'wait-at-kerb', 'Check the kerb.', 'Step along the pavement.', 2.8)
  pass(add, 'street-walker-red-bag', .7, -.22, .17, 'avoid-rail', 'Check the gap by the railing.', 'Keep the bag inside.', 2.6)
  pass(add, 'street-raised-arm-walker', .84, .21, -.11, 'greet', 'Acknowledge a familiar face.', 'Lower the arm and walk on.', 2.57)
}
