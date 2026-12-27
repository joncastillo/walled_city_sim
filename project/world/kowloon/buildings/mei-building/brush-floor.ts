// Wear and litter on the brush works' floor on 9 / F, over the screed laid by brush-finish.ts: worn pale where people
// walk, black with oil and pale with sawdust by the wheels, brown with fibre where the work is done, with offcuts of
// the wooden brush backs and spilt fibre lying on it. Every place is taken from the room's furniture, so the litter
// follows a bench or a wheel that moves. All inferred.
import * as T from 'three'
import { weathered } from '../../../../components/architecture/b1-parts/weather'
import { parts, type Finish, type Parts, type XYZ } from '../../../../components/props/brush-works/kit'
import { random } from '../../../../../engine/objects'
import { furniture } from './layout'
import { floorY, inner, stair, toilets } from './plan'

// The screed's height over the slab, as brush-finish.ts lays it.
const screed = .003

type XZ = [number, number]
// A thing on the floor: its place, the way along its width and the way out from its front. Plan metres.
type Station = { at: XZ, side: XZ, front: XZ }
const facing: Record<string, XZ> = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] }
const out = ({ at, side, front }: Station, u: number, v: number): XZ => [at[0] + side[0] * u + front[0] * v, at[1] + side[1] * u + front[1] * v]

function stations(kind: string): Station[] {
  return furniture(9).filter(([name, , , , , , , look]) => (look ?? name) === kind).map(([, x, z, wall]) => {
    const front = facing[wall]
    return { at: [x, z], side: [front[1], -front[0]], front }
  })
}

// The ways walked, from the stair to the benches and the far wall, as pairs of ends.
const ways: [XZ, XZ][] = [[[-2.2, -2], [-2.9, .1]], [[-2.9, .1], [-6.4, .1]], [[-6.4, .1], [-7.1, 1.7]],
  [[-2.9, .1], [-3.1, 1.9]], [[-4.6, .1], [-4.9, 2.3]]]
const fromWay = (x: number, z: number) => Math.min(...ways.map(([a, b]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}))

const vec = (list: number[][]) => list.map(v => 'vec' + v.length + '(' + v.map(n => n.toFixed(2)).join(',') + ')')
const array = (name: string, type: string, list: number[][]) =>
  type + ' ' + name + '[' + list.length + '];' + vec(list).map((v, i) => name + '[' + i + '] = ' + v + ';').join('')

// 'work' is where fibre dust felts down, 'oil' [x, z, radius] the black patches, 'saw' where each wheel throws.
const glsl = (work: XZ[], oil: number[][], saw: XZ[]) => `
  if (wearUp.y > .7) {
    vec2 p = wearAt.xz;
    float broad = wFbm(wearAt * 1.7 + 3.), middle = wFbm(wearAt * 6.5 + 19.), fine = wFbm(wearAt * 34.);
    float grit = wNoise(wearAt * 190.);
    ${array('work', 'vec2', work)}
    ${array('oil', 'vec3', oil)}
    ${array('saw', 'vec2', saw)}
    ${array('way', 'vec2', ways.flat())}
    float away = 9.;
    for (int i = 0; i < ${ways.length * 2}; i += 2) {
      vec2 a = way[i], b = way[i + 1];
      away = min(away, length(p - a - (b - a) * clamp(dot(p - a, b - a) / dot(b - a, b - a), 0., 1.)));
    }
    float walked = 1. - smoothstep(.1, .6, away + (middle - .5) * .45);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.38, 1.26) + .012, walked * .8);
    // Fibre dust trodden to a brown felt round each place of work.
    float near = 9.;
    for (int i = 0; i < ${work.length}; i++) near = min(near, length((p - work[i]) * vec2(.8, 1.)));
    float felt = (1. - smoothstep(.2, 1.05, near + (broad - .5) * .7)) * smoothstep(.3, .7, middle + .2 * fine);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .095, .045) * (.6 + 1.1 * grit), felt * .8);
    float black = 0.;
    for (int i = 0; i < ${oil.length}; i++) {
      float d = length(p - oil[i].xy) + (middle - .5) * oil[i].z * 1.5;
      black = max(black, 1. - smoothstep(oil[i].z * .45, oil[i].z, d));
    }
    diffuseColor.rgb *= 1. - .68 * black;
    // Spots dropped from brushes and pots.
    float spot = step(.79, wNoise(wearAt * 23. + 7.)) * (1. - smoothstep(.3, 1.2, near));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .02, .01), spot * .7);
    // Sawdust lying over the oil in front of each wheel, ragged at its edge.
    float dust = 0.;
    for (int i = 0; i < ${saw.length}; i++) dust = max(dust, 1. - smoothstep(.08, .55, length(p - saw[i]) + (middle - .5) * .5));
    dust *= smoothstep(.3, .65, fine * .6 + grit * .4);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .22, .1) * (.65 + .7 * grit), dust * .8);
    wearBump = .0015 * felt * fine + .002 * dust * fine;
    wearRough = mix(mix(.72, .42, max(walked * .7, black)), .95, dust);
  }
`

// Lays litter on the floor. Nothing goes through a wall or into the wash rooms.
function scatter(p: Parts, y: number) {
  const { rng } = p, floor = y + screed
  const between = (a: number, b: number) => a + rng() * (b - a)
  const pick = <V>(list: V[]) => list[Math.floor(rng() * list.length)]
  const open = ([x, z]: XZ) => x > inner.west + .05 && x < inner.east - .05 && z > stair.south + .17 && z < inner.south - .05 &&
    !toilets.some(t => x > t.west - .05 && x < t.east + .05 && z > t.north - .05)
  // A place round a centre, thickest at its middle. Most of what falls on a walked way has been kicked off it.
  const round = ([x, z]: XZ, wide: number, deep = wide, power = .8): XZ | undefined => {
    const a = rng() * Math.PI * 2, far = rng() ** power
    const at: XZ = [x + Math.cos(a) * far * wide, z + Math.sin(a) * far * deep]
    if (open(at) && (fromWay(...at) > .22 || rng() < .25)) return at
  }
  // Sets a shape down so that its lowest point rests 'lift' over the screed.
  const rest = (finish: Finish, shape: T.BufferGeometry, [x, z]: XZ, lift = 0) => {
    shape.computeBoundingBox()
    p.add(finish, shape.translate(x, floor - shape.boundingBox!.min.y + lift, z))
  }
  // One length of fibre, open ended to keep the triangles few.
  const strand = (finish: Finish, a: XYZ, b: XYZ, radius: number) => {
    const from = new T.Vector3(...a), along = new T.Vector3(...b).sub(from), long = along.length()
    const shape = new T.CylinderGeometry(radius * .7, radius, long, 3, 1, true).translate(0, long / 2, 0)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize()))
    p.add(finish, shape.translate(...a))
  }
  // A loose fibre lying with a kink in it, one end sometimes sprung up off the floor.
  const fibre = (finish: Finish, [x, z]: XZ, long: number, turn = rng() * Math.PI * 2) => {
    const bend = turn + between(-.7, .7), h = floor + between(.0007, .0022), up = rng() < .12 ? long * .25 : 0
    const mid: XYZ = [x + Math.cos(turn) * long / 2, h, z + Math.sin(turn) * long / 2]
    strand(finish, [x, h, z], mid, .0009)
    strand(finish, mid, [mid[0] + Math.cos(bend) * long / 2, h + up, mid[2] + Math.sin(bend) * long / 2], .0009)
  }
  const curl = new T.TorusGeometry(.012, .0022, 3, 10, 4.6).rotateX(Math.PI / 2)
  const fleck = new T.CircleGeometry(1, 3).rotateX(-Math.PI / 2)
  const shaving = (at: XZ) => {
    const size = between(.55, 1.35)
    rest(pick<Finish>(['wood', 'wood', 'darkwood']), curl.clone().scale(size, 1.6, size).rotateY(rng() * 7), at)
  }
  const sawdust = (at: XZ) => {
    const size = between(.0015, .005)
    rest(pick<Finish>(['dust', 'dust', 'wood']), fleck.clone().scale(size, 1, size * between(.5, 1)).rotateY(rng() * 7), at, rng() * .0012)
  }
  // What the saw and the wheel take off a brush back: its rounded ends, square ends, wedges and thin slivers.
  const outline = (kind: number) => {
    const s = new T.Shape()
    if (kind === 0) {
      const half = between(.022, .03), long = between(.012, .032)
      s.moveTo(-half, 0)
      s.lineTo(half, between(-.004, .004))
      s.absellipse(0, 0, half, long, 0, Math.PI, false, 0)
    } else {
      const [wide, deep] = kind === 1 ? [between(.035, .058), between(.01, .028)]
        : kind === 2 ? [between(.025, .06), between(.016, .035)] : [between(.06, .13), between(.004, .011)]
      s.moveTo(-wide / 2, -deep / 2)
      s.lineTo(wide / 2, -deep / 2 + between(-.003, .003))
      if (kind !== 2) s.lineTo(wide / 2 - between(0, .008), deep / 2)
      s.lineTo(-wide / 2 + between(0, .006), deep / 2 * between(.6, 1.2))
    }
    return s
  }
  const solid = (shape: T.Shape, thick: number) => new T.ExtrudeGeometry(shape,
    { depth: thick, curveSegments: 6, bevelThickness: .0012, bevelSize: .0012, bevelSegments: 1 }).rotateX(-Math.PI / 2)
  const offcut = (at: XZ, lift = 0) => {
    const kind = Math.floor(rng() * 4), thick = kind === 3 ? between(.003, .007) : between(.014, .021)
    const shape = solid(outline(kind), thick)
    shape.center()
    // Most lie flat, some have landed on a cut side, and a few are propped on their neighbours.
    const fall = rng()
    shape.rotateX(fall < .18 ? Math.PI / 2 : fall < .28 ? between(-.4, .4) : 0).rotateY(rng() * 7)
    // Fresh cuts are pale; what has been walked on for weeks is grey or dark.
    rest(pick<Finish>(['wood', 'wood', 'wood', 'darkwood', 'worn']), shape, at, lift)
    if (kind !== 3 && !lift) p.shade(.075, .075, [at[0], floor + .0005, at[1]], true)
  }
  // A spoiled back thrown out whole, its holes for the tufts half drilled.
  const spoiled = (at: XZ) => {
    const back = new T.Shape(), long = .055, half = .026
    back.moveTo(-long, -half)
    back.absarc(long, 0, half, -Math.PI / 2, Math.PI / 2, false)
    back.absarc(-long, 0, half, Math.PI / 2, Math.PI * 1.5, false)
    const turn = rng() * Math.PI * 2, thick = .019
    rest('wood', solid(back, thick).rotateY(turn), at)
    const done = 6 + Math.floor(rng() * 14), c = Math.cos(turn), s = Math.sin(turn)
    for (let i = 0; i < done; i++) {
      const u = (Math.floor(i / 3) - 3) * .0165, v = (i % 3 - 1) * .013
      // Just clear of the top face, which stands a bevel over the depth.
      p.add('black', new T.CircleGeometry(.0042, 8).rotateX(-Math.PI / 2)
        .translate(at[0] + u * c + v * s, floor + thick + .0026, at[1] - u * s + v * c))
    }
    p.shade(.19, .12, [at[0], floor + .0005, at[1]], true)
  }
  const times = (count: number, centre: XZ, wide: number, deep: number, power: number, drop: (at: XZ) => void) => {
    for (let i = 0; i < count; i++) {
      const at = round(centre, wide, deep, power)
      if (at) drop(at)
    }
  }
  return { rng, floor, between, pick, open, round, strand, fibre, shaving, sawdust, offcut, spoiled, times }
}

function litter(y: number) {
  const p = parts(1989), s = scatter(p, y), { between, pick, strand, fibre, shaving, sawdust, offcut, spoiled, times } = s
  // By each wheel: sawdust thrown forward, offcuts dropped in a heap by the worker's hand and kicked about.
  for (const wheel of stations('brushwheel')) {
    times(1700, out(wheel, -.14, .42), .5, .5, 1, sawdust)
    times(380, out(wheel, -.14, .24), .36, .22, .7, sawdust)
    const heap = out(wheel, .33, .27)
    for (let i = 0; i < 34; i++) {
      const at = s.round(heap, .11, .11, .7)
      if (at) offcut(at, i < 14 ? 0 : Math.max(0, .03 - Math.hypot(at[0] - heap[0], at[1] - heap[1]) * .25) * s.rng())
    }
    times(46, out(wheel, .05, .4), .62, .5, .8, offcut)
    times(3, out(wheel, -.02, .56), .34, .12, .8, spoiled)
    times(45, out(wheel, -.1, .38), .45, .35, .8, shaving)
    times(120, out(wheel, -.14, .36), .45, .4, .9, at => fibre(pick<Finish>(['bristle', 'fibre']), at, between(.012, .035)))
  }
  // By the sacks: hanks of fibre that slid out, loose strands drawn after them, and jute shed by the sacking.
  for (const sack of stations('bristlesacks')) {
    for (const [u, v] of [[.5, .1], [.26, .38], [-.12, .43], [-.47, .17], [.05, .56]] as XZ[]) {
      const [x, z] = out(sack, u, v), turn = between(0, Math.PI), c = Math.cos(turn), d = Math.sin(turn)
      if (!s.open([x, z])) continue
      const finish: Finish = pick<Finish>(['bristle', 'bristle', 'fibre']), long = between(.09, .14)
      // A bundle tied at the middle, its ends splayed.
      for (let i = 0; i < 80; i++) {
        const side = between(-1, 1), high = s.floor + .001 + s.rng() * .017 * (1 - Math.abs(side))
        const end = (reach: number, spread: number): XYZ => [x + c * reach - d * spread, high, z + d * reach + c * spread]
        const waist = end(0, side * .008)
        strand(finish, end(-long / 2 * between(.75, 1.05), side * between(.012, .03)), waist, .0009)
        strand(finish, waist, end(long / 2 * between(.75, 1.05), side * between(.012, .03)), .0009)
      }
      for (const k of [-.003, .003]) {
        const tie = (spread: number, high: number): XYZ => [x + c * k - d * spread, s.floor + high, z + d * k + c * spread]
        strand('cord', tie(-.013, .002), tie(0, .019), .0016)
        strand('cord', tie(0, .019), tie(.013, .002), .0016)
      }
      p.shade(.17, .17, [x, s.floor + .0005, z], true)
    }
    times(480, out(sack, 0, .28), .62, .36, .8, at => fibre(pick<Finish>(['bristle', 'bristle', 'fibre']), at, between(.03, .09)))
    times(70, out(sack, .1, .22), .5, .3, .9, at => fibre('cord', at, between(.02, .06)))
    times(260, out(sack, 0, .3), .55, .35, 1, sawdust)
    times(16, out(sack, -.1, .42), .6, .3, .9, offcut)
  }
  // Under and round the benches and the tester: clippings from trimming, shavings and the odd cut end.
  for (const bench of [...stations('brushtable'), ...stations('brushtester')]) {
    const middle = out(bench, 0, 0)
    times(420, middle, .85, .75, 1.5, at => fibre(pick<Finish>(['bristle', 'bristle', 'fibre']), at, between(.015, .048)))
    times(36, middle, .75, .65, 1.2, shaving)
    times(11, middle, .75, .65, 1, offcut)
  }
  return p.build('brush-floor-litter')
}

export function brushFloor(shell: T.Group) {
  const wheels = stations('brushwheel'), benches = stations('brushtable'), sacks = stations('bristlesacks')
  const work = [...benches, ...wheels, ...stations('brushtester')].map(s => out(s, 0, 0)).concat(sacks.map(s => out(s, 0, .3)))
  // Under each wheel's bearing, and spots by the makers and the side bench.
  const oil = [...wheels.map(w => [...out(w, -.05, .3), .3]), [-5.7, -.75, .12], [-3.5, -.6, .09], [-7.3, 1.9, .14]]
  const wear = glsl(work, oil, wheels.map(w => out(w, -.14, .42)))
  shell.traverse(o => {
    if (o instanceof T.Mesh && !Array.isArray(o.material) && o.material.name === 'brush-screed')
      o.material = weathered(o.material, 'brushfloor', wear)
  })
  const g = litter(floorY(9))
  g.userData.storey = 9
  g.traverse(o => {
    o.userData.excludeFromBake = true
    // Only the wood stands high enough to throw a shadow worth drawing.
    if (o instanceof T.Mesh) o.castShadow = /wood|worn/.test((o.material as T.Material).name)
  })
  shell.add(g)
}
