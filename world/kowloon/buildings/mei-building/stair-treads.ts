// The lower flights' own nosings and tiles, laid over the shared stairTread piece. The planes stay, so the floor's
// baked light keeps its layout; each step takes a strip of the painted tile map, then its own relaid tiles, cement
// mends and worn line.
import * as T from 'three'
import { b1Finish, b1Part } from '../../../../components/architecture/b1-parts'
import { weathered } from '../../../../components/architecture/b1-parts/weather'
import { layGlsl, stoneNosing, treadAtlas } from '../../../../components/props/ground'
import { stair } from './plan'

const unseen = new T.MeshBasicMaterial({ visible: false })
const painted = new Map<T.Material, T.MeshStandardMaterial>()
// The same strip layout as the part's own map, repainted so the small tiles read in the stair's dim light.
function laid(skin: T.MeshStandardMaterial) {
  let made = painted.get(skin)
  if (!made) {
    made = skin.clone()
    made.map = treadAtlas()
    made.color.set('#e4e0d2')
    painted.set(skin, made)
  }
  return made
}

// Where feet fall, in metres from a flight's middle toward the stair well. People swing in to the rail to turn at
// each end of a flight and drift out between, never quite alike from one step to the next. The GLSL and the
// function below are the same line, so tiles and nosing wear together.
const walkLine = (step: number, south: boolean) =>
  .1 * ((step - 3.5) / 3.5) ** 2 - .03 + .035 * Math.sin(step * 2.4 + (south ? 1.7 : 0))

/** Declares south, along (steps climbed), stepNo and walkZ (the worn line's world z) for a flight shader. */
export const walkGlsl = `
  float south = step(${stair.mid.toFixed(3)}, wearAt.z);
  float along = mix(${stair.entry.toFixed(3)} - wearAt.x, wearAt.x - (${stair.turn.toFixed(3)}), south) / ${stair.tread.toFixed(4)};
  float stepNo = clamp(floor(along + .12), 0., 7.);
  float turnIn = (stepNo - 3.5) / 3.5;
  float toWell = .1 * turnIn * turnIn - .03 + .035 * sin(stepNo * 2.4 + south * 1.7);
  float walkZ = mix(-3.67 + toWell, -2.63 - toWell, south);
`

// Tile by tile off the painted grid (32 px cells, 32 across and 56 down), keyed to the step and storey so that no
// two steps sharing a strip match: glaze of another firing, a few odd replacements, cement mends and the way up
// rubbed through the glaze, with toe scuffs on the risers below it.
const tileWear = `
  ${walkGlsl}
  ${layGlsl}
  float storey = floor((wearAt.y - (stepNo + .5) * .17 - south * 1.36) / 2.72 + .5);
  vec3 own = vec3(floor(laid / 32.), stepNo + south * 8. + storey * 16.);
  float firing = wHash(own), odd = wHash(own + 37.);
  diffuseColor.rgb *= .86 + .28 * firing;
  float lum = dot(diffuseColor.rgb, vec3(.3, .59, .11));
  if (odd > .965) diffuseColor.rgb = lum * (firing > .5 ? vec3(1.35, .82, .62) : vec3(.78, 1.04, .98));
  float grit = wNoise(wearAt * 170.), patchy = wFbm(wearAt * 11. + storey);
  // Cement trowelled into the worst breaks: few, dull, ragged at the edge and standing a little proud.
  float ragged = wFbm(wearAt * 8. + stepNo * 3.1 + storey * 7.) + (grit - .5) * .09 + (wNoise(wearAt * 55.) - .5) * .06;
  float mend = smoothstep(.715, .73, ragged);
  diffuseColor.rgb *= 1. - .35 * (smoothstep(.695, .715, ragged) - mend);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .068, .054) * (.6 + .8 * grit), mend * .92);
  wearBump = mend * .0014;
  float flatTop = smoothstep(.7, .95, wearUp.y);
  float lane = abs(wearAt.z - walkZ) + (patchy - .5) * .18;
  float path = (1. - smoothstep(.05, .25, lane)) * (.75 + .25 * sin(stepNo * 1.9 + storey));
  float rubbed = path * flatTop * smoothstep(.3, .65, patchy + (grit - .5) * .2);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .235, .17) * (.75 + .5 * grit), rubbed * .5);
  float scuff = path * (1. - flatTop) * smoothstep(.62, .75, wNoise(wearAt * vec3(45., 160., 45.)));
  diffuseColor.rgb *= 1. - .5 * scuff;
  wearRough = mix(.6, .36, rubbed);
  wearRough = mix(wearRough, .9, max(mend, scuff));
`

/** Gives a modelled step's tread and riser their own wear. Run after the grout is sunk, which copies materials. */
export function wearTiles(piece: T.Object3D) {
  for (const mesh of piece.children.slice(0, 2) as T.Mesh[]) mesh.material = weathered(mesh.material as T.Material, 'tiles', tileWear)
}

// Strip heights in the 1792 high map: four treads of 288, then four risers of 160.
const strip = (top: number, high: number) => [(top + 2) / 1792, (high - 4) / 1792]

export function treadParts(piece: T.Group, wide: number, at: number) {
  const skin = b1Finish('treadskin')
  if (!skin) return
  const tiles = laid(skin as T.MeshStandardMaterial)
  const [tread, riser, rod] = piece.children as T.Mesh[]
  const k = at % 4, flip = (at >> 2) % 2 === 1
  for (const [mesh, [top, high]] of [[tread, strip(k * 288, 288)], [riser, strip(1152 + ((k + 1) % 4) * 160, 160)]] as const) {
    const uv = mesh.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, flip ? 1 - uv.getX(i) : uv.getX(i), top + (1 - uv.getY(i)) * high)
    mesh.material = tiles
  }
  // The modelled nose stays in place for the baked light's layout, unseen under the ribbed stone one.
  const nose = new T.Group()
  nose.scale.x = wide
  if (b1Part(nose, 'nose' + ((at + 1) % 4))) {
    nose.traverse(o => { if (o instanceof T.Mesh) o.material = unseen })
    piece.add(nose)
  }
  rod.visible = false
  // The piece is already placed: its step and side give the worn line, which runs toward -X on both flights.
  const south = piece.rotation.y < 0
  const along = (south ? piece.position.x - stair.turn : stair.entry - piece.position.x) / stair.tread
  const step = T.MathUtils.clamp(Math.floor(along + .12), 0, 7)
  const edge = stoneNosing(wide, at * 13 + 5, undefined, -walkLine(step, south))
  edge.position.y = .004
  piece.add(edge)
}
