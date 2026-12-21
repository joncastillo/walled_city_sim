import type * as T from 'three'
import { sacks } from '../../south/walk/lane-stock'

// Work goods stood in places the path does not reach, for reference studies. Positions are inferred.
export function photoProps(shell: T.Group) {
  // P29's flour sacks, boards and biscuit tin, laid against the north wall of the arrival passage.
  const stack = sacks()
  stack.position.set(2.85, 0, 7.1)
  shell.add(stack)
}
