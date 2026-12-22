import { conditions, type Condition } from '../../materials/condition'

// Cumulative percentages in condition order. The repair stall has more faulty
// sets, outdoor cases collect grime, and most household equipment still works.
const profiles = {
  home:    [18, 72, 83, 90, 92],
  repair:  [ 4, 14, 27, 48, 80],
  street:  [ 6, 43, 74, 87, 92],
  kitchen: [14, 56, 79, 88, 91],
}

export function conditionFor(seed: number, context: keyof typeof profiles): Condition {
  // Mix separately from the model draw so the same model can age differently.
  let x = Math.imul(seed ^ 0x52e1a381, 0x7feb352d)
  x = Math.imul(x ^ (x >>> 16), 0x846ca68b)
  const roll = ((x ^ (x >>> 16)) >>> 0) % 100
  const index = profiles[context].findIndex(limit => roll < limit)
  return index < 0 ? 'repaired' : conditions[index]
}
