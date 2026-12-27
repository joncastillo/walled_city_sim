import * as T from 'three'
import { random } from '../../../../engine/objects'
import { bare, broken } from './finishes'

// The outside corner of a box wall, rounded by coats of paint and knocked away in places to the coarse render.
// The wall's own box is cut back, so the break shows in the outline. Metres throughout. Damage is invented.
export type Face = '+x' | '-x' | '+y' | '-y' | '+z' | '-z'

const axes = { x: 0, y: 1, z: 2 } as const
const parse = (face: Face) => ({ axis: axes[face[1] as keyof typeof axes], sign: face[0] === '+' ? 1 : -1 })
const radius = .004, step = .014

type Options = {
  // The stretch of the edge that is worked, measured from the middle of the wall along the edge.
  from: number, to: number, seed: number,
  // The deepest a knock goes into either face. Decals and patches must keep this far from the edge.
  deepest?: number, tint?: string
}

// How far the corner is cut back at each station along the edge.
function profile(stations: number[], { from, to, seed, deepest = .02 }: Options) {
  const r = random(seed)
  // Knocks come in clusters, thickest low down where loads are carried through, each a long break with nicks in it.
  const knocks = Array.from({ length: Math.max(2, Math.round((to - from) * 2.5)) }, () => {
    const centre = from + (to - from) * r() ** 1.5
    return Array.from({ length: 2 + Math.floor(r() * 4) }, () => ({
      at: centre + (r() - .5) * .16, half: .03 + .09 * r() ** 2, deep: deepest * (.3 + .7 * r()),
    }))
  }).flat()
  return stations.map(t => {
    const jag = .55 + .45 * r(), middle = .42 + .5 * r()
    // Die away at both ends, so that the box closes without a cap.
    const ease = T.MathUtils.clamp(Math.min(t - from, to - t) / .03, 0, 1)
    // Old paint and grit leave no length of the edge quite straight.
    let cut = radius * (.6 + .9 * r())
    for (const k of knocks) {
      const far = Math.abs(t - k.at) / k.half
      if (far < 1) cut = Math.max(cut, k.deep * Math.sqrt(1 - far * far) * jag)
    }
    cut = Math.min(cut, deepest) * ease
    // A sound edge is a quarter round; a broken one is rough and hollow.
    return { cut, middle: cut > radius * 1.6 ? middle : .29 }
  })
}

export function brokenArris(wall: T.Mesh, faces: [Face, Face], options: Options) {
  const [a, b] = faces.map(parse)
  const along = 3 - a.axis - b.axis
  const { width, height, depth } = (wall.geometry as T.BoxGeometry).parameters
  const size = [width, height, depth], length = size[along]
  const count = Math.ceil(length / step)
  const segments = [1, 1, 1]
  segments[along] = count
  const stations = Array.from({ length: count + 1 }, (_, i) => length * (i / count - .5))
  const shape = profile(stations, options)

  // Pull the two faces back from the corner. They stay flat, so the finish on them does not shift.
  const geometry = new T.BoxGeometry(width, height, depth, ...segments)
  const position = geometry.attributes.position, normal = geometry.attributes.normal
  const corner = [a, b].map(f => f.sign * size[f.axis] / 2)
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getComponent(i, a.axis) - corner[0]) > 1e-5) continue
    if (Math.abs(position.getComponent(i, b.axis) - corner[1]) > 1e-5) continue
    const { cut } = shape[Math.round((position.getComponent(i, along) / length + .5) * count)]
    if (Math.abs(normal.getComponent(i, a.axis)) > .5) position.setComponent(i, b.axis, corner[1] - b.sign * cut)
    else if (Math.abs(normal.getComponent(i, b.axis)) > .5) position.setComponent(i, a.axis, corner[0] - a.sign * cut)
  }
  wall.geometry.dispose()
  wall.geometry = geometry

  // Line the gap. Each station has a point on face a, one between, and one on face b.
  const point = (i: number, k: number) => {
    const { cut, middle } = shape[i]
    const inA = k === 0 ? 0 : k === 1 ? cut * middle : cut
    const inB = k === 0 ? cut : k === 1 ? cut * middle : 0
    const p = [0, 0, 0]
    p[a.axis] = corner[0] - a.sign * inA
    p[b.axis] = corner[1] - b.sign * inB
    p[along] = stations[i]
    return new T.Vector3(...p)
  }
  const smooth = (k: number) => {
    const n = [0, 0, 0]
    n[a.axis] = a.sign * (2 - k)
    n[b.axis] = b.sign * k
    return new T.Vector3(...n).normalize()
  }
  // Wind each triangle to face out of the corner, whichever pair of faces this is.
  const out = smooth(1)
  type Part = { position: number[], normal: number[], uv: number[], color: number[] }
  const part = (): Part => ({ position: [], normal: [], uv: [], color: [] })
  const sound = part(), chipped = part(), core = part()
  for (let i = 0; i < count; i++) {
    const deep = Math.max(shape[i].cut, shape[i + 1].cut)
    if (!deep) continue
    const list = deep <= radius * 1.6 ? sound : deep < .016 ? chipped : core
    for (let k = 0; k < 2; k++) {
      for (let tri of [[[i, k], [i + 1, k], [i + 1, k + 1]], [[i, k], [i + 1, k + 1], [i, k + 1]]]) {
        let points = tri.map(([s, j]) => point(s, j))
        const facet = new T.Triangle(...points as [T.Vector3, T.Vector3, T.Vector3]).getNormal(new T.Vector3())
        if (facet.lengthSq() === 0) continue
        if (facet.dot(out) < 0) {
          tri = [tri[0], tri[2], tri[1]]
          points = [points[0], points[2], points[1]]
          facet.negate()
        }
        tri.forEach(([s, j], v) => {
          list.position.push(...points[v].toArray())
          list.normal.push(...(list === sound ? smooth(j) : facet).toArray())
          // The box's middle of a panel: no edge wear is painted on top of the modelled break.
          if (list === sound) list.uv.push(.5, .5)
          else list.uv.push(stations[s] * 2, j * .02)
          // The hollow of a knock sits in its own shade; the two lips catch the light.
          const tone = j === 1 ? .72 : 1.15
          list.color.push(tone, tone, tone)
        })
      }
    }
  }
  const finishes = [[sound, wall.material], [chipped, broken(options.tint)], [core, bare(options.tint)]] as const
  for (const [list, material] of finishes) {
    if (!list.position.length) continue
    const lining = new T.BufferGeometry()
    for (const name of ['position', 'normal', 'uv', 'color'] as const) {
      if (name === 'color' && list === sound) continue
      lining.setAttribute(name, new T.Float32BufferAttribute(list[name], name === 'uv' ? 2 : 3))
    }
    const mesh = new T.Mesh(lining, material)
    mesh.position.copy(wall.position)
    mesh.rotation.copy(wall.rotation)
    mesh.userData.doc = wall.userData.doc
    wall.parent!.add(mesh)
  }
}
