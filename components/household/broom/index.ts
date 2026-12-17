import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type BroomKind = 'grass' | 'twig' | 'plastic'

const looks = {
  grass: { count: 330, spread: .17, top: .33, neck: .024, gauge: .0021, tones: ['#c5a365', '#a98548', '#d9bf86', '#8f7040'] },
  twig: { count: 150, spread: .12, top: .46, neck: .026, gauge: .0024, tones: ['#6d4d2b', '#8a6538', '#54391f', '#9b7a49'] },
  plastic: { count: 260, spread: .145, top: .15, neck: .1, gauge: .0016, tones: ['#b3271f', '#c8382b', '#9c1f1a', '#d04a3a'] },
}

// One tapering fibre that bends outward as it falls.
function fibre(from: T.Vector3, to: T.Vector3, bow: number, gauge: number, tone: T.Color) {
  const middle = from.clone().lerp(to, .5).add(new T.Vector3(Math.sign(to.x - from.x) * -bow, 0, 0))
  const tube = new T.TubeGeometry(new T.QuadraticBezierCurve3(from, middle, to), 4, gauge, 3)
  const colors = new Float32Array(tube.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) tone.toArray(colors, i)
  tube.setAttribute('color', new T.BufferAttribute(colors, 3))
  return tube
}

// Head rests at the origin and the handle leans a little towards +X.
export function broom(seed = 79, kind: BroomKind = 'grass') {
  const g = new T.Group(), r = random(seed), look = looks[kind]
  const axis = (y: number) => .079 * (y - .187)
  const end = 1.413, start = look.top - .12
  const cane = kind === 'plastic' ? '#d7c9a0' : '#a98a4b'
  rod(g, [axis(start), start, 0], [axis(end), end, 0], .0125, cane, 12)
  if (kind !== 'plastic') for (let y = look.top + .12; y < end; y += .19 + r() * .05)
    rod(g, [axis(y), y - .003, 0], [axis(y), y + .003, 0], .0144, '#8b6c35', 12)
  const tones = look.tones.map(tone => new T.Color(tone))
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < look.count; i++) {
    const across = (i + r()) / look.count * 2 - 1, deep = r() * 2 - 1
    const round = Math.sqrt(Math.max(0, 1 - across * across * .7))
    const from = new T.Vector3(axis(look.top) + across * look.neck, look.top - r() * .03, deep * (kind === 'plastic' ? .018 : look.neck) * round)
    const to = new T.Vector3(across * look.spread + (r() - .5) * .02, .002 + r() ** 2 * .05, deep * .034 * round + (r() - .5) * .012)
    parts.push(fibre(from, to, .02 * Math.abs(across), look.gauge * (.7 + r() * .6), tones[Math.floor(r() * 4)]))
  }
  g.add(new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide })))
  if (kind === 'plastic') {
    const block = new T.Mesh(new T.BoxGeometry(.23, .045, .05), new T.MeshStandardMaterial({ color: '#235a9c', roughness: .45 }))
    block.position.set(axis(.16), .163, 0)
    g.add(block)
    rod(g, [axis(.17), .17, 0], [axis(.26), .26, 0], .019, '#235a9c', 14)
    return g
  }
  // Rattan and wire bindings, wider where the head opens.
  const binding = new T.MeshStandardMaterial({ color: kind === 'grass' ? '#8d3527' : '#77736a', roughness: .7 })
  for (let i = 0; i < 9; i++) {
    const down = i < 5 ? .012 + i * .0065 : .075 + (i - 5) * .007, y = look.top - down
    const wide = T.MathUtils.lerp(look.neck, look.spread, down / look.top * .8) + .004
    const ring = new T.Mesh(new T.TorusGeometry(1, .0033 / wide, 5, 26), binding)
    ring.rotation.x = Math.PI / 2
    ring.scale.set(wide, look.neck + .004, wide)
    ring.position.set(axis(y), y, 0)
    g.add(ring)
  }
  return g
}
