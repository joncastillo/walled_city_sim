import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { aged } from '../../../materials/oxidation'
import type { Line } from './cloth'

// The lines, pegs and uprights the washing hangs from.

export function sagging(west: number, east: number, high: number, sag: number): Line {
  return x => {
    const t = T.MathUtils.clamp((x - west) / (east - west), 0, 1)
    return high - 4 * sag * t * (1 - t)
  }
}

export function washLine(g: T.Object3D, line: Line, west: number, east: number, z: number, tone = '#7d7666', twisted = false) {
  const along = (phase: number, twist: number) => Array.from({ length: twisted ? 121 : 25 }, (_, i): XYZ => {
    const x = west + (east - west) * i / (twisted ? 120 : 24), a = i * .9 + phase
    return [x, line(x) + Math.cos(a) * twist, z + Math.sin(a) * twist]
  })
  if (twisted) for (const phase of [0, Math.PI]) wire(g, along(phase, .0045), .0042, tone)
  else wire(g, along(0, 0), .0045, tone)
}

// A sprung wooden peg astride the line.
export function pegs(g: T.Object3D, line: Line, z: number, places: number[], tone = '#9c8058') {
  places.forEach((x, i) => {
    const y = line(x), lean = .14 * Math.sin(i * 7.3 + x * 11)
    for (const side of [-1, 1]) box(g, [x, y - .006, z + side * .0245], [.012, .074, .008], tone).rotation.set(-side * .07, 0, lean)
    rod(g, [x - .008, y + .012, z - .025], [x - .008, y + .012, z + .025], .0028, aged('#8b8c84'), 5)
  })
}

// Cord turned round a post where a line is made fast, its tail left hanging.
export function lashing(g: T.Object3D, at: XYZ, radius: number, turns = 4, tone = '#8a7d5e') {
  for (let i = 0; i < turns; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(radius + .004, .0048, 5, 14).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: tone, roughness: .95 }))
    ring.position.set(at[0], at[1] + (i - turns / 2) * .0105, at[2])
    ring.rotation.z = .12 * Math.sin(i * 3)
    g.add(ring)
  }
  wire(g, [[at[0], at[1] - .02, at[2] - radius - .006], [at[0] + .012, at[1] - .12, at[2] - radius - .014], [at[0] + .03, at[1] - .2, at[2] - radius - .008]], .0038, tone)
}

// A grey weathered timber or pole standing from `foot` to `head`, on a brick, split along its length.
export function weatheredPost(g: T.Object3D, foot: XYZ, head: XYZ, radius: number, pale = false) {
  rod(g, foot, head, radius, reclaimed(pale ? 2 : 3), 9)
  const a = new T.Vector3(...foot), b = new T.Vector3(...head)
  // Old nail heads and a wire binding part way up.
  for (const t of [.32, .5, .71]) {
    const p = a.clone().lerp(b, t)
    rod(g, [p.x, p.y, p.z - radius + .002], [p.x, p.y, p.z - radius - .006], .0055, aged('#5d3c28'), 7)
  }
  for (let i = 0; i < 5; i++) {
    const p = a.clone().lerp(b, .6 + i * .011)
    const ring = new T.Mesh(new T.TorusGeometry(radius + .002, .0022, 4, 12).rotateX(Math.PI / 2), aged('#6c6a62'))
    ring.position.copy(p)
    g.add(ring)
  }
  box(g, [foot[0], foot[1] + .008, foot[2]], [radius * 3.4, .016, radius * 3.4], aged('#6d4a3a'))
}
