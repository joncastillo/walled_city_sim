// The wear that sets each upper storey's stair apart from the 1/F flight whose parts they share.
import * as T from 'three'
import { weather, weathered } from '../../../../components/architecture/b1-parts/weather'
import { paint, type Painting } from '../../../../components/architecture/b1-parts/paint-skin'
import { inner, stair } from './plan'
import { walkGlsl } from './stair-treads'

// Red enamel rubbed through on the crown where hands slide: brown primer round dark polished steel, chips on the
// shoulders, and a dull film of hand grime that breaks up the gloss.
const rail = `
  float grab = wFbm(wearAt * vec3(5.5, 7., 5.5));
  float crown = smoothstep(.45, .9, wearUp.y);
  float fine = wNoise(wearAt * 190.);
  float rubbed = grab + (fine - .5) * .16 + crown * .1;
  float primer = smoothstep(.59, .605, rubbed) * smoothstep(.2, .6, wearUp.y);
  float bare = smoothstep(.65, .665, rubbed) * smoothstep(.2, .6, wearUp.y);
  float chip = step(.79, wNoise(wearAt * 75.) * .7 + wNoise(wearAt * 23.) * .3);
  float hand = smoothstep(.35, .7, wFbm(wearAt * 11. + 3.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .52, .5), hand * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .07, .035), max(primer, chip));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .14, .12) * (.7 + .6 * wNoise(wearAt * vec3(400., 60., 60.))), bare);
  wearRough = .14 + hand * .34 + chip * .4;
  if (bare > .5) { wearRough = .3; wearMetal = .85; }
  else if (primer > .5) wearRough = .6;
`

// The soffit: leaks spread unevenly from a few places, each dried to a brown tide line, with black mould in the
// angles by the walls and patches of paint gone yellow or dark.
const soffit = `
  float broad = wFbm(wearAt * 1.7);
  float leak = wFbm(wearAt * vec3(2.6, 2.6, 2.1) + 11.) + (wNoise(wearAt * 23.) - .5) * .06;
  float wet = smoothstep(.52, .6, leak);
  float tide = smoothstep(.5, .53, leak) * (1. - smoothstep(.535, .575, leak));
  float wall = 1. - smoothstep(.03, .3 + .2 * wNoise(wearAt * 6.), min(wearAt.z + 4.15, -2.15 - wearAt.z));
  float spot = step(.66, wNoise(wearAt * 55.) * .55 + wNoise(wearAt * 13.) * .45);
  diffuseColor.rgb *= mix(.72, 1.18, smoothstep(.3, .7, broad));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.8, .67, .48), wet * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.11, .06, .025), tide * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .03, .02), wall * (.45 + .5 * spot));
`

// Treads from a floor's level up: feet have rubbed a paler path up the middle of each flight and ground the arris of
// every nosing round to bare aggregate, while pale dust and black dirt pack into the backs and ends.
const treads = (low: number) => `
  ${walkGlsl}
  float h = (wearAt.y - mix(${low.toFixed(3)}, ${(low + 1.36).toFixed(3)}, south) - along * .17) / .17;
  float lane = abs(wearAt.z - walkZ) + (wFbm(wearAt * 9.) - .5) * .16;
  float path = 1. - smoothstep(.08, .34, lane);
  float grit = wNoise(wearAt * 140.), patchy = wFbm(wearAt * 7. + 5.);
  float arris = smoothstep(.78, .93, h + (wFbm(wearAt * 31.) - .5) * .32) * (1. - smoothstep(1.12, 1.25, h));
  float rubbed = arris * smoothstep(.25, .7, path + patchy * .6);
  float flatTop = smoothstep(.7, .95, wearUp.y);
  diffuseColor.rgb *= 1.25;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .15, .115) * (.7 + .6 * grit), path * flatTop * smoothstep(.2, .75, patchy) * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .24, .19) * (.6 + .8 * grit), rubbed * .85);
  float dust = smoothstep(.22, .42, lane) * flatTop * smoothstep(.4, .75, wFbm(wearAt * 17.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .18, .14), dust * .55);
  diffuseColor.rgb *= 1. - .5 * step(.72, wNoise(wearAt * 38.) * .6 + patchy * .4) * (1. - path);
  wearRough = mix(.78, .42, max(rubbed, path * flatTop * .6));
`

// The well's walls: plaster patched and blown, and damp risen from each step and landing to a ragged tide line with
// white salts along it and green-black mould low down.
const wall = (low: number) => `
  if (wearAt.x > -5.97 && wearAt.x < -1.58 && wearAt.z > -4.17 && wearAt.z < -2.13 && abs(wearUp.y) < .5) {
    float south = step(-3.15, wearAt.z);
    float run = mix((-2.75 - wearAt.x) / .2625, (wearAt.x + 4.85) / .2625, south);
    float base = ${low.toFixed(3)} + mix(clamp(run, 0., 8.) * .17, step(wearAt.x, -2.75) * (1.36 + clamp(run, 0., 8.) * .17), south);
    float up = wearAt.y - base;
    // A storey's wall starts at its floor, below its own flights there: what lies under it is the flight of the
    // storey beneath, one storey height down.
    if (up < -.22) up += 2.72;
    float top = .3 + .55 * wFbm(wearAt * 2.3 + 4.) + .09 * wNoise(wearAt * 17.);
    float damp = 1. - smoothstep(top - .03, top + .03, up);
    float salt = smoothstep(top - .07, top - .01, up) * (1. - smoothstep(top, top + .035, up)) * smoothstep(.35, .62, wFbm(wearAt * 26.));
    float low = 1. - smoothstep(.05, .34, up + (wFbm(wearAt * 11.) - .5) * .3);
    float grain = wNoise(wearAt * 90.);
    float blown = smoothstep(.64, .66, wFbm(wearAt * 3.6 + 9.) + (wFbm(wearAt * 19.) - .5) * .12 + damp * .04);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .46, .37), damp * (.65 + .35 * wFbm(wearAt * 8.)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .12, .085) * (.6 + .8 * grain), blown);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .53, .47), salt * .75);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .028, .016), low * smoothstep(.35, .65, wFbm(wearAt * 21.)) * .85);
    wearBump = .007 * wFbm(wearAt * 6.) + .0025 * wFbm(wearAt * 24.) - .006 * blown + .002 * salt * grain;
    wearRough = mix(.92, .7, damp * low);
  }
`

// The cheek's render broken through to brick in a few ragged patches.
const broken: Painting = { picture: 'stairrender', span: .55, mix: 1, mode: 'colour',
  where: 'smoothstep(.565, .575, wFbm(wearAt * 4.3 + 17.) + (wFbm(wearAt * 23.) - .5) * .09)' }
// Pictures laid on the stair parts, over their wear.
const pictures: Record<string, Painting> = {
  cheek: broken,
  treads: { picture: 'stairtread', span: 1.1, mix: .8 },
  soffit: { picture: 'stairsoffit', span: 1.7, mix: .6, mode: 'shade' },
}

// The painted steel infill: rust creeping up from the sockets in the steps and freckling through, the paint gone dull
// and dark under years of hands.
const infill = `
  float freckle = wFbm(wearAt * 38.) + (wNoise(wearAt * 150.) - .5) * .18;
  float patchy = wFbm(wearAt * vec3(9., 3., 9.) + 7.);
  float rust = smoothstep(.56, .62, freckle * .65 + patchy * .45);
  float scale = smoothstep(.66, .7, freckle);
  diffuseColor.rgb *= .7 + .6 * wFbm(wearAt * 6.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .065, .02) * (.6 + .9 * wNoise(wearAt * 210.)), rust);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .022, .01), scale * rust);
  wearBump = .0009 * rust * wNoise(wearAt * 240.) + .0005 * scale;
  if (rust > .5) { wearRough = .85; wearMetal = .2; }
`

// The clinic stair's ironwork, in paint pale enough to read in the dim well: grey-green enamel over red lead over
// steel, chipped where ankles and loads knock it, rust bleeding out of every joint low down.
const clinicInfill = `
  float freckle = wFbm(wearAt * 46.) + (wNoise(wearAt * 170.) - .5) * .2;
  float patchy = wFbm(wearAt * vec3(8., 4., 8.) + 7.);
  float grime = wFbm(wearAt * 5.5 + 2.);
  float chip = smoothstep(.575, .595, freckle * .6 + patchy * .4);
  float rust = smoothstep(.61, .64, freckle * .6 + patchy * .4);
  float rub = smoothstep(.62, .75, wFbm(wearAt * 17. + 31.));
  vec3 enamel = vec3(.17, .25, .19) * (.72 + .55 * grime) * (.93 + .14 * wNoise(wearAt * 320.));
  enamel = mix(enamel, vec3(.2, .18, .1), smoothstep(.45, .72, wFbm(wearAt * 2.3 + 9.)) * .6);
  diffuseColor.rgb = enamel;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .055, .028), chip);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .045, .014) * (.6 + 1.1 * wNoise(wearAt * 230.)), rust);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .17, .15), rub * (1. - rust) * .6);
  wearRough = .4 + .25 * grime;
  wearMetal = rub * .6;
  if (rust > .5) { wearRough = .9; wearMetal = .1; }
  wearBump = .0004 * chip + .0008 * rust * wNoise(wearAt * 260.);
`

// Its handrail: thick red enamel, the crown worn through brown primer to dark bright steel where hands run.
const clinicRail = `
  float crown = smoothstep(.35, .92, wearUp.y);
  float grab = wFbm(wearAt * vec3(4.5, 6., 4.5)) + (wNoise(wearAt * 210.) - .5) * .14;
  float primer = smoothstep(.5, .53, grab + crown * .14) * crown;
  float bare = smoothstep(.57, .6, grab + crown * .14) * crown;
  float chip = step(.76, wNoise(wearAt * 80.) * .65 + wNoise(wearAt * 24.) * .35);
  float hand = smoothstep(.3, .7, wFbm(wearAt * 13. + 3.));
  vec3 red = vec3(.3, .035, .02) * (.75 + .5 * wFbm(wearAt * 3.5)) * mix(1., .6, hand * .7);
  diffuseColor.rgb = mix(red, vec3(.15, .06, .028), max(primer, chip));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .175, .15) * (.7 + .6 * wNoise(wearAt * vec3(500., 90., 90.))), bare);
  wearRough = .17 + hand * .3 + chip * .4;
  wearMetal = bare * .8;
  if (primer > .5) wearRough = .55;
  if (bare > .5) wearRough = .28;
  wearBump = -.0004 * max(primer, chip);
`

// 5/F and 6/F take the 1/F cheek too, whose falls, drips and grime are baked into its colours. Each is painted over
// in its own coat, so the colours are replaced whole, and only the shallow hollows of the old falls remain. The coats,
// like the rest of this stair's colours, are inferred. 'foot' is the height above the flight's raking underside.
const cheekAt = (low: number) => `
  float south = step(-3.15, wearAt.z);
  float run = mix((-2.75 - wearAt.x) / .2625, (wearAt.x + 4.85) / .2625, south);
  float foot = wearAt.y - (${low.toFixed(3)} + south * 1.36 + clamp(run, 0., 8.) * .17 - .21);
  float broad = wFbm(wearAt * 2.1 + 31.), grain = wNoise(wearAt * 260.);
  float low = 1. - smoothstep(.04, .24, foot + (wFbm(wearAt * 13.) - .5) * .18);
`

// The family's flights: old olive gloss, kicked through to the cream coat and the bare cement along the foot and on
// the step caps, and brushed dark where clothes and baskets pass.
const familyCheek = (low: number) => cheekAt(low) + `
  float knock = wFbm(wearAt * 19. + 2.) + (wNoise(wearAt * 85.) - .5) * .2 + low * .12 + smoothstep(.6, .9, wearUp.y) * .1;
  float cream = smoothstep(.6, .615, knock), bare = smoothstep(.65, .665, knock);
  vec3 coat = vec3(.13, .155, .085) * (.7 + .6 * broad) * (.94 + .12 * grain);
  coat = mix(coat, vec3(.42, .37, .24), cream);
  coat = mix(coat, vec3(.19, .17, .14) * (.7 + .6 * grain), bare);
  float greasy = smoothstep(.45, .7, wFbm(wearAt * vec3(5., 9., 5.) + 8.)) * smoothstep(.12, .3, foot);
  coat *= mix(vec3(1.), vec3(.6, .53, .42), greasy * .7);
  diffuseColor.rgb = mix(coat, vec3(.045, .037, .026), low * (.45 + .3 * broad));
  wearRough = mix(.4 + .2 * broad - .12 * greasy, .9, max(bare, low));
  wearBump = .0005 * grain * bare - .0006 * cream - .0008 * bare;
`

// The 6/F flights: limewash gone chalky over grey cement repairs, with rust weeping down from the rail's sockets.
const limedCheek = (low: number) => cheekAt(low) + `
  float repair = smoothstep(.575, .59, wFbm(wearAt * 3.1 + 41.) + (wFbm(wearAt * 27.) - .5) * .07);
  vec3 lime = vec3(.46, .45, .39) * (.74 + .42 * broad) * (.93 + .14 * grain);
  lime = mix(lime, vec3(.2, .2, .185) * (.75 + .5 * wNoise(wearAt * 120.)), repair);
  float weep = smoothstep(.62, .78, wNoise(vec3(wearAt.x * 34., wearAt.y * 2.4, wearAt.z * 9.)))
    * smoothstep(.08, .34, foot + (wNoise(wearAt * 40.) - .5) * .1);
  lime = mix(lime, vec3(.2, .085, .028), weep * .6 * (1. - repair * .5));
  diffuseColor.rgb = mix(lime, vec3(.07, .062, .048), low * (.35 + .4 * wFbm(wearAt * 24.)));
  wearRough = .93;
  wearBump = .0007 * grain + .0016 * repair + .0012 * wFbm(wearAt * 45.) * repair;
`

// Under the family's flights: cooking smoke has risen and browned them, heaviest toward the top, over blisters that
// show an older blue-green distemper.
const smoked = (low: number) => `
  float broad = wFbm(wearAt * 1.4 + 23.), fine = wNoise(wearAt * 48.);
  float soot = smoothstep(.35, 1.9, wearAt.y - ${low.toFixed(3)} + (broad - .5) * 1.6);
  float old = smoothstep(.6, .615, wFbm(wearAt * 5.3 + 3.) + (wFbm(wearAt * 29.) - .5) * .11);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .25, .22) * (.75 + .5 * fine), old * .8);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .38, .23), soot * (.6 + .4 * smoothstep(.3, .7, broad)));
  diffuseColor.rgb *= 1. - .55 * smoothstep(.55, .8, wFbm(wearAt * 3.7 + 51.)) * soot;
  wearRough = .9 - .2 * soot;
`

// Under the 6/F flights: one long leak has run down the rake, leaving a rusty course edged with white lime crust.
const leaked = `
  float wander = wFbm(wearAt * vec3(1.9, 1.9, 3.) + 61.);
  float south = step(-3.15, wearAt.z);
  float off = abs(wearAt.z - mix(-3.86, -2.44, south) + (wander - .5) * .5);
  float ragged = off + (wNoise(wearAt * 31.) - .5) * .07;
  float course = 1. - smoothstep(.07, .2, ragged);
  float crust = smoothstep(.13, .17, ragged) * (1. - smoothstep(.19, .24, ragged)) * smoothstep(.4, .65, wFbm(wearAt * 19.));
  diffuseColor.rgb *= mix(.82, 1.14, smoothstep(.3, .7, wFbm(wearAt * 2.2 + 13.)));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .4, .2), course * (.55 + .45 * wFbm(wearAt * 9.)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .6, .52), crust * .8);
  diffuseColor.rgb *= 1. - .6 * step(.71, wNoise(wearAt * 63.) * .6 + wander * .4) * (1. - smoothstep(.2, .45, off));
  wearBump = .0025 * crust * wNoise(wearAt * 150.);
  wearRough = mix(.92, .45, course * smoothstep(.5, .7, wander));
`

// Per floor, the parts given wear.
const skins: Record<number, Record<string, string>> = {
  2: { rail, infill, soffit, treads: treads(5.6), wall: wall(5.6) },
  3: { rail, infill, soffit, treads: treads(8.32), wall: wall(8.32) },
  4: { rail, infill, soffit, treads: treads(11.04), wall: wall(11.04) },
  5: { rail, infill, cheek: familyCheek(13.76), soffit: smoked(13.76), treads: treads(13.76) },
  6: { rail: clinicRail, infill: clinicInfill, cheek: limedCheek(16.48), soffit: leaked, treads: treads(16.48) },
  7: { rail: clinicRail, infill: clinicInfill, soffit, treads: treads(19.2), wall: wall(19.2) },
  8: { rail, infill, soffit, treads: treads(21.92), wall: wall(21.92) },
  // The brush works' floor has a balustrade and slabs of its own (brush-stair.ts): only its tiles are worn here.
  9: { treads: treads(24.64) },
}

export function dressUpper(part: T.Object3D, name: string, n: number) {
  const skin = skins[n]?.[name]
  if (skin) weather(part, name + n, skin)
  // The storeys with a worn soffit take the pictures too, over any new coat: the brick falls differ by height.
  if (skins[n]?.soffit && pictures[name]) paint(part, pictures[name])
}

/** Weathers the finishes of the walls that close the stair well on floor n. */
export function dampWell(building: T.Object3D, n: number, finishes: T.Material[], low: number, high: number) {
  const skin = skins[n]?.wall
  if (!skin) return
  const box = new T.Box3(), well = new T.Box3(new T.Vector3(-5.96, low, -4.16), new T.Vector3(-1.59, high, -2.14))
  for (const o of building.children) if (o instanceof T.Mesh && finishes.includes(o.material as T.Material) && box.setFromObject(o).intersectsBox(well))
    o.material = weathered(o.material as T.Material, 'wall' + n, skin)
}

// Each floor slab shows its bare concrete edge as a black stripe across the well's west and south walls. It is
// limewashed over like the wall above and below, inside the well only.
const plastered = `
  if (wearAt.x > -5.97 && wearAt.x < -1.58 && wearAt.z > -4.17 && wearAt.z < -2.145 && abs(wearUp.y) < .5) {
    float broad = wFbm(wearAt * 1.3 + 7.), fine = wFbm(wearAt * 13.);
    vec3 lime = vec3(.25, .235, .19) * (.72 + .45 * broad) * (.88 + .24 * fine);
    float stain = smoothstep(.56, .66, wFbm(wearAt * vec3(2.4, 1.1, 2.4) + 21.) + (fine - .5) * .12);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(lime, lime * vec3(.66, .54, .36), stain), .92);
  }
`

/** Plasters the slab edges of the given finish that close the stair well. */
export function plasterWell(building: T.Object3D, concrete: T.Material) {
  const box = new T.Box3(), well = new T.Box3(new T.Vector3(-5.96, -.2, -4.16), new T.Vector3(-1.59, 40, -2.149))
  for (const o of building.children) if (o instanceof T.Mesh && o.material === concrete && box.setFromObject(o).intersectsBox(well))
    o.material = weathered(concrete, 'lime', plastered)
}

/**
 * Runs the stair well's west wall down over the edge of each floor slab, so the plaster, its damp and its light carry
 * on unbroken where a band of slab showed. Only corners move: each box keeps its stated size, so the baked light keeps
 * its layout. Call after the walls have their wear, which is chosen by the height each wall had.
 */
export function faceSlabEdges(building: T.Object3D, concrete: T.Material, floors: number[]) {
  const box = new T.Box3(), near = (a: number, b: number) => Math.abs(a - b) < .001
  const move = (mesh: T.Mesh, axis: 0 | 1, from: number, to: number) => {
    const geometry = mesh.geometry, at = geometry.attributes.position, local = from - mesh.position.getComponent(axis)
    for (let i = 0; i < at.count; i++) if (near(at.getComponent(i, axis), local)) at.setComponent(i, axis, to - mesh.position.getComponent(axis))
    at.needsUpdate = true
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  }
  for (const o of building.children) {
    if (!(o instanceof T.Mesh) || !(o.geometry instanceof T.BoxGeometry)) continue
    box.setFromObject(o)
    if (!near(box.max.x, stair.west) || box.min.z < inner.north - .001 || box.max.z > stair.south + .001) continue
    const { width, height } = o.geometry.parameters
    // A slab is .2 m deep and ends flush with the wall's face: draw it back to the wall's far side.
    if (near(height, .2) && floors.some(y => near(box.max.y, y)) && box.min.x < stair.west - .12) move(o, 0, stair.west, stair.west - .12)
    // The wall above it comes down to the slab's underside, where the wall below stops.
    else if (near(width, .12) && o.material !== concrete) {
      const floor = floors.find(y => near(box.min.y, y))
      if (floor !== undefined) move(o, 1, floor, floor - .2)
    }
  }
}
