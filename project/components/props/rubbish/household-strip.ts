import * as T from 'three'
import { scrap } from '../ground'
import { filmBag } from './film-bag'

// A single row along Z, +X into the lane. Each child rests independently on the paving.
// Length .5 to 1.1 m, available depth .16 to .3 m. Keep the handles inside the same space as the bag.
export function householdStrip(length: number, depth: number, r: () => number) {
  const row = new T.Group()
  const colours = ['#46444a', '#d9d3cb', '#3f5f8a', '#c4552f', '#6f7d5a']
  const count = Math.max(2, Math.round(length / .245))
  const loose = Math.floor(r() * count)
  const weights = Array.from({ length: count }, (_, i) => i === loose ? .6 : .88 + r() * .32)
  const unit = length / weights.reduce((a, b) => a + b)
  let start = -length / 2
  for (const [i, weight] of weights.entries()) {
    const span = unit * weight
    const item = new T.Group()
    if (i === loose) {
      const kind = (['can', 'card', 'film', 'wrapper'] as const)[Math.floor(r() * 4)]
      const waste = scrap(kind, Math.floor(r() * 100000))
      waste.rotation.y = (r() - .5) * 1.6
      item.add(waste)
    } else {
      const tied = count === 2 || i === (loose + 1) % count || r() < .42
      const rise = tied ? .061 + r() * .024 : .026 + r() * .025
      const width = depth * (.32 + r() * .1)
      const tint = colours[Math.floor(r() * colours.length)]
      filmBag(item, {
        at: new T.Vector3(0, rise * .72, 0),
        half: [width, rise, span * (.31 + r() * .1)],
        turn: new T.Euler(0, (r() - .5) * .8, 0),
        tint, inside: r() < .5 ? '#574d3b' : '#928674', tied, floor: 0,
      }, [p => Math.abs(p.x) > depth * .49 || Math.abs(p.z) > span * .49], r)
    }

    // Fit the actual turned outline, including curled corners and loose film.
    const bounds = new T.Box3().setFromObject(item, true)
    const size = bounds.getSize(new T.Vector3())
    const scale = Math.min(1, (depth - .006) / size.x, (span - .008) / size.z)
    item.scale.setScalar(scale)
    item.position.set(
      .003 + r() * (depth - .006 - size.x * scale) - bounds.min.x * scale,
      -bounds.min.y * scale,
      start + .004 + r() * (span - .008 - size.z * scale) - bounds.min.z * scale,
    )
    row.add(item)
    start += span
  }
  return row
}
