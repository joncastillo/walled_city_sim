import { bench, business, tend } from './act.mjs'

export function rooms(add) {
  const seat = (...args) => bench(add, ...args)
  const counter = (...args) => tend(add, ...args)
  seat('acu-home-table-talker', 1.05, 1, 'refer', 'listen', 'Bend over the shared table.', 'Turn to hear the neighbour.')
  seat('acu-home-table-neighbour', 1.22, -1, 'follow', 'reply', 'Follow the speaker down to the table.', 'Look up before answering.')
  seat('attic-sitter', 1.46, -1, 'rest', 'listen', 'Settle over the knees.', 'Hear footsteps at the stair.')
  seat('old-resident-sitter', 1.54, 1, 'consider', 'notice', 'Rest both elbows by the table.', 'Check the door and settle slowly.')
  seat('neighbour-flat-sitter', 1.14, -1, 'wait', 'answer', 'Look down at the place setting.', 'Look up at the cook.')
  seat('family-home-reader', .92, 1, 'scan', 'look-up', 'Track down to the foot of the page.', 'Look at the voices, then read on.')
  seat('family-home-mahjong-dealer', .94, 1, 'discard', 'watch', 'Follow a tile into the middle.', 'Watch the next player draw.')
  seat('family-home-mahjong-partner', 1.08, -1, 'study', 'draw', 'Check the end of the row.', 'Look across before choosing a tile.')
  business(add, 'seamstress', 'seat', 1.17, [.16, .19, -.06], [
    ['guide-seam', 'Follow the cloth past the needle.', [.19, .27, .06], [.18, .27, -.04]],
    ['inspect', 'Raise the chin to check the hem.', [.16, .19, -.06], [.07, .12, -.21]]
  ])
  seat('family-home-folder', 1.28, 1, 'smooth', 'check', 'Smooth out the last crease.', 'Turn to the folded pile.')
  counter('family-home-cook', 1.21, -1, 'taste', 'listen', 'Check the pot.', 'Answer the people at the table.', .02)
  counter('neighbour-flat-cook', 1.09, 1, 'stir', 'serve', 'Follow the ladle around.', 'Look back to the table.', .025)
  counter('washing-flat-cook', 1.31, -1, 'check-flame', 'straighten', 'Check the stove flame.', 'Look up from the burner.', .069)
  counter('bunk-flat-cook', 1.16, 1, 'lift-lid', 'steam', 'Bend for the pot lid.', 'Draw back from the steam.', .038)

  // An ordinary wait beside an empty bed. Hands and feet stay supported.
  business(add, 'operating-patient', 'seat', 1.43, [.065, .075, 0], [
    ['rest-hands', 'Sit with both hands resting on the lap.', [.089, .21, .035]],
    ['notice-door', 'Look towards the door, then settle.', [.065, .075, 0], [.04, -.025, -.32]]
  ])
  business(add, 'operating-doctor', 'stand', 1.22, [.04, .06, 0], [
    ['listen', 'Listen to the nurse from across the bed.', [.045, .047, .34]],
    ['nod', 'Acknowledge her and look up.', [.04, .06, 0], [.067, .19, .26]]
  ])
  business(add, 'operating-nurse', 'stand', 1.31, [.035, .09, 0], [
    ['wait', 'Wait with hands together.', [.054, .14, -.065]],
    ['look-over', 'Turn to the doctor, then look back.', [.035, .09, 0], [.021, .027, -.29]]
  ])
  seat('clinic-child-patient', .9, -1, 'look-down', 'meet-gaze', 'Glance at the examination.', 'Look up at the doctor and settle.')
  seat('clinic-waiting-man', 1.34, 1, 'fan', 'called', 'Rest forward with the fan.', 'Look up at the doorway when called.')
  counter('clinic-doctor', 1.16, 1, 'examine', 'reassure', 'Lean closer to inspect.', 'Meet the child at eye level.', .042)
  counter('dumpling-bun-packer', .93, 1, 'stack', 'count', 'Check the next space in the tray.', 'Check the stack to the side.', .061)
  counter('dumpling-kneader', 1.06, -1, 'press', 'ease', 'Press the dough with body weight.', 'Ease upright before folding.', .084)
  for (const [station, speed, side] of [
    ['bench-1', .89, 1], ['bench-2', 1.17, -1], ['bench-3', 1.02, 1], ['bench-4', 1.24, -1],
    ['east', 1.31, -1], ['table', .98, 1]
  ]) {
    seat('dumpling-pincher-' + station, speed, side, 'seal', 'look-across',
      'Watch the filling as the wrapper closes.', 'Check the next tray before turning back.')
  }
  for (const [index, speed, side, action] of [[1, .93, 1, 'bind'], [2, 1.38, -1, 'sort'], [3, 1.05, -1, 'tighten'],
    [4, 1.21, 1, 'trim'], [5, 1.13, 1, 'tap']]) {
    seat('brushmaker-' + index, speed, side, action, 'inspect', 'Follow the bristles at the bench.', 'Sight along the finished edge.')
  }
  counter('brush-tester', 1.29, -1, 'sweep', 'check', 'Load the brush on the forward stroke.', 'Lift off and inspect the floor.', .074)
  for (const [which, seconds, turn] of [['incense-a', 1.24, .04], ['incense-b', 1.41, -.03], ['palms-a', 1.13, -.06],
    ['palms-b', 1.45, .02], ['palms-c', 1.29, .05]]) {
    const upright = [.04, .025, turn]
    business(add, 'altar-worshipper-' + which, 'fixed', seconds, upright, [
      ['bow', 'Bow towards the altar with both hands together.', [.31, .21, 0]],
      ['rise', 'Return upright and pause facing the altar.', upright, null, 1.12]
    ])
  }
  counter('altar-attendant', 1.19, 1, 'strike', 'listen', 'Watch the striker meet the bowl.', 'Listen for the note to fade.', .018)
}
