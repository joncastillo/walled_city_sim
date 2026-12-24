// A timber door casing fitted into an opening in a wall: a lining on the reveals, a stop bead, architraves on both
// faces with plinth blocks, and a worn threshold strip. Every piece sinks 2 mm into what it meets.
import * as T from 'three'
import { weathered } from '../b1-parts/weather'

/** Gloss paint on a door frame: sun and smoke have dulled it unevenly, hands have greased it at latch height, and
 *  it is knocked through to the primer and wood low down where loads are carried past. */
export function casingPaint(colour: string, floor: number) {
  const paint = new T.MeshStandardMaterial({ color: colour, roughness: .4 })
  const y = floor.toFixed(3)
  return weathered(paint, 'casing ' + y, `
    float up = wearAt.y - ${y};
    float broad = wFbm(wearAt * 3.5), fine = wNoise(wearAt * 210.);
    diffuseColor.rgb *= (.82 + .36 * broad) * (.96 + .08 * fine);
    float hands = (1. - smoothstep(.04, .34, abs(up - 1.05))) * smoothstep(.35, .65, wFbm(wearAt * 14.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .045, .025), hands * .6);
    float knock = wFbm(wearAt * vec3(34., 15., 34.) + 3.) + (1. - smoothstep(.1, .9, up)) * .085;
    float primer = smoothstep(.66, .672, knock), wood = smoothstep(.705, .715, knock);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .3, .2), primer);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .055, .028) * (.7 + .6 * wNoise(wearAt * vec3(300., 25., 300.))), wood);
    float dust = smoothstep(.55, .9, wearUp.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .17, .12), dust * .6);
    diffuseColor.rgb *= 1. - .35 * (1. - smoothstep(0., .22, up)) * broad;
    wearRough = mix(.34 + .3 * broad, .85, max(wood, dust));
    wearBump = -.0006 * primer - .0006 * wood + .0002 * wNoise(wearAt * vec3(260., 18., 260.));
  `)
}

// The opening as [from, to] along the wall and [near, far] across it; along is the axis the wall runs on.
export type Doorway = { along: 'x' | 'z', from: number, to: number, near: number, far: number, floor: number, head: number }

export function doorCasing({ along, from, to, near, far, floor, head }: Doorway, finish: T.Material, sill: T.Material) {
  const g = new T.Group(), across = (near + far) / 2, deep = far - near
  // s runs along the wall, d across it.
  const part = (s: number, y: number, d: number, long: number, high: number, thick: number, made: T.Material = finish) => {
    const mesh = new T.Mesh(new T.BoxGeometry(along === 'x' ? long : thick, high, along === 'x' ? thick : long), made)
    mesh.position.set(along === 'x' ? s : d, floor + y, along === 'x' ? d : s)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  }
  const lining = .022, wide = .062, proud = .016, mid = (from + to) / 2
  for (const [edge, into] of [[from, 1], [to, -1]] as const) {
    part(edge + into * (lining / 2 - .002), head / 2, across, lining, head, deep + .012)
    part(edge + into * (lining + .004), (head - .03) / 2, across + deep * .12, .013, head - .03, .016)
    for (const [face, out] of [[near, -1], [far, 1]] as const) {
      const d = face + out * (proud / 2 - .002), s = edge - into * (wide / 2 - .012)
      part(s, .09 + (head - .09) / 2, d, wide, head - .09, proud)
      // A raised bead down the middle of the architrave, and the block it stands on.
      part(s, .09 + (head - .09) / 2 - .004, d + out * (proud / 2 + .002), wide * .3, head - .1, .006)
      part(s, .046, d + out * .003, wide + .008, .092, proud + .002)
    }
  }
  part(mid, head - lining / 2 + .002, across, to - from - lining * 2 + .006, lining, deep + .008)
  for (const [face, out] of [[near, -1], [far, 1]] as const) {
    part(mid, head + wide / 2 - .012, face + out * (proud / 2 + .0005), to - from + wide * 2 - .02, wide, proud + .001)
    part(mid, head + wide - .004, face + out * (proud / 2 + .006), to - from + wide * 2 + .02, .018, proud + .012)
  }
  part(mid, .004, across, to - from - lining * 2 - .004, .012, deep + .02, sill)
  return g
}
