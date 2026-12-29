import * as T from 'three'

// Sets loose goods down on a round tray one after another, so none sinks into the floor, the rim or another.
// A piece is kept as upright columns of small cells, each with its lowest and highest skin, in the tray's own
// metres from the middle of its underside.
const CELL = .004

type Column = { i: number, j: number, low: number, high: number }
const key = (i: number, j: number) => (i + 512) * 1024 + j + 512
const snap = (v: number) => Math.round(v / CELL)

export function restingPlace(origin: T.Vector3, floor: number, reach: number) {
  const heights = new Map<number, number>()
  // Samples over every face, no farther apart than a cell, so no face slips between two of them.
  function points(piece: T.Object3D) {
    const found: T.Vector3[] = []
    piece.updateWorldMatrix(true, true)
    const back = piece.parent?.matrixWorld.clone().invert() ?? new T.Matrix4()
    piece.traverse(part => {
      if (!(part instanceof T.Mesh)) return
      const p = part.geometry.attributes.position, index = part.geometry.index
      const count = index ? index.count : p.count, place = back.clone().multiply(part.matrixWorld)
      for (let i = 0; i < count; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => new T.Vector3()
          .fromBufferAttribute(p, index ? index.getX(i + k) : i + k).applyMatrix4(place).sub(origin))
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / CELL))
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++)
          found.push(a.clone().addScaledVector(b.clone().sub(a), u / n).addScaledVector(c.clone().sub(a), v / n))
      }
    })
    return found
  }
  function columns(at: T.Vector3[]) {
    const found = new Map<number, Column>()
    for (const v of at) {
      const i = snap(v.x), j = snap(v.z), held = found.get(key(i, j))
      if (!held) found.set(key(i, j), { i, j, low: v.y, high: v.y })
      else { held.low = Math.min(held.low, v.y); held.high = Math.max(held.high, v.y) }
    }
    return [...found.values()]
  }
  // The move, in whole cells, that brings a piece inside the rim.
  function inward(at: Column[], x: number, z: number) {
    for (let pass = 0; pass < 6; pass++) {
      let fx = 0, fz = 0, out = 0
      for (const c of at) {
        const far = Math.hypot(c.i + x, c.j + z)
        if (far > out) { out = far; fx = c.i + x; fz = c.j + z }
      }
      if (out <= reach / CELL) break
      x -= Math.sign(fx) * Math.ceil(Math.abs(fx / out) * (out - reach / CELL))
      z -= Math.sign(fz) * Math.ceil(Math.abs(fz / out) * (out - reach / CELL))
    }
    return [x, z]
  }
  return {
    // Set a piece down so it just touches what is under it. `origin` is in the frame of the piece's parent. Given a `seek` distance, it first looks that far around, and at other
    // turns, for the place where it lies lowest, as a hand does when heaping.
    lay(piece: T.Object3D, seek = 0) {
      const centre = piece.position.clone().sub(origin), first = points(piece), up = new T.Vector3(0, 1, 0)
      const steps = seek ? [-1, -.5, 0, .5, 1] : [0]
      let best: { at: Column[], x: number, z: number, turn: number, rise: number, cost: number } | undefined
      for (const turn of seek ? [0, 1.1, -1.1, Math.PI] : [0]) {
        const spin = new T.Quaternion().setFromAxisAngle(up, turn)
        const at = columns(first.map(v => v.clone().sub(centre).applyQuaternion(spin).add(centre)))
        for (const u of steps) for (const w of steps) {
          const [x, z] = inward(at, snap(u * seek), snap(w * seek))
          let rise = -Infinity, high = -Infinity
          for (const c of at) {
            rise = Math.max(rise, (heights.get(key(c.i + x, c.j + z)) ?? floor) - c.low)
            high = Math.max(high, c.high)
          }
          // A small pull towards the middle, so the heap does not all slide one way.
          const cost = high + rise + .08 * Math.hypot(x, z) * CELL
          if (!best || cost < best.cost) best = { at, x, z, turn, rise: rise + .0001, cost }
        }
      }
      const { at, x, z, turn, rise } = best!
      // Turned about its own origin, then moved.
      piece.rotateOnWorldAxis(up, turn)
      piece.position.x += x * CELL
      piece.position.y += rise
      piece.position.z += z * CELL
      for (const c of at) {
        const k = key(c.i + x, c.j + z)
        heights.set(k, Math.max(heights.get(k) ?? floor, c.high + rise))
      }
    },
    // Include the cell corners and allow for the spacing between face samples.
    bare(x: number, z: number, radius = 0) {
      const margin = radius + CELL * 1.5
      for (let i = snap(x - margin); i <= snap(x + margin); i++)
        for (let j = snap(z - margin); j <= snap(z + margin); j++)
          if (heights.has(key(i, j)) && Math.hypot(i * CELL - x, j * CELL - z) <= margin) return false
      return true
    },
    // How much light reaches the floor at a point: less under and close beside a laid piece.
    shade(x: number, z: number) {
      let near = 0
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++)
        if (heights.has(key(snap(x) + dx, snap(z) + dz))) near++
      return 1 - .55 * near / 25
    },
  }
}
