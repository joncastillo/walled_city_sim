import { readFileSync } from 'node:fs'
import { bench, business, tend } from './act.mjs'
import { heading, walk } from './route.mjs'

function workshop(add) {
  // Use the same stations as noodle-takes.py and mechanic-takes.py.
  const maker = [.26, -2], edge = [.08, -1.12], child = [.15, -1.6]
  const stack = [-1.02, -3.55], gap = [-.55, -3], give = [-.21, -2.5]
  const work = heading(maker, [.72, -2.1]), rim = heading(edge, [.6, -1.4])
  const look = { lean: .25, head: .23, crouch: .115 }
  const offer = { lean: .13, head: .16 }
  add('noodle-maker', 'bend-to-child', 'Finish the parcel before stepping round the table.',
    walk([maker, [.15, -1.7], [.1, -1.5]], .36, { start: work, end: heading(maker, edge), arrive: look }), 'noodle')
  add('noodle-maker', 'back-to-dough', 'Let the child take the dough before turning away.',
    walk([[.1, -1.5], [.16, -1.79], maker], .41, { start: heading(maker, edge), end: work, ready: look }), 'noodle')
  add('noodle-helper', 'bring-nests', 'Clear the carton stack while keeping the tray level.',
    walk([stack, gap, give], .51, { start: -1.57, end: heading(give, maker), lean: .035, arrive: offer }), 'noodle')
  add('noodle-helper', 'take-parcels', 'Turn with the parcels and go back to the trough.',
    walk([give, gap, stack], .48, { start: heading(give, maker), end: -1.57, ready: offer, look: .11 }), 'noodle')
  const ask = { lean: .05, head: -.26 }
  add('noodle-child', 'seek-sleeve', 'Look up at the maker before tugging the sleeve.',
    walk([edge, [.08, -1.34], child], .32, { start: rim, end: heading(child, maker), arrive: ask }), 'noodle')
  add('noodle-child', 'return-to-rim', 'Release the sleeve and look back at the dough.',
    walk([child, [.014, -1.27], edge], .34, { start: heading(child, maker), end: rim, ready: ask }), 'noodle')

  const wheel = [.4, 2.66], crank = [.02, 2.68], counter = [-.58, 2.38]
  const a = heading(wheel, [.52, 2.12]), b = heading(crank, [.12, 2.12]), c = heading(counter, [-1.1, 2.3])
  add('cycle-mechanic', 'test-crank', 'Look from the tyre to the chain before testing the crank.',
    walk([wheel, crank], .36, { start: a, end: b, arrive: look }), 'cycle')
  add('cycle-mechanic', 'fetch-spanner', 'Stand up and turn to the spanner on the counter.',
    walk([crank, counter], .48, { start: b, end: c, ready: look, arrive: offer }), 'cycle')
  add('cycle-mechanic', 'refit-wheel', 'Clear the pedals before bending back over the wheel.',
    walk([counter, crank, wheel], .52, { start: c, end: a, ready: offer, arrive: look }), 'cycle')
}

function salon(add) {
  const path = new URL('../../../world/kowloon/shops/barber/salon-places.json', import.meta.url)
  const { stations, routes } = JSON.parse(readFileSync(path, 'utf8'))
  const take = (from, to, name, cue, pace, gaze) => {
    const a = stations[from], b = stations[to]
    const face = station => Math.atan2(...station.face)
    add('salon-barber', name, cue, walk([a.at, ...routes[from + '-' + to].via, b.at], pace, {
      start: face(a), end: face(b), look: gaze, lean: .048
    }), 'salon')
  }
  take('home', 'behind', 'check-both-sides', 'Step behind the chair and check the cut in the mirror.', .47, -.15)
  take('behind', 'home', 'return-to-temple', 'Move back to the temple with scissors lowered.', .43, .13)
  bench(add, 'salon-customer', 1.03, -1, 'tip-forward', 'check-mirror',
    'Incline the head for the nape trim.', 'Look at the mirror when the scissors are clear.', 'chair')
  bench(add, 'north-salon-customer', 1.21, -1, 'turn-ear', 'settle',
    'Turn the ear towards the barber.', 'Face the mirror before the next cut.', 'chair')
  tend(add, 'north-salon-barber', 1.14, 1, 'inspect-edge', 'square-up',
    'Lean to examine the line above the ear.', 'Check the two sides from behind.', .024)
}

function packing(add) {
  bench(add, 'wrapping-girl', .83, 1, 'roll-candy', 'notice-visitor',
    'Watch the paper meet over the sweet.', 'Check the passage after releasing the twist.')
  bench(add, 'wrapping-woman', 1.23, -1, 'fold-corners', 'check-basket',
    'Lean towards the loose corners.', 'Check the basket before picking up another sweet.')
  bench(add, 'packing-woman-a', .95, 1, 'close-carton', 'talk',
    'Follow the card as it folds.', 'Glance across the row at the second packer.')
  bench(add, 'packing-woman-b', 1.13, -1, 'fill-tray', 'answer',
    'Check the tray fill.', 'Turn towards the first packer before replying.')
  tend(add, 'packing-sack-man', 1.46, -1, 'load-legs', 'lift-sack',
    'Flex the knees before taking the weight.', 'Stand steadily before turning towards the crate.', .175)
  tend(add, 'packing-ladder-young', .97, -1, 'offer-slip', 'wait',
    'Tip towards the older man with the slip.', 'Wait for the receipt to change hands.', .018)
  tend(add, 'packing-ladder-elder', 1.32, 1, 'read-slip', 'accept',
    'Bring the eyes down to the delivery slip.', 'Look back at the younger man.', .013)
  bench(add, 'passage-back-worker', 1.21, 1, 'sort', 'listen', 'Check the loose goods.', 'Listen for a call from the passage.')
  bench(add, 'passage-table-woman', 1.26, -1, 'take-card', 'stack', 'Lean to the tray.', 'Turn to the stack before reaching.')
}

export function shops(add) {
  workshop(add)
  salon(add)
  packing(add)
  bench(add, 'mei-mum', 1.37, 1, 'read-column', 'notice-mei', 'Follow the text down the page.', 'Look up at Mei, then find the line.')
  business(add, 'mei-mum', 'stand', 1.39, [.06, .05, 0], [
    ['check-shelf', 'Bend through the knees once the door is clear.', [.26, .27, .08, .115]],
    ['close-door', 'Withdraw from the shelf before swinging the door shut.', [.06, .05, 0], [.135, .12, -.14, .035]]
  ])
  tend(add, 'butcher-chopper', .84, -1, 'set-weight', 'reset', 'Look at the block before the cut.', 'Ease off after the blade lands.', .063)
  tend(add, 'butcher-trimmer', 1.19, 1, 'inspect', 'shift', 'Follow the knife edge closely.', 'Check the pile beside the board.', .021)
  tend(add, 'alley-washer', 1.26, -1, 'scrub', 'wring', 'Lean into the basin.', 'Ease up as the cloth comes out.', .076)
  tend(add, 'lane-back-workshop-worker', 1.23, 1, 'inspect-part', 'test',
    'Peer at the bench.', 'Straighten and look for the next tool.', .037)
  tend(add, 'lane-water-man', 1.55, 1, 'check-fill', 'take-weight',
    'Bend to check the water level.', 'Raise the can with the knees before looking out.', .152)
  bench(add, 'tobacco-child', .88, -1, 'look-down', 'look-up',
    'Look at the work in front.', 'Turn towards the passing feet and settle again.')
  tend(add, 'wahsing-keeper', 1.32, -1, 'check-counter', 'greet', 'Look down at the goods.', 'Turn to the door to greet a visitor.')
}
