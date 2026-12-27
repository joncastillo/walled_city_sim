import * as T from 'three'
import { block, stick, vec } from './roof-kit'

// The airliner's undercarriage, let down (airliner.ts): the nose pair and four main bogies.

type Skins = { alloy: T.Material, bare: T.Material, tyre: T.Material, door: T.Material }

// Profiles read [radius, along the axle]. The tread has its grooves; the hub is dished on both faces.
const lathe = (profile: number[][]) => new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 24).rotateX(Math.PI / 2)
const tread = [[.3, -.19], [.46, -.23], [.58, -.21], [.64, -.14], [.65, -.09], [.62, -.08], [.62, -.06], [.65, -.05], [.65, .05], [.62, .06], [.62, .08], [.65, .09], [.64, .14], [.58, .21], [.46, .23], [.3, .19]]
const rim = [[0, -.22], [.09, -.22], [.11, -.13], [.24, -.12], [.31, -.2], [.31, .2], [.24, .12], [.11, .13], [.09, .22], [0, .22]]

export function undercarriage(built: T.Group, { alloy, bare, tyre, door }: Skins) {
  const tyreShape = lathe(tread), hubShape = lathe(rim)
  const wheel = (x: number, y: number, z: number) => {
    for (const [geo, material] of [[tyreShape, tyre], [hubShape, alloy]] as const) {
      const m = new T.Mesh(geo, material)
      m.position.set(x, y, z)
      built.add(m)
    }
  }
  // Each leg: where it stands, wheel pairs, axle height, where its top is buried, and its door's top and bottom.
  for (const [x, z, pairs, y, top, hinge, foot] of [
    [-27.2, 0, 1, -6, -2.4, -3, -4.7],
    [-.6, -5.4, 2, -6.4, -2.1, -2.2, -4.3], [-.6, 5.4, 2, -6.4, -2.1, -2.2, -4.3],
    [3.8, -1.9, 2, -6.1, -2.4, -3.15, -4.85], [3.8, 1.9, 2, -6.1, -2.4, -3.15, -4.85],
  ]) {
    // The outer cylinder, the bright piston in it, the collar between, the drag brace and the torque links.
    stick(built, vec(x, top, z), vec(x, -4.6, z), .24, alloy, 12)
    stick(built, vec(x, -4.5, z), vec(x, -4.68, z), .29, alloy, 12)
    stick(built, vec(x, -4.6, z), vec(x, y, z), .15, bare, 12)
    stick(built, vec(x + 1.8, top - .1, z), vec(x, -4.4, z), .1, alloy, 8)
    stick(built, vec(x + 1, (top - 4.5) / 2, z), vec(x, -3.6, z), .06, alloy, 6)
    const knee = vec(x + .52, (y - 4.6) / 2, z)
    stick(built, vec(x, -4.65, z), knee, .06, alloy, 6)
    stick(built, knee, vec(x, y + .15, z), .06, alloy, 6)
    // A hydraulic line down the front of the leg.
    stick(built, vec(x - .26, top - .2, z), vec(x - .17, y + .2, z), .025, tyre, 5)
    if (pairs > 1) stick(built, vec(x - 1, y, z), vec(x + 1, y, z), .14, alloy, 8)
    for (let k = 0; k < pairs; k++) {
      const at = x + (k - (pairs - 1) / 2) * 1.45
      stick(built, vec(at, y, z - .6), vec(at, y, z + .6), .09, bare, 8)
      for (const s of [-.55, .55]) wheel(at, y, z + s)
    }
    // Doors hang from the skin: a pair at the nose, one outboard of each main leg.
    for (const s of z ? [Math.sign(z)] : [-1, 1]) {
      block(built, x - .2, (hinge + foot) / 2, z + s * .45, 1.3, hinge - foot, .07, door)
      stick(built, vec(x, (hinge + foot) / 2, z), vec(x, (hinge + foot) / 2 - .2, z + s * .43), .04, alloy, 5)
    }
  }
}
