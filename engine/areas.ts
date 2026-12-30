import { areaMemory, type SharedCost } from './area-memory.ts'
import type { Box3, BufferGeometry, Object3D } from 'three'

// Decides, before anything is built, which areas of the world a device can hold, and builds the others when the player
// comes near them. Each area says how many megabytes of shapes it holds, so nothing has to be built to find out.
//
// Hiding what is out of sight does not help a phone: it runs out of memory while the page builds the world. On
// 2026-12-25 an iPhone 14 Pro Max closed most loads with 450 MB of shapes, of which 320 MB stood in places the player
// was not in.
export type Area = {
  id: string
  // Megabytes of shapes. tools/check-areas.mjs builds each area and checks this number.
  mb: number
  // Textures charged in this figure whose exact keys are known after the first load.
  shared?: SharedCost
  // Desktop files can share pictures. The listed cost is an upper bound until the first read.
  estimated?: boolean
  // An early download is about to tell us which pictures it shares.
  pricing?: boolean
  // How many metres from it the spot is. 0 inside.
  // 'y' is the height of the ground she stands on.
  away(x: number, z: number, y: number): number
  // It must stand by the time the player is this near, as it comes into view there.
  near: number
  // Only something to look at. She can walk there without it, so it is left out where there is no room for it.
  spare?: true
  // Built by code on the main thread. Keep nearby characters through swaps when possible.
  procedural?: true
  // Whether all of it is behind her. It then comes later and goes sooner than what is in front.
  behind?(at: Spot): boolean
  // How many metres farther it counts because it looks small from there. What fills her view comes first.
  small?(at: Spot): number
  // Optional order for geometry that is grouped by position instead of visibility.
  priority?(at: Spot): number
  bounds?: Box3
  essential?(at: Spot): boolean
}
// 'faceX, faceZ' is the horizontal direction she looks. 'faceY' is the vertical component of her view direction.
export type Spot = { x: number, z: number, y?: number, faceX?: number, faceZ?: number, faceY?: number, eyeY?: number,
  ceiling?: number, sees?: (bounds: Box3) => boolean }
export const awayFrom = (area: Area, at: Spot) => area.away(at.x, at.z, at.y ?? 0)
// How soon she will see it, as a distance: what is behind her counts as this many metres farther.
const turning = 3
const until = (area: Area, at: Spot) => area.essential?.(at) ? awayFrom(area, at) - 1000 : area.priority?.(at) ??
  (awayFrom(area, at) + (area.behind?.(at) ? turning : 0) + (area.small?.(at) ?? 0))

// Megabytes of shapes under a root.
export function weigh(root: Object3D) {
  const seen = new Set<unknown>()
  let bytes = 0
  root.traverse(one => {
    const shape = (one as { geometry?: BufferGeometry }).geometry
    if (shape) for (const values of [shape.index, ...Object.values(shape.attributes)]) {
      const array = values && 'array' in values ? values.array : undefined
      if (!array || seen.has(array)) continue
      seen.add(array)
      bytes += array.byteLength
    }
  })
  return bytes / 2 ** 20
}

// The areas to build at the start. With all the room in the world that is all of them. Otherwise the one the player
// stands in, as there would be nothing to stand on, and then those near enough to come into view, while they fit.
// No area may be larger than the room of the smallest device (tools/areas.test.mjs): a link can start in it.
export function planAreas<A extends Area>(areas: readonly A[], at: Spot, room: number, capSpare = false) {
  const away = (area: A) => awayFrom(area, at), now: A[] = []
  let left = room
  for (const area of [...areas].sort((a, b) => until(a, at) - until(b, at))) {
    const distance = away(area)
    if (room !== Infinity && !area.essential?.(at) && (distance > 0 || capSpare && area.spare) &&
        (distance >= area.near || area.mb > left)) continue
    now.push(area)
    left -= area.mb
  }
  return { now, later: areas.filter(area => !now.includes(area)), left }
}

// The first plan uses the sizes in the manifest, before texture identities are known.
// Settle those reservations as the pieces come in. A preload can spend the balance
// on another round before the player arrives. Other modes leave it for the walk.
export function settleAreaPlan<A extends Area>(plan: { now: A[], later: A[], left: number }, at: Spot, preload: boolean) {
  const memory = areaMemory(), retry = new Set<A>()
  return (area: A, built = true) => {
    plan.left += area.mb - (built ? memory.add(area) : 0)
    if (!built) retry.add(area)
    if (area !== plan.now.at(-1)) return
    if (preload && plan.left > 0 && plan.later.length) {
      const more = planAreas(plan.later, at, plan.left, true)
      plan.now.push(...more.now)
      plan.later = more.later
      plan.left = more.left
      if (more.now.length) return
    }
    // The caller walks the growing list. Remove failures only after its last
    // pass and let the normal bounded streaming retries deal with them.
    if (retry.size) {
      plan.now = plan.now.filter(one => !retry.has(one))
      plan.later.push(...retry)
    }
  }
}

// Builds the areas that were left for later, one at a time and the nearest first:
// - one the player comes near, letting go of far ones if it does not fit;
// - and, while nothing else is going on, whatever still fits with a margin, so that the world grows around the player.
// 'build' may take many frames. One that fails is tried again after a pause, as a phone can be offline for a moment.
// The third time it is reported with 'failed' and given up, so that the player is not held at its edge for good.
// A phone is busiest right after the start and after each area, so there is a rest before the next one, unless the player
// is nearly there.
const margin = .2, rest = 2500, quiet = 6000, tries = 3
// 'soon' hears which areas are likely next, the nearest first, so that their files can be on the way already.
const likely = 12, sooner = 3
// Metres, and milliseconds between two such swaps. Each one costs memory for a while, as the browser clears up late:
// with 150 ms an iPhone 14 Pro Max reached 1,513 MB on a walk that took 1,422 MB before (2026-12-26).
const clearly = 1.7, between = 600
// So the wait goes by how much is swapped: small things wait less, and what she already sees waits a third as long. On the
// same walk that brought 109 pieces in 20 s and not 75, for a peak of 1,361 MB (2026-12-26).
const least = .15, inSight = 1
// Milliseconds between two frames, on the whole, that leave time for more than what is needed.
const easy = 36
const recentlySeen = 12000
export function areasAhead<A extends Area>({ now, later, left, room, build, drop, failed, soon, pause = 3000, arrivalRest = rest,
  pollInterval = 0, retainWithin = 0, turnAhead = false }: {
  now: readonly A[], later: readonly A[], left: number, room: number,
  build: (area: A) => Promise<void>, drop: (area: A) => void, failed: (area: A, error: unknown) => void,
  soon?: (areas: A[]) => void, pause?: number, arrivalRest?: number, pollInterval?: number,
  // Require a closer arrival before evicting a nearby resident chunk.
  retainWithin?: number,
  turnAhead?: boolean,
}) {
  const waiting = [...later], standing = [...now], tried = new Map<A, number>(), seenAt = new WeakMap<A, number>()
  const memory = areaMemory(standing)
  const unloaded = new WeakSet<A>()
  let crossing: Spot | undefined
  const heldForEntry = (area: A) => crossing && area.essential?.(crossing)
  let busy: A | undefined, work = Promise.resolve(), rested = -1, told = -Infinity, swapped = -Infinity, lookAgain = -Infinity
  let last = -Infinity, pace = 0, nextPoll = -Infinity
  const staysNear = (distance: number) => retainWithin > 0 && distance <= retainWithin
  const expensive = (one: A, at: Spot) => retainWithin > 0 && one.procedural && awayFrom(one, at) < one.near
  const returningTo = (area: A, at: Spot) => unloaded.has(area) && staysNear(awayFrom(area, at))
  const nearest = (areas: A[], at: Spot, preferView = false) => {
    const far = new Map(areas.map(area => {
      const priority = until(area, at)
      const outOfView = preferView && area.bounds && at.sees?.(area.bounds) === false
      // A previously unloaded piece gets a head start on its way back, including around a corner.
      const returning = preferView && !area.essential?.(at) && returningTo(area, at)
      return [area, returning ? awayFrom(area, at) - retainWithin : priority + (outOfView ? 8 : 0)]
    }))
    return areas.sort((a, b) => far.get(a)! - far.get(b)!)
  }
  // Lets go of what she will see last until there is room for 'area'. Lets go of nothing if that is not enough. Something
  // only to look at also makes way for what she will see clearly sooner, so the place she is in comes before the next one.
  // It has to be clearly sooner, or two would keep taking each other's place.
  function makeRoom(area: A, at: Spot, time = swapped + between + 1) {
    const mb = memory.cost(area)
    if (left >= mb) return true
    // A required desktop piece starts even if no exchange fits. While its
    // texture keys are unknown, let it finish and release only the actual
    // deficit, one distant piece per frame. This also preserves the street
    // when the request fails.
    if (area.estimated && (heldForEntry(area) || area.essential?.(at))) return false
    const soon = until(area, at), limit = soon + clearly, gone: A[] = []
    const wait = between * Math.min(1, least + mb) / (soon < inSight ? 3 : 1)
    const visible = (one: A) => one.bounds && at.sees?.(one.bounds)
    const inView = visible(area), arrivalDistance = awayFrom(area, at), returning = returningTo(area, at)
    const optional = retainWithin > 0 && area.spare && !area.essential?.(at)
    const outside = new Set<A>(), nearby = new Set<A>()
    const far = nearest(standing.filter(one => {
      if (one.essential?.(at) || heldForEntry(one) || expensive(one, at)) return false
      const distance = awayFrom(one, at)
      // Keep recently seen details through a short detour, even when another decoration is closer.
      if (optional && distance <= retainWithin + 1 && time - (seenAt.get(one) ?? -Infinity) < recentlySeen) return false
      if (staysNear(distance) && distance <= arrivalDistance + clearly) return false
      const seen = visible(one)
      if (inView === false && seen === true) return false
      if (staysNear(distance)) nearby.add(one)
      if (seen === false) outside.add(one)
      return distance > one.near + (one.spare ? 1 : 5) || one.spare && time - swapped > wait &&
        (returning && distance > arrivalDistance + clearly || until(one, at) > limit || inView === true && seen === false && distance > 3)
    }), at).reverse()
    if (outside.size || nearby.size) {
      // Spend distant scenery first, even if a nearby piece is behind the camera.
      const evictionRank = (one: A) => 4 * Number(nearby.has(one)) + 2 * Number(!outside.has(one)) +
        Number(time - (seenAt.get(one) ?? -Infinity) < recentlySeen)
      far.sort((a, b) => evictionRank(a) - evictionRank(b))
    }
    // Try the exchange before dropping anything. Count a picture as freed only
    // if neither the incoming piece nor another resident will still be using it.
    let free = left - memory.add(area)
    for (const one of far) {
      gone.push(one)
      free += memory.remove(one)
      if (free >= 0) break
    }
    // The last departure may pay for the exchange by itself. Keep the
    // nearer pieces we can still afford, including their shared pictures.
    if (retainWithin > 0 && free >= 0) for (let i = gone.length - 1; i >= 0; i--) {
      if (memory.cost(gone[i]) > free) continue
      free -= memory.add(gone[i])
      gone.splice(i, 1)
    }
    for (const one of gone) memory.add(one)
    memory.remove(area)
    if (free < 0) return false
    if (gone.some(one => awayFrom(one, at) <= one.near + (one.spare ? 1 : 5)) && Number.isFinite(time)) swapped = time
    gone.forEach(letGoOf)
    return true
  }
  function letGoOf(area: A) {
    standing.splice(standing.indexOf(area), 1)
    waiting.push(area)
    if (retainWithin > 0) unloaded.add(area)
    left += memory.remove(area)
    drop(area)
  }
  // After a budget cut, let go of distant chunks first and nearby ones only if needed.
  function release(at: Spot) {
    const candidates = nearest(standing.filter(one => !one.essential?.(at) && !heldForEntry(one) &&
      (awayFrom(one, at) > one.near + (one.spare ? 1 : 5) || one.spare)), at).reverse()
    const first = candidates.filter(one => !expensive(one, at))
    const far = first.filter(one => !staysNear(awayFrom(one, at)))
    const out = retainWithin ? far.filter(one => one.bounds && at.sees?.(one.bounds) === false) : []
    // When one distant piece covers the whole deficit, keep the small signs.
    const covers = (area: A) => {
      const enough = memory.remove(area) + left >= 0
      memory.add(area)
      return enough
    }
    const last = out.find(covers) ?? out[0] ?? far[0] ?? first[0] ?? candidates[0]
    if (last) letGoOf(last)
  }
  function start(area: A) {
    waiting.splice(waiting.indexOf(area), 1)
    const reserved = memory.cost(area)
    left -= reserved
    busy = area
    work = attempt(area, reserved).then(() => { busy = undefined; rested = -1 })
  }
  async function attempt(area: A, reserved: number) {
    try {
      await build(area)
      left += reserved - memory.add(area)
      standing.push(area)
      unloaded.delete(area)
      tried.delete(area)
    } catch (error) {
      left += reserved
      const times = (tried.get(area) ?? 0) + 1
      tried.set(area, times)
      if (times >= tries) return failed(area, error)
      await new Promise(resolve => setTimeout(resolve, pause))
      waiting.push(area)
    }
  }
  // The area at a spot that does not stand yet.
  const missing = (at: Spot, includeStructure = false) => [busy, ...waiting].find(area => area &&
    (includeStructure && area.essential?.(at) || !area.spare && awayFrom(area, at) <= 0))
  return {
    missing,
    // Only ask about structure newly crossed by the next step. A player can always turn away.
    // Keep the destination resident until movement consumes it, even during a budget cut.
    clearEntry() { crossing = undefined },
    waitForEntry(area: A, destination: Spot, from = destination) {
      crossing = destination
      if (busy === area) return true
      if (!waiting.includes(area)) return false
      if (!busy) {
        makeRoom(area, from)
        start(area)
      }
      return true
    },
    standing: () => standing.map(area => area.id),
    // Change the retention sphere without rebuilding the queue or discarding loaded pieces.
    setDetailRadius(metres: number) { retainWithin = metres },
    // The device turned out to hold more, or less. What is near comes, and what is far goes, with the next updates.
    resize(to: number) {
      left += to - room
      room = to
    },
    // As much stands as usually does: the margin and a little more is free.
    full: () => left < room * (margin + .05),
    // Call every frame with where the player stands and the time in milliseconds.
    update(at: Spot, time: number, restMs = arrivalRest, recovering = false) {
      if (time - last < 1000) pace += (time - last - pace) * .05
      last = time
      if (time < nextPoll && left >= 0) return
      nextPoll = time + pollInterval
      if (at.sees) for (const area of standing) if (area.bounds && at.sees(area.bounds)) seenAt.set(area, time)
      let ranked: A[] | undefined
      if (!recovering && soon && time - told > 250) {
        told = time
        ranked = nearest(waiting.filter(area => awayFrom(area, at) < area.near + sooner), at, true)
        const files = ranked.slice(0, likely)
        // Keep the first ten requests in view order. The last two can cover
        // nearby scenery in any direction without growing the download queue.
        if (turnAhead && ranked.length > likely) {
          const nearby = ranked.slice(likely - 2).filter(area => area.bounds && awayFrom(area, at) <= 4)
          nearby.sort((a, b) => awayFrom(a, at) - awayFrom(b, at))
          const closest = nearby.slice(0, 2)
          for (const area of closest) {
            if (files.includes(area)) continue
            for (let i = likely - 1; i >= likely - 2; i--) {
              if (closest.includes(files[i]) || files[i].essential?.(at)) continue
              files[i] = area
              break
            }
          }
        }
        soon(files)
      }
      if (left < 0 && !busy) { release(at); ranked = undefined }
      if (busy || !waiting.length) return
      if (rested < 0) rested = time
      // Keep collision and supporting structures available even while speculative work pauses.
      if (recovering || retainWithin > 0 && left < 0) {
        const needed = waiting.filter(area => area.essential?.(at) && awayFrom(area, at) < area.near ||
          !area.spare && awayFrom(area, at) <= 0)
        const [urgent] = nearest(needed, at, true)
        if (urgent) {
          makeRoom(urgent, at, time)
          start(urgent)
        }
        return
      }
      const candidates = ranked ? ranked.filter(area => awayFrom(area, at) < area.near) :
        nearest(waiting.filter(area => awayFrom(area, at) < area.near), at, true)
      const next = candidates[0]
      if (next && time - rested < restMs && awayFrom(next, at) > 4) {
        // A distant facade can rank ahead of a visible furnishing. Use spare room while the facade waits.
        if (at.sees && !next.essential?.(at)) {
          const nearby = candidates.find(area => area.bounds && memory.cost(area) + memory.cost(next) <= left &&
            awayFrom(area, at) <= 4 && at.sees!(area.bounds))
          if (nearby) return start(nearby)
        }
        return
      }
      // Avoid evicting good scenery for an inflated estimate while the next
      // piece is already being unpacked. Required structure never waits here.
      if (next?.pricing && next.spare && !next.essential?.(at) && memory.cost(next) > left) return
      if (next && (makeRoom(next, at, time) || next.essential?.(at) || awayFrom(next, at) < 2 && !next.spare)) return start(next)
      // A smaller one may still fit.
      const other = next?.spare && candidates.find(area => memory.cost(area) <= left)
      if (other) return start(other)
      // A small one needs less rest before it, while frames come on time. A piece came every 6 s, so boxes stayed boxes
      // while she stood still (2026-12-27).
      const soonest = pace < easy ? least : 1
      if (next || time - rested < quiet * soonest || time < lookAgain) return
      const [more] = nearest(waiting.filter(area => left - memory.cost(area) >= room * margin), at)
      if (more && time - rested >= quiet * Math.min(1, soonest + more.mb)) start(more)
      else lookAgain = time + 500
    },
    // Builds one by name, for a check.
    async build(id: string) {
      while (busy) await work
      const area = waiting.find(one => one.id === id)
      if (area) start(area)
      await work
    },
    // Before the player is put down somewhere else: waits until the areas there stand.
    async bring(at: Spot) {
      for (let area; (area = missing(at, true)); await work) if (!busy) { makeRoom(area, at); start(area) }
    },
  }
}
