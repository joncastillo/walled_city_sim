// The wall over the ladder well: her school blouse and a cardigan on hooks.
import type * as T from 'three'
import { hookRail, onWall, shirt } from '../flat-kit'
import { walls } from './plan'

export function west(g: T.Object3D) {
  const w = onWall(g, walls.west)
  const [first, second] = hookRail(w, .95, 1.78, .82, 2)
  shirt(w, first, '#d9ddd6', .56)
  shirt(w, second, '#7a2f34', .6)
}
