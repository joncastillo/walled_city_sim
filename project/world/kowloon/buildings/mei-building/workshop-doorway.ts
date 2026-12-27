// The workshop face of the stair doorway: casings on plinth blocks and a capped head board over the lining that
// stair-detail.ts hangs in the opening, which is finished on the landing side only. Inferred, like the rest of the room.
// Positions are in the shell's 2/F frame, as workshop-wear.ts uses it.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { weathered } from '../../../../components/architecture/b1-parts/weather'
import { Parts, flat, type XYZ } from '../../../../components/props/parts'
import { tag } from '../../../../../engine/tag'
import { scan } from '../../../../materials/scans'
import { stairDoor } from './plan'

// The shell's floor, its north wall face and the head of the opening.
const floor = 5.6, face = -2.026, head = floor + 2.05

// Green gloss brushed over older coats: chipped to ochre and then grey timber, blackened by hands at latch height,
// kicked and mopped at the foot, dusty on top.
const gloss = `
  float h = wearAt.y - 8.32;
  float field = wFbm(wearAt * vec3(31., 14., 31.) + 5.) + .05 * (1. - smoothstep(.1, .5, h));
  float chip = smoothstep(.645, .655, field), bare = smoothstep(.705, .715, field);
  diffuseColor.rgb *= .75 + .5 * wFbm(wearAt * vec3(9., 3., 9.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .2, .09), chip);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .068, .05) * (.7 + .6 * wNoise(wearAt * vec3(300., 25., 300.))), bare);
  float hands = exp(-pow((h - 1.14) / .27, 2.)) * smoothstep(.3, .7, wFbm(wearAt * 17.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.34, .27, .18), hands);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .35, .25), 1. - smoothstep(.03, .24, h + .12 * (wFbm(wearAt * 11.) - .5)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .17, .13), step(.7, wearUp.y) * .6);
  wearBump = -.0007 * chip - .0005 * bare;
  wearRough = mix(mix(.42, .26, hands), .9, max(chip, step(.7, wearUp.y)));
`

// 'light' is the room's own lamp light, which the shell's finishes also take.
export function stairCasing(shell: T.Object3D, light: string) {
  const { normalMap, roughnessMap } = scan('weathered_brown_planks')
  const paint = weathered(new T.MeshStandardMaterial({ color: '#48685a', normalMap, roughnessMap }), 'workshop-casing', gloss + light)
  const nail = flat('#2b241c', .5, .6)
  const p = new Parts()
  // UVs in metres with u along the member, so the grain is not stretched.
  const timber = (size: XYZ, at: XYZ) => {
    const shape = new RoundedBoxGeometry(...size, 2, Math.min(.004, Math.min(...size) * .45))
    const spot = shape.attributes.position, uv = shape.attributes.uv, upright = size[1] > size[0]
    for (let i = 0; i < uv.count; i++) {
      const x = spot.getX(i) + spot.getZ(i) + at[0], y = spot.getY(i) + at[1]
      uv.setXY(i, (upright ? y : x) / 1.8, (upright ? x : y) / 1.8)
    }
    p.add(paint, shape, at)
  }
  const { from, to } = stairDoor
  // 'out' points from the opening into the wall beside it.
  for (const [jamb, out] of [[from, -1], [to, 1]]) {
    const x = jamb + out * .016, low = floor + .19, high = head - .012
    timber([.056, high - low, .016], [x, (low + high) / 2, face + .008])
    // The planted bead along the outer edge, and the plinth block that takes the knocks and the skirting.
    timber([.014, high - low, .009], [x + out * .019, (low + high) / 2, face + .0195])
    timber([.066, .19, .026], [x, floor + .095, face + .013])
    for (const y of [.42, 1.02, 1.63, 1.96]) p.ball(nail, [.007, .007, .004], [x - out * .006, floor + y, face + .0165], 8)
  }
  const mid = (from + to) / 2, wide = to - from + .1
  timber([wide, .068, .02], [mid, head + .022, face + .01])
  timber([wide + .024, .016, .034], [mid, head + .064, face + .017])
  const made = tag(p.group(), 'home-doorframe')
  made.traverse(o => {
    o.userData.excludeFromBake = true
    if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true
  })
  shell.add(made)
}
