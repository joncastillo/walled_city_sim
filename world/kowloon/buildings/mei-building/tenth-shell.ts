// What a 10/F household declares for its own shell, in room metres.
import type * as T from 'three'
import type { Floor } from './flat-floor'
import type { Area, Face, Point, Scheme } from './flat-shell'

export type Shell = {
  faces: Face[], scheme: Scheme, area: Area, floor: Floor,
  // Leaks and soot on the ceiling as [x, z, radius].
  leaks: [number, number, number][], soot: [number, number, number][],
  // Where the switch's wiring leaves the wall for the lamp.
  switchTop: Point, fitOut: (g: T.Group) => void,
}
