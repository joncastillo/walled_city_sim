import * as T from 'three'
import { random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type BroomKind = 'grass' | 'twig' | 'plastic'

const looks = {
  grass: { count: 330, spread: .17, top: .33, neck: .024, gauge: .0021, tones: ['#c5a365', '#a98548', '#d9bf86', '#8f7040'] },
  twig: { count: 150, spread: .12, top: .46, neck: .026, gauge: .0024, tones: ['#6d4d2b', '#8a6538', '#54391f', '#9b7a49'] },
  plastic: { count: 260, spread: .145, top: .15, neck: .1, gauge: .0016, tones: ['#b3271f', '#c8382b', '#9c1f1a', '#d04a3a'] },
}

const dust = new T.Color('#4a3d2e')

// One tapering fibre that bends outward as it falls.
function fibre(from: T.Vector3, to: T.Vector3, bow: number, gauge: number, tone: T.Color) {
  const middle = from.clone().lerp(to, .5).add(new T.Vector3(Math.sign(to.x - from.x) * -bow, 0, 0))
  const tube = new T.TubeGeometry(new T.QuadraticBezierCurve3(from, middle, to), 4, gauge, 3)
  const colors = new Float32Array(tube.attributes.position.count * 3)
  // Five rings of four: the last two have dragged the floor and hold its dust and damp.
  const shade = new T.Color()
  for (let i = 0; i < colors.length / 3; i++) shade.copy(tone).lerp(dust, Math.max(0, Math.floor(i / 4) / 4 - .4) * 1.15).toArray(colors, i * 3)
  tube.setAttribute('color', new T.BufferAttribute(colors, 3))
  return tube
}

// Bamboo, painted once per colour: fibres along its length, freckles, and grime from the hands.
const canes = new Map<string, T.MeshStandardMaterial>()
function bamboo(color: string, roughness: number) {
  let made = canes.get(color)
  if (made) return made
  const map = canvasMap(64, 512, c => {
    const r = random(41)
    c.fillStyle = color
    c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = ['#f3dda02e', '#4a321830', '#7a5a2a38'][i % 3]
      c.fillRect(r() * 64, r() * 512, .6 + r() * 1.4, 20 + r() * 150)
    }
    for (let i = 0; i < 340; i++) {
      c.fillStyle = i % 4 ? '#3a26124a' : '#1f140a80'
      c.beginPath()
      c.ellipse(r() * 64, r() * 512, .5 + r() * 1.6, 1 + r() * 5, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  canes.set(color, made = new T.MeshStandardMaterial({ map, roughness }))
  return made
}

// A flattened loop round the head, squarer than an ellipse so the cord lies on both broad faces.
function band(x: number, y: number, wide: number, deep: number, radius: number) {
  const points = Array.from({ length: 20 }, (_, i) => {
    const a = i / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    return new T.Vector3(x + Math.sign(c) * Math.abs(c) ** .6 * wide, y, Math.sign(s) * Math.abs(s) ** .7 * deep)
  })
  return new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 40, radius, 4, true)
}

// Head rests at the origin and the handle leans a little towards +X. Give a hair colour for a broom that has been
// sweeping up after a barber: cut ends stay caught low in the head.
export function broom(seed = 79, kind: BroomKind = 'grass', hair?: string) {
  const g = new T.Group(), r = random(seed), look = looks[kind], grass = kind === 'grass'
  const axis = (y: number) => .079 * (y - .187)
  const end = 1.413, start = look.top - .12
  const cane = bamboo(kind === 'plastic' ? '#d7c9a0' : '#a98a4b', .55)
  rod(g, [axis(start), start, 0], [axis(end), end, 0], .0125, cane, 12)
  if (kind !== 'plastic') for (let y = look.top + .12; y < end; y += .19 + r() * .05)
    rod(g, [axis(y), y - .003, 0], [axis(y), y + .003, 0], .0144, '#8b6c35', 12)
  const tones = look.tones.map(tone => new T.Color(tone))
  const parts: T.BufferGeometry[] = []
  // Grass is tied in hanks, so its tips part into tufts.
  const HANKS = 9
  for (let i = 0; i < look.count; i++) {
    const across = (i + r()) / look.count * 2 - 1, deep = r() * 2 - 1
    const round = Math.sqrt(Math.max(0, 1 - across * across * .7))
    const hank = Math.floor((across + 1) / 2 * HANKS)
    const gathered = grass ? T.MathUtils.lerp(across, (hank + .5) / HANKS * 2 - 1, .64) : across
    // No two hanks were cut to quite one length.
    const short = grass ? .012 * (1 + Math.sin(hank * 2.4 + seed)) : 0
    // Always swept from the same side, one corner has worn shorter than the other.
    const worn = grass ? .024 * Math.max(0, across) ** 2 : 0
    const from = new T.Vector3(axis(look.top) + across * look.neck, look.top - r() * .03, deep * (kind === 'plastic' ? .018 : look.neck) * round)
    const to = new T.Vector3(gathered * look.spread + (r() - .5) * .02, .002 + r() ** 2 * .04 + short + worn, deep * .034 * round + (r() - .5) * .012)
    const tone = tones[Math.floor(r() * 4)]
    parts.push(fibre(from, to, .02 * Math.abs(across), look.gauge * (.7 + r() * .6), tone))
    // The fine side stalks of the flower head, which give a grass broom its feathery edge.
    if (grass && i % 2) {
      const root = from.clone().lerp(to, .55 + r() * .25)
      const tip = new T.Vector3(root.x + (r() - .5) * .034, Math.max(.002, to.y - .004 + r() * .03), root.z + (r() - .5) * .024)
      parts.push(fibre(root, tip, .004, .00065, tone))
    }
  }
  // Strays that have worked loose from the binding: bent out, or snapped off short.
  for (let i = 0; i < 16; i++) {
    const s = i % 2 ? 1 : -1, snapped = i > 9
    const from = new T.Vector3(axis(look.top) + s * r() * look.neck, look.top - .04 - r() * .05, (r() - .5) * .03)
    const out = grass ? .72 + r() * .38 : .8 + r() * .45
    const to = new T.Vector3(s * look.spread * out, snapped ? look.top * (.3 + r() * .35) : .004 + r() * .06, (r() - .5) * .09)
    parts.push(fibre(from, to, -.012 - r() * .016, look.gauge * (grass ? .42 : .75), tones[i % 4]))
  }
  // The grass's own stems run up round the cane and are bound to it, so the head grows out of the handle.
  if (grass) for (let i = 0; i < 26; i++) {
    const a = (i + r() * .5) / 26 * Math.PI * 2, high = look.top + .07 + r() * .055
    const from = new T.Vector3(axis(look.top) + Math.cos(a) * look.neck * .9, look.top - .02, Math.sin(a) * look.neck * .8)
    const to = new T.Vector3(axis(high) + Math.cos(a) * .0142, high, Math.sin(a) * .0142)
    parts.push(fibre(from, to, 0, .0027 + r() * .001, tones[i % 4]))
  }
  g.add(new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide })))
  if (hair) g.add(caught(random(seed + 5), hair, look.spread, look.top))
  if (kind === 'plastic') {
    const block = new T.Mesh(new T.BoxGeometry(.23, .045, .05), new T.MeshStandardMaterial({ color: '#235a9c', roughness: .45 }))
    block.position.set(axis(.16), .163, 0)
    g.add(block)
    rod(g, [axis(.17), .17, 0], [axis(.26), .26, 0], .019, '#235a9c', 14)
    return g
  }
  // Years of palms have darkened and polished the cane where it is held, and a cord loop hangs it up.
  const held = bamboo(grass ? '#6b4f2c' : '#5a4128', .38)
  for (const [from, to] of [[1.06, 1.24], [.6, .7]]) rod(g, [axis(from), from, 0], [axis(to), to, 0], .01262, held, 12)
  // The cut end of the bamboo is hollow.
  rod(g, [axis(end), end, 0], [axis(end + .0008), end + .0008, 0], .0082, '#2e2113', 12)
  wire(g, [[axis(end - .02), end - .02, .012], [axis(end) + .016, end + .03, .004], [axis(end) + .004, end + .05, -.006],
    [axis(end) - .012, end + .028, -.002], [axis(end - .02), end - .02, -.012]], .0024, '#7a3a28')
  // Rattan and wire bindings, wider where the head opens.
  const binding = new T.MeshStandardMaterial({ color: grass ? '#8d3527' : '#77736a', roughness: .7 })
  const wide = (down: number) => T.MathUtils.lerp(look.neck, look.spread, down / look.top * .8) + .004
  const deep = (down: number) => T.MathUtils.lerp(look.neck, .034, down / look.top) + .003
  const cords: T.BufferGeometry[] = []
  for (let i = 0; i < 9; i++) {
    const down = i < 5 ? .012 + i * .0065 : .075 + (i - 5) * .007, y = look.top - down
    cords.push(band(axis(y), y, wide(down), deep(down), .0027))
  }
  if (grass) {
    for (const up of [.045, .1]) cords.push(band(axis(look.top + up), look.top + up, .0185 - up * .025, .0185 - up * .025, .0026))
    // Stitches taken through the head between the hanks hold it flat.
    for (const face of [-1, 1]) for (let i = 1; i < HANKS; i++) {
      const s = i / HANKS * 2 - 1
      const at = (down: number, lean: number) => new T.Vector3(axis(look.top - down) + (s * .92 + lean) * wide(down), look.top - down, face * (deep(down) + .002))
      for (const lean of [-.045, .045])
        cords.push(new T.TubeGeometry(new T.LineCurve3(at(.068, -lean), at(.102, lean)), 1, .0016, 4))
    }
  }
  g.add(new T.Mesh(mergeGeometries(cords), binding))
  return g
}

// Snipped hair snagged in the lower half of the head, lying on both faces and hooked out past the grass.
function caught(r: () => number, color: string, spread: number, top: number) {
  const strands: T.BufferGeometry[] = []
  for (let i = 0; i < 150; i++) {
    const face = i % 2 ? 1 : -1, y = .006 + r() ** 1.8 * top * .42
    // In pinches, not evenly combed through.
    const clump = [-.62, -.15, .3, .7][Math.floor(r() * 4)]
    const x = (clump + (r() - .5) * r() * .46) * spread * (1 - y / top * .5), z = face * (.028 + r() * .01)
    const turn = r() * Math.PI * 2, long = .008 + r() * .024
    const at = (t: number, bend: number, out: number) => new T.Vector3(x + Math.cos(turn) * long * t - Math.sin(turn) * bend,
      Math.max(.001, y + Math.sin(turn) * long * t + Math.cos(turn) * bend), z + face * out)
    const path = new T.CatmullRomCurve3([at(-.5, 0, 0), at(-.1, (r() - .3) * long * .5, .004 * r()), at(.3, (r() - .5) * long * .4, .002), at(.5, (r() - .7) * long * .5, -.003)])
    strands.push(new T.TubeGeometry(path, 5, .0003 + r() * .0003, 3))
  }
  return new T.Mesh(mergeGeometries(strands), new T.MeshStandardMaterial({ color, roughness: .45 }))
}
