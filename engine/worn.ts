// Motion for what a character wears or grows: locks of hair, a skirt hem, a loose sleeve, an apron, a towel on
// a shoulder. Each piece is a set of points joined by links of fixed length. Every frame the character's pose
// says where each point belongs ('home'); the point may drift from there by its 'reach' and no further, so the
// piece trails behind a runner, blows in a storm and jumps at a blow, and still always looks worn, not dropped.
// Points with reach 0 are fixed to the body. Nothing passes through the body's capsules (head, neck, chest).
//
// This file knows nothing about three.js: positions are plain numbers in metres, world space, y up.
// See docs/shared-code.md.

export type Worn = {
  count: number
  // x, y, z of every point: now, one step ago, where the pose puts it, and where the pose put it last frame.
  at: Float32Array, before: Float32Array, home: Float32Array, homeBefore: Float32Array
  // How far each point may be from its home, in metres. 0 holds it there.
  reach: Float32Array
  // Pairs of point numbers, and the length each pair keeps.
  links: Uint16Array, lengths: Float32Array
  // The fixed point each point hangs from, and how far from it the point was at rest. Links alone let a long
  // piece sag like elastic under its own weight; this stops it, however long the piece.
  hangsFrom: Uint16Array, hangLength: Float32Array
}

// A rounded bar from a to b with radius r; a ball when a and b are the same place.
export type Capsule = { ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number }

export type Weather = {
  // Push of the air in metres per second squared: about 2 for a breeze, 12 for a storm.
  wind?: [number, number, number]
  // Seconds since the scene began; makes gusts differ from point to point.
  time?: number
  // Share of its speed a point loses each step. More for heavy cloth, less for fine hair.
  drag?: number
  // Share of the wearer's own movement the piece is simply carried along with. The rest it has to catch up
  // on, which is what makes it trail. At 0 a runner's hair would stream out flat behind them.
  carried?: number
  // Acceleration towards the posed shape per metre of displacement (s^-2).
  // A tied lock remembers its shape. Unstiffened cloth has no such pull.
  stiffness?: number
  gravity?: number
}

// Makes a piece from its points at rest. Link lengths are measured from those places.
export function worn(points: ArrayLike<number>, reach: ArrayLike<number>, links: ArrayLike<number>): Worn {
  const count = reach.length
  const at = Float32Array.from(points), lengths = new Float32Array(links.length / 2)
  for (let k = 0; k < lengths.length; k++) {
    const a = links[k * 2] * 3, b = links[k * 2 + 1] * 3
    lengths[k] = Math.sqrt((at[a] - at[b]) ** 2 + (at[a + 1] - at[b + 1]) ** 2 + (at[a + 2] - at[b + 2]) ** 2)
  }
  const hangsFrom = new Uint16Array(count), hangLength = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    let best = Infinity
    for (let j = 0; j < count; j++) {
      if (reach[j] > 0) continue
      const d = Math.sqrt((at[i * 3] - at[j * 3]) ** 2 + (at[i * 3 + 1] - at[j * 3 + 1]) ** 2 + (at[i * 3 + 2] - at[j * 3 + 2]) ** 2)
      if (d < best) { best = d; hangsFrom[i] = j }
    }
    hangLength[i] = best
  }
  return { count, at, before: at.slice(), home: at.slice(), homeBefore: at.slice(), reach: Float32Array.from(reach), links: Uint16Array.from(links), lengths, hangsFrom, hangLength }
}

// Moves the piece on by dt seconds. Set w.home from the pose first.
export function sway(w: Worn, dt: number, bodies: Capsule[], weather: Weather = {}) {
  const { at, before, home, homeBefore, reach, links, lengths, count, hangsFrom, hangLength } = w
  const { wind = [0, 0, 0], time = 0, drag = .04, gravity = -9.8, carried = .85 } = weather
  // A scene change or a doorway can move the wearer a long way in one frame. The piece goes with them.
  for (let i = 0; i < count; i++) {
    if (reach[i] > 0) continue
    const jump = Math.sqrt((home[i * 3] - at[i * 3]) ** 2 + (home[i * 3 + 1] - at[i * 3 + 1]) ** 2 + (home[i * 3 + 2] - at[i * 3 + 2]) ** 2)
    if (jump > 1) { at.set(home); before.set(home); homeBefore.set(home); return }
    break
  }
  for (let k = 0; k < count * 3; k++) {
    const moved = (home[k] - homeBefore[k]) * carried
    at[k] += moved; before[k] += moved; homeBefore[k] = home[k]
  }
  const steps = 2, h = Math.min(dt, 1 / 30) / steps, keep = 1 - drag
  const spring = (weather.stiffness ?? 0) * h * h
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < count; i++) {
      const x = i * 3, y = x + 1, z = x + 2
      if (reach[i] === 0) { before[x] = at[x] = home[x]; before[y] = at[y] = home[y]; before[z] = at[z] = home[z]; continue }
      // Each point feels the wind a little differently, or the whole piece would move as one board.
      const gust = h * h * (.65 + .35 * Math.sin(time * 6.1 + i * 1.7))
      const vx = (at[x] - before[x]) * keep, vy = (at[y] - before[y]) * keep, vz = (at[z] - before[z]) * keep
      before[x] = at[x]; before[y] = at[y]; before[z] = at[z]
      if (spring) {
        at[x] += (home[x] - at[x]) * spring
        at[y] += (home[y] - at[y]) * spring
        at[z] += (home[z] - at[z]) * spring
      }
      at[x] += vx + wind[0] * gust; at[y] += vy + gravity * h * h + wind[1] * gust; at[z] += vz + wind[2] * gust
    }
    for (let round = 0; round < 4; round++) {
      // Links keep their length. A fixed end does not give, so the free end takes the whole correction.
      for (let k = 0; k < lengths.length; k++) {
        const i = links[k * 2], j = links[k * 2 + 1], a = i * 3, b = j * 3
        const dx = at[b] - at[a], dy = at[b + 1] - at[a + 1], dz = at[b + 2] - at[a + 2]
        const now = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (now < 1e-7) continue
        const giveA = reach[i] > 0 ? 1 : 0, giveB = reach[j] > 0 ? 1 : 0
        if (!giveA && !giveB) continue
        const off = (now - lengths[k]) / now / (giveA + giveB)
        at[a] += dx * off * giveA; at[a + 1] += dy * off * giveA; at[a + 2] += dz * off * giveA
        at[b] -= dx * off * giveB; at[b + 1] -= dy * off * giveB; at[b + 2] -= dz * off * giveB
      }
      for (let i = 0; i < count; i++) {
        if (reach[i] === 0) continue
        const x = i * 3, y = x + 1, z = x + 2
        // No further from the fixed point it hangs from than it was at rest.
        const from = hangsFrom[i] * 3, hx = at[x] - at[from], hy = at[y] - at[from + 1], hz = at[z] - at[from + 2]
        const hang = Math.sqrt(hx * hx + hy * hy + hz * hz)
        if (hang > hangLength[i]) { const f = hangLength[i] / hang; at[x] = at[from] + hx * f; at[y] = at[from + 1] + hy * f; at[z] = at[from + 2] + hz * f }
        // Out of the body: find the nearest place on each capsule's middle line and step away from it.
        for (let b = 0; b < bodies.length; b++) {
          const c = bodies[b]
          const ex = c.bx - c.ax, ey = c.by - c.ay, ez = c.bz - c.az, long = ex * ex + ey * ey + ez * ez
          const t = long > 0 ? Math.min(1, Math.max(0, ((at[x] - c.ax) * ex + (at[y] - c.ay) * ey + (at[z] - c.az) * ez) / long)) : 0
          const px = at[x] - c.ax - ex * t, py = at[y] - c.ay - ey * t, pz = at[z] - c.az - ez * t, d = Math.sqrt(px * px + py * py + pz * pz)
          if (d < c.r && d > 1e-7) { const f = c.r / d; at[x] += px * (f - 1); at[y] += py * (f - 1); at[z] += pz * (f - 1) }
        }
        // No further from where the pose puts it than its reach. This comes last, so it always holds.
        const dx = at[x] - home[x], dy = at[y] - home[y], dz = at[z] - home[z], far = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (far > reach[i]) { const f = reach[i] / far; at[x] = home[x] + dx * f; at[y] = home[y] + dy * f; at[z] = home[z] + dz * f }
      }
    }
  }
}

// A sudden shove: a punch, a slammed door, a jump. speed is metres per second; points within 'radius' metres of
// 'where' get it in full, fading to nothing at twice that. Leave 'where' out to shove the whole piece.
export function knock(w: Worn, speed: [number, number, number], dt: number, where?: [number, number, number], radius = .15) {
  for (let i = 0; i < w.count; i++) {
    if (w.reach[i] === 0) continue
    const x = i * 3
    let share = 1
    if (where) share = Math.min(1, Math.max(0, 2 - Math.sqrt((w.at[x] - where[0]) ** 2 + (w.at[x + 1] - where[1]) ** 2 + (w.at[x + 2] - where[2]) ** 2) / radius))
    // A point's speed is the gap between now and one step ago, so widening the gap speeds it up.
    w.before[x] -= speed[0] * dt * share / 2; w.before[x + 1] -= speed[1] * dt * share / 2; w.before[x + 2] -= speed[2] * dt * share / 2
  }
}

// A lock of hair or a ribbon: 'pieces' links from root to tip. The root is fixed; reach grows toward the tip.
export function lock(root: [number, number, number], tip: [number, number, number], pieces: number, tipReach: number) {
  const points: number[] = [], reach: number[] = [], links: number[] = []
  for (let i = 0; i <= pieces; i++) {
    const t = i / pieces
    points.push(root[0] + (tip[0] - root[0]) * t, root[1] + (tip[1] - root[1]) * t, root[2] + (tip[2] - root[2]) * t)
    reach.push(tipReach * t)
    if (i) links.push(i - 1, i)
    // A link that skips one point keeps the lock from folding sharply.
    if (i > 1) links.push(i - 2, i)
  }
  return { points, reach, links }
}

// Several pieces as one, so a whole head of hair moves in one call.
export function together(parts: { points: number[], reach: number[], links: number[] }[]): Worn {
  const points: number[] = [], reach: number[] = [], links: number[] = []
  for (const part of parts) {
    const first = reach.length
    points.push(...part.points); reach.push(...part.reach)
    for (const i of part.links) links.push(i + first)
  }
  return worn(points, reach, links)
}

// A hanging panel of cloth, 'across' by 'down' points, fixed along its top row: a skirt panel, an apron, a tail.
export function panel(topLeft: [number, number, number], right: [number, number, number], drop: [number, number, number], across: number, down: number, hemReach: number) {
  const points: number[] = [], reach: number[] = [], links: number[] = []
  for (let r = 0; r < down; r++) for (let c = 0; c < across; c++) {
    const u = c / (across - 1), v = r / (down - 1), i = r * across + c
    points.push(topLeft[0] + right[0] * u + drop[0] * v, topLeft[1] + right[1] * u + drop[1] * v, topLeft[2] + right[2] * u + drop[2] * v)
    reach.push(hemReach * v)
    if (c) links.push(i - 1, i)
    if (r) links.push(i - across, i)
    // Diagonals stop the cloth shearing into a diamond.
    if (r && c) links.push(i - across - 1, i)
    if (r && c < across - 1) links.push(i - across + 1, i)
  }
  return { points, reach, links }
}
