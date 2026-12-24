import * as T from 'three'
import { Bag } from './lot-9-kit'
import { paints } from './lot-9-paint'
import { shell } from './lot-9-shell'
import { store } from './lot-9-store'
import { verandahs } from './lot-9-verandahs'

// Lot 9, the corner building at Tung Tsing Road: nine storeys, the corner store of the 1980s junction photograph on
// the ground floor and open verandahs above. West front corner at the origin, front wall on z 0, 8 m deep to +z.
// Sources and what is invented are listed at the head of each part's file.
export function build(): T.Object3D {
  const bag = new Bag(), p = paints()
  shell(bag, p)
  verandahs(bag, p)
  store(bag, p)
  const g = bag.finish()
  g.name = 'lot-9'
  return g
}
