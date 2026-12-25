// Fit-out and wear for the 2/F brothel, laid over the shell's finishes (brothel-finish.ts): the surface wiring to
// the lanterns and fan, soot and lantern light on the ceiling, dirt and walked ways on the tiles, and shade under the
// booth furniture. No photo shows this room, so all of it is inferred. It follows the walls and items of
// rooms/brothel.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { weather } from '../../../../components/architecture/b1-parts/weather'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { tag } from '../../../../engine/tag'
import { floorY, inner, stair } from './plan'
import { brothel } from './rooms/brothel'

// The room's north-west corner, where its own coordinates start.
const west = inner.west, north = stair.south + .12
const items = (...kinds: string[]) => brothel.items.filter(([kind]) => kinds.includes(kind))
  .map(([kind, x, z, , wide, deep]) => ({ kind, x: west + x, z: north + z, wide, deep }))

// The underside of the slab, the two beams under it (shell2f.py), and the passage between the partitions.
const slab = floorY(2) + 2.516, beams = [-.62, 1.72], beamHalf = .075, beamLow = floorY(2) + 2.42
const passage = north + 2.05

const f = (v: number) => v.toFixed(3)
const lanterns = items('redlantern')

// Distance in plan to the nearest partition, for the dirt and smoke along both its faces.
const partitions = `
  float near = 9.;
  ${brothel.walls!.map(([a, b, c, d]) =>
    `near = min(near, length(max(max(vec2(${f(west + a)}, ${f(north + c)}) - p, p - vec2(${f(west + b)}, ${f(north + d)})), 0.)));`).join('\n  ')}
`

// Each doorway has its own way worn to it from the passage, and the stair's doorway feeds the passage.
const ways = [
  ...brothel.doors!.map(([a, b, c]) => {
    const x = west + (a + b) / 2, z = north + c
    return [x, passage, x, z + (z < passage ? -.4 : .5)]
  }),
  [-2.2, -1.95, -2.55, passage], [-2.55, passage, -6.9, passage],
]

const floor = `
  vec2 p = wearAt.xz;
  ${partitions}
  float broad = wFbm(wearAt * 3.1 + 2.), fine = wFbm(wearAt * 31.);
  float away = 9.;
  ${ways.map(([ax, az, bx, bz]) => `{
    vec2 a = vec2(${f(ax)}, ${f(az)}), run = vec2(${f(bx)}, ${f(bz)}) - a;
    away = min(away, length(p - a - run * clamp(dot(p - a, run) / dot(run, run), 0., 1.)));
  }`).join('\n  ')}
  // What the broom pushes against the partitions and never gets out.
  float bank = 1. - smoothstep(.012, .15, near + (broad - .5) * .16);
  float path = (1. - smoothstep(.08, .36, away + (broad - .5) * .3)) * (1. - bank);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.32 + .01, path * .6);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .03, .02) * (.6 + .8 * fine), bank * .75);
  // Black heel marks across the ways, and old spat seed husks and ash beside them.
  float heel = smoothstep(.66, .72, wNoise(wearAt * vec3(62., 1., 17.) + wFbm(wearAt * 5.) * 5.));
  diffuseColor.rgb *= 1. - .45 * heel * path * step(.45, wFbm(wearAt * 4. + 13.));
  float husk = step(.83, wNoise(wearAt * 95.)) * step(.55, broad) * smoothstep(.2, .45, away) * (1. - smoothstep(.45, .7, away));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .24, .17), husk * .7);
  if (path > .02) wearRough = mix(.68, .4, path);
  // Water slopped from the basin at the wash stand, still wet in the middle, with a chalky line where it has dried.
  vec2 basin = vec2(${items('washstand').map(({ x, z }) => `${f(x)}, ${f(z - .48)}`)[0]});
  float spread = length((p - basin) * vec2(.85, 1.2)) + (wFbm(wearAt * 6.) - .5) * .45;
  float wet = 1. - smoothstep(.17, .2, spread);
  float tide = 1. - smoothstep(.004, .016, abs(spread - .29));
  diffuseColor.rgb *= 1. - .42 * wet;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .16, .13), tide * .4);
  if (wet > .01) wearRough = mix(.6, .14, wet);
`

// A paper lantern throws a rose ring on the slab, with the shadow of its own cap in the middle, and years of it have
// left soot there. The partitions keep each one's light to its own side.
const glow = lanterns.map(({ x, z }) => {
  const booth = z < passage, middle = booth ? west + 3.44 : west + 3.375
  const across = x < middle ? `step(p.x, ${f(booth ? middle - .04 : west + 2.14)})` : `step(${f(booth ? middle + .04 : west + 4.56)}, p.x)`
  return `{
    float r = length(p - vec2(${f(x)}, ${f(z)}));
    float own = ${across} * ${booth ? `step(p.y, ${f(north + 1.6)})` : `step(${f(north + 2.5)}, p.y)`};
    wearShine += vec3(1., .3, .27) * own * .055 / (r * r + .22) * (.35 + .65 * smoothstep(.07, .2, r + (broad - .5) * .03));
    soot = max(soot, 1. - smoothstep(.03, .46, r + (broad - .5) * .3));
  }`
}).join('\n  ')

const ceiling = `
  vec2 p = wearAt.xz;
  ${partitions}
  float broad = wFbm(wearAt * 4.2 + 7.), fine = wFbm(wearAt * 33.);
  float soot = 0.;
  ${glow}
  diffuseColor.rgb *= mix(vec3(1.), vec3(.4, .31, .22), soot * (.55 + .3 * fine));
  // Smoke hangs in the angle against the partitions, and cobweb grey gathers in it.
  float nook = 1. - smoothstep(.0, .22, near + (broad - .5) * .18);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .46, .34), nook * .7);
  // Fly specks, thickest round the lamps.
  float speck = step(.86, wNoise(wearAt * 170.)) * step(.5, wNoise(wearAt * 11.) + soot * .35);
  diffuseColor.rgb *= 1. - .6 * speck;
`

const grime = `
  float broad = wFbm(wearAt * 17.), fine = wNoise(wearAt * 190.);
  diffuseColor.rgb *= .72 + .5 * broad;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .045, .022), smoothstep(.6, .66, wFbm(wearAt * 29. + 9.)) * .65);
  diffuseColor.rgb *= .92 + .16 * fine;
`

type XYZ = [number, number, number]

// Surface conduit from the run along the stair wall (shell2f.py) to each lantern, the fan and the booth switches.
function wiring() {
  // Not in the light bake: a little of their own colour stands in for the lamps.
  const skin = (color: string, roughness: number, metalness = 0) => new T.MeshStandardMaterial({ name: 'br-fitout',
    color, roughness, metalness, emissive: new T.Color(color).multiplyScalar(.16) })
  const steel = skin('#6f685c', .55, .4), tin = skin('#8a8472', .5, .35), china = skin('#cfc6ae', .25), iron = skin('#3a2a20', .65, .5)
  const sorted = new Map<T.Material, T.BufferGeometry[]>()
  const add = (shape: T.BufferGeometry, finish: T.Material, at: XYZ) => {
    if (!sorted.has(finish)) sorted.set(finish, [])
    sorted.get(finish)!.push(shape.translate(...at))
  }
  const up = slab - .009, under = beamLow - .009
  const run = (...points: XYZ[]) => {
    for (let i = 1; i < points.length; i++) {
      const a = new T.Vector3(...points[i - 1]), along = new T.Vector3(...points[i]).sub(a), length = along.length()
      const unit = along.clone().normalize(), mid = a.clone().addScaledVector(along, .5)
      const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), unit)
      add(new T.CylinderGeometry(.009, .009, length + .008, 8).applyQuaternion(turn), steel, mid.toArray())
      if (Math.abs(unit.y) > .01) continue
      // Saddles screwed down along the level runs.
      for (let d = .16; d < length - .08; d += .46)
        add(new T.BoxGeometry(.016, .012, .034).rotateY(Math.atan2(-unit.z, unit.x)), tin, a.clone().addScaledVector(unit, d).setY(points[i][1] + .003).toArray())
    }
  }
  // A run north or south at x, dipping under whichever beam it meets.
  const cross = (x: number, from: number, to: number) => {
    const way = Math.sign(to - from), points: XYZ[] = [[x, up, from]]
    for (const z of [...beams].sort((a, b) => way * (a - b))) {
      const near = z - way * beamHalf, far = z + way * beamHalf
      if (way * (near - from) <= 0 || way * (to - far) <= 0) continue
      points.push([x, up, near - way * .05], [x, under, near - way * .008], [x, under, far + way * .008], [x, up, far + way * .05])
    }
    run(...points, [x, up, to])
  }
  const junction = (x: number, z: number) => {
    add(new T.CylinderGeometry(.038, .042, .026, 18), tin, [x, slab - .013, z])
    add(new T.CylinderGeometry(.03, .03, .006, 18), steel, [x, slab - .029, z])
    for (const side of [-.019, .019]) add(new T.SphereGeometry(.004, 8, 4), iron, [x + side, slab - .032, z])
  }
  // Where a run goes through a partition: a china tube let into each face.
  const bush = (x: number, z: number) => {
    for (const face of z < passage ? [north + 1.58, north + 1.66] : [north + 2.42, north + 2.5])
      add(new T.CylinderGeometry(.019, .019, .018, 14).rotateX(Math.PI / 2), china, [x, up, face])
  }
  const [trunk, feed] = [north + 2.05, -2.4]
  // Up from the stair wall's run and along the passage.
  run([feed, floorY(2) + 2.38, north + .02], [feed, up, north + .07])
  cross(feed, north + .07, trunk)
  run([feed, up, trunk], [lanterns[2].x, up, trunk])
  junction(feed, trunk)
  for (const fan of items('ceilfan')) {
    cross(fan.x, trunk, fan.z - .08)
    junction(fan.x, trunk)
  }
  // The south rooms' lanterns, straight off the passage.
  for (const lamp of lanterns.filter(l => l.z > passage)) {
    cross(lamp.x, trunk, lamp.z)
    junction(lamp.x, trunk)
    bush(lamp.x, lamp.z)
  }
  // The booths: in to the switch drop beside each door (brothel2f.py booth), then on to the lantern.
  const booths = [...items('boothwest').map(b => ({ x: b.x + .54, z: b.z + .76 })), ...items('booth').map(b => ({ x: b.x + .56, z: b.z + .76 }))]
  for (const lamp of lanterns.filter(l => l.z < passage)) {
    const drop = booths.reduce((a, b) => Math.abs(a.x - lamp.x) < Math.abs(b.x - lamp.x) ? a : b)
    cross(drop.x, trunk, drop.z)
    run([drop.x, up, drop.z], [lamp.x, up, drop.z])
    cross(lamp.x, drop.z, lamp.z)
    junction(drop.x, trunk)
    junction(drop.x, drop.z)
    bush(drop.x, lamp.z)
  }
  // The china rose and iron hook that each lantern hangs from.
  for (const { x, z } of lanterns) {
    add(new T.CylinderGeometry(.052, .036, .022, 24), china, [x, slab - .011, z])
    add(new T.TorusGeometry(.037, .004, 6, 24).rotateX(Math.PI / 2), china, [x, slab - .022, z])
    add(new T.CylinderGeometry(.0035, .0035, .035, 8), iron, [x + .012, slab - .036, z])
    add(new T.TorusGeometry(.014, .0032, 8, 20, Math.PI * 1.55), iron, [x + .012, slab - .066, z])
  }
  const g = new T.Group()
  for (const [finish, shapes] of sorted) {
    const mesh = new T.Mesh(mergeGeometries(shapes), finish)
    mesh.receiveShadow = true
    g.add(mesh)
  }
  weather(g, 'brwire', grime)
  return tag(g, 'room-ceiling')
}

// The booths' boards lie over the shade that furnishing lays on the tiles, so it is laid again on top of them.
function boothShade() {
  const g = new T.Group()
  for (const { x, z, wide, deep } of items('ironbed', 'ironbed2', 'nightstool', 'mirrorstand', 'mirrordresser')) {
    if (z > passage) continue
    const shade = contactShadow(wide * 1.14, deep * 1.1, floorY(2) + .012)
    shade.position.x = x
    shade.position.z = z
    g.add(shade)
  }
  return g
}

export function wearBrothel(shell: T.Object3D) {
  weather(shell, 'brfloor', floor, name => name === 'sh2-floor')
  weather(shell, 'brceil', ceiling, name => name === 'sh2-ceil')
  for (const part of [wiring(), boothShade()]) {
    part.traverse(o => { o.userData.excludeFromBake = true })
    shell.add(part)
  }
}
