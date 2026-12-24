// The hairdresser's own manner: a free little finger on each hand and an expressive face.
import type { Person } from '../../../../components/characters/people'
import type { Side } from '../../../../components/characters/people/skeleton'

// The outer finger of each hand stays out from the rest. lift is 0 for a finger that rests with the others and 1
// for one cocked well out, back and away from them. The rig has separate fingers, so this only poses one.
export function littleFingers(self: Person) {
  return (side: Side, lift: number) => self.finger(side, 'little', [-.65 * lift, 0, 0], .14 * lift)
}

export { faceOf, type Face } from '../../../../components/characters/people/pose'
