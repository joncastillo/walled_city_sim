// Walks between places by itself, so that a phone can be tested with nobody holding it. The game's own rules say
// where she may stand and how high the floor is there, so a way leads up the stairs as well.
export type Spot = { x: number, y: number, z: number }
export type Ground = { open(x: number, z: number, radius: number, y: number): boolean, height(x: number, z: number, from: number): number }

const step = .2, near = .35

// The way from one spot to another, about a step at a time, or nothing where no way leads there. 'most' ends the search.
export function findWay(from: Spot, to: Spot, ground: Ground, most = 200_000): Spot[] | null {
  type Node = Spot & { cost: number, back: Node | null }
  const name = (s: Spot) => Math.round((s.x - from.x) / step) + ',' + Math.round((s.z - from.z) / step) + ',' + Math.round(s.y / .6)
  const left = (s: Spot) => Math.hypot(s.x - to.x, s.z - to.z) + Math.abs(s.y - to.y)
  // Buckets by total length, in tenths of a metre: the shortest is looked at first.
  const waiting: Node[][] = [], best = new Map<string, number>()
  const add = (node: Node) => {
    const key = name(node), at = best.get(key), bucket = Math.round((node.cost + left(node)) * 10)
    if (at !== undefined && at <= node.cost + 1e-6) return
    best.set(key, node.cost)
    ;(waiting[bucket] ??= []).push(node)
    i = Math.min(i, bucket)
  }
  let looked = 0, i = Infinity
  add({ ...from, cost: 0, back: null })
  for (; i < waiting.length; i++) {
    for (let node; (node = waiting[i]?.pop());) {
      if (Math.hypot(node.x - to.x, node.z - to.z) < near && Math.abs(node.y - to.y) < .6) {
        const way: Spot[] = [to]
        for (let n: Node | null = node; n; n = n.back) way.push({ x: n.x, y: n.y, z: n.z })
        return way.reverse()
      }
      if (++looked > most) return null
      for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const x = node.x + dx, z = node.z + dz
        if (!ground.open(x, z, .23, node.y)) continue
        const y = ground.height(x, z, node.y)
        if (Math.abs(y - node.y) > .45) continue
        add({ x, y, z, cost: node.cost + step + Math.abs(y - node.y), back: node })
      }
    }
  }
  return null
}

// The way goes along a grid, so a slanted stretch is a row of right angles. This keeps only the corners that she needs:
// from each one straight on to the farthest that she can walk to, at most 'most' metres away.
export function straighten(way: Spot[], ground: Ground, most = 4): Spot[] {
  const clear = (from: Spot, to: Spot) => {
    const far = Math.hypot(to.x - from.x, to.z - from.z), parts = Math.ceil(far / .1)
    let y = from.y
    for (let i = 1; i <= parts; i++) {
      const x = from.x + (to.x - from.x) * i / parts, z = from.z + (to.z - from.z) * i / parts
      if (!ground.open(x, z, .23, y)) return false
      const next = ground.height(x, z, y)
      if (Math.abs(next - y) > .45) return false
      y = next
    }
    return Math.abs(y - to.y) < .3
  }
  const kept = way.slice(0, 1)
  for (let i = 0; i < way.length - 1;) {
    let next = i + 1
    for (let k = i + 2; k < way.length && Math.hypot(way[k].x - way[i].x, way[k].z - way[i].z) <= most; k++)
      if (clear(way[i], way[k])) next = k
    kept.push(way[i = next])
  }
  return kept
}

// Follows the way through all the places and then rests. Call it every frame: it gives the direction to walk in, of
// length 1, or 0 when there. Somebody may stand in her way, so after three seconds without getting on she is put down
// at the next step.
export function autoWalk(places: Spot[], ground: Ground, log: (text: string) => void) {
  let place = 0, way: Spot[] = [], at = 0, stuck = 0, last = Infinity
  return (pos: Spot, dt: number) => {
    while (at >= way.length) {
      if (place >= places.length) return { x: 0, z: 0, done: true }
      const to = places[place++]
      const found = findWay(pos, to, ground) ?? []
      way = straighten(found, ground)
      at = 0
      log(way.length ? 'walking to place ' + place + ' of ' + places.length + ', ' + Math.round(found.length * step) + ' m' : 'no way to place ' + place + ' of ' + places.length)
    }
    let away = Math.hypot(way[at].x - pos.x, way[at].z - pos.z)
    // On a slow phone one frame carries her further than that, and she would turn round for each corner she passed.
    const reach = Math.max(.12, dt * 2)
    while (away < reach && ++at < way.length) { away = Math.hypot(way[at].x - pos.x, way[at].z - pos.z); last = Infinity; stuck = 0 }
    if (at >= way.length) return { x: 0, z: 0, done: false }
    stuck = away < last - .002 ? 0 : stuck + dt
    last = Math.min(last, away)
    if (stuck > 3) { Object.assign(pos, way[at]); stuck = 0; last = Infinity; return { x: 0, z: 0, done: false } }
    return { x: (way[at].x - pos.x) / away, z: (way[at].z - pos.z) / away, done: false }
  }
}
