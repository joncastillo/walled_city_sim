import { bench, business, tend } from './act.mjs'
import { notice, pass } from './pavement.mjs'

function customers(add) {
  const shopper = (id, ...args) => pass(add, 'market-' + id, ...args)
  shopper('food-carrier', .53, -.17, .14, 'steady', 'Stop without tipping the food.', 'Take a short first step under load.', 2.07, .105)
  shopper('man-office', .88, .22, -.14, 'read-sign', 'Look up to find the office.', 'Continue past the door with the bag.', 3.71)
  shopper('shopper-woman-a', .69, .21, .2, 'compare', 'Compare the two trays.', 'Carry the bag to the next stall.', 2.46)
  shopper('man-hands-back', .51, -.11, .065, 'browse', 'Slow to study the produce.', 'Keep the hands clasped behind.', 2.73, .08)
  shopper('shopper-woman-b', .75, -.23, .13, 'wait', 'Let the reaching shopper go first.', 'Move into the space.', 1.44)
  shopper('carrier', .56, .14, .12, 'check-load', 'Shift under the sack.', 'Give the carrier on the left room.', 3.44, .12)
  shopper('shopper-man-bag', .79, -.24, .215, 'keep-close', 'Draw the bag clear of the legs.', 'Round the baskets.', 2.55)
  shopper('shopper-hat', .66, .31, -.12, 'look-up', 'Read the price above the stall.', 'Head towards the seller.', 2.08)
  tend(add, 'market-shopper-reaching', 1.16, -1, 'choose', 'withdraw',
    'Follow the reach to a particular item.', 'Wait for the seller to weigh it.', .043)
}

function sellers(add) {
  const seated = (id, ...args) => bench(add, 'market-' + id, ...args)
  seated('man-parts-shop', 1.27, 1, 'sort', 'listen', 'Check the parts at the seat.', 'Attend to a customer at the door.')
  seated('seller-hat', 1.26, 1, 'weigh', 'quote', 'Check the balance.', 'Look from the scale to the shopper.')
  seated('seller-pouch', 1.39, -1, 'count', 'return-change', 'Count the money at the pouch.', 'Find the waiting hand.')
  seated('woman-seller', 1.06, -1, 'choose', 'offer', 'Check the basket.', 'Face the customer with the chosen produce.')
  notice(add, 'market-man-bicycle-shop', 1.14, .39, -.05, 'Look along the row of bicycles.', 'Look back at the doorway.')
  notice(add, 'market-seller-hips', .92, -.28, .215, 'Check the stock down the stall.', 'Greet a passer without lifting the hands.')
  tend(add, 'market-seller-apron-a', 1.02, 1, 'reach', 'answer', 'Check the closest basket.', 'Answer a call from the side.', .066)
  tend(add, 'market-seller-apron-b', 1.41, -1, 'gather', 'weigh', 'Reach across the display.', 'Look over to the scale.', .048)

  const serve = (id, ...args) => tend(add, 'north-' + id, ...args)
  serve('corner-store-keeper', 1.08, -1, 'check-counter', 'greet', 'Follow the counter edge.', 'Greet someone at the corner.', .024)
  serve('keung-store-keeper', 1.27, 1, 'check-tin', 'display', 'Read the label.', 'Turn the tin towards the visitor.', .031)
  serve('shop-bakery-keeper', 1.18, -1, 'count-buns', 'offer', 'Look over the tray.', 'Look up at the person ordering.', .028)
  serve('shop-cafe-keeper', .99, 1, 'wipe', 'take-order', 'Follow the cloth over the counter.', 'Listen for the order.', .032)
  serve('shop-fruit-keeper', 1.17, 1, 'choose', 'offer', 'Lean towards the fruit.', 'Check the choice with the buyer.', .057)
  serve('shop-grocer', 1.34, -1, 'weigh', 'check', 'Read the balance.', 'Look at the waiting customer.', .029)
  serve('shop-hardware-keeper', 1.28, 1, 'check-part', 'explain', 'Inspect a fitting.', 'Turn towards the person asking.', .03)
}

function studies(add) {
  // Additional people in the shop studies use shared faces or their own heads.
  bench(add, 'dental-sitter', 1.04, 1, 'read', 'wait', 'Glance towards the lap.', 'Listen for a call from the clinic.')
  tend(add, 'dental-washer', 1.22, 1, 'lower', 'straighten', 'Bend towards the basin.', 'Look out as the hands come up.', .08)
  bench(add, 'metal-worker-left', 1.09, -1, 'steady', 'check', 'Watch the stock on the anvil.', 'Inspect the dome from the side.')
  bench(add, 'metal-worker-right', 1.22, 1, 'shape', 'compare', 'Check the face of the dome.', 'Look across at the other worker.')
  business(add, 'metal-hauler', 'stand', 1.42, [.04, -.24, .035], [
    ['haul', 'Take up the rope, then pull down under load.', [.2, .12, -.06, .115], [.08, -.13, .12, .032]],
    ['regrip', 'Stand up under the line and look up before reaching again.', [.04, -.24, .035], [.13, -.12, -.11, .055]]
  ])
  notice(add, 'metal-loft-worker', 1.28, -.29, .315, 'Check the load coming up.', 'Watch the person on the rope.')
  bench(add, 'metal-clerk', 1.04, -1, 'write', 'listen', 'Follow the line in the book.', 'Look across the stacked goods.')
  pass(add, 'night-passer', .77, -.28, -.14, 'notice-lamp', 'Check the light across the street.', 'Pass the dark doorway.', 3.14)
  pass(add, 'shutter-passer', .83, .26, .215, 'check-paper', 'Look down at the paper.', 'Keep the paper under one arm.', 2.36)
  bench(add, 'spill-keeper', 1.43, -1, 'wait', 'look-out', 'Settle among the stock.', 'Watch the doorway from the seat.')
  pass(add, 'tiffin-carrier', .53, -.15, .11, 'check-dishes', 'Let the stacked dishes settle.', 'Walk level with short steps.', 2.22, .08)
  tend(add, 'tiffin-cook', 1.19, -1, 'bend', 'pass', 'Bend towards the pots.', 'Look up at the carrier.', .066)
  tend(add, 'noodle-roller', 1.32, -1, 'press', 'ease', 'Follow the feed into the roller.', 'Look over the next sheet.', .044)
}

export function market(add) {
  customers(add)
  sellers(add)
  studies(add)
}
