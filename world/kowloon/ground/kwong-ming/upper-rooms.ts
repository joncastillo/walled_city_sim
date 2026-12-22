// Draws what Mei's building says stands in each room above the street.
import type * as T from 'three'
import { building } from '../../buildings/mei-building'
import { stand } from '../../interiors/furnishing'

export function upperRooms(shell: T.Group) {
  for (const { y, items } of building.floors()) stand(shell, y, items)
}
