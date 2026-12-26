// A small picture of how far away the nearest solid surface is, worked out by the processor and not by the graphics card.
// With it a box can be judged at once: when all of its part of the picture is covered by something nearer, it cannot show.
// Asking the graphics card instead makes a phone wait for the answer.
//
// The picture is a grid of points. A square of the grid is covered when its four corners are, and counts as far away as the
// farthest of them. What shows only through a crack narrower than one square, about 5 points of a phone's picture, is missed.
//
// Distances are kept as 1 / w, which is straight along a flat surface on the screen. Larger is nearer, and 0 is nothing.
export type Numbers = ArrayLike<number>
const near = .035, tile = 8

export function coverPicture(columns: number, rows: number) {
  const across = columns + 1, points = new Float32Array(across * (rows + 1)), squares = new Float32Array(columns * rows)
  const wide = Math.ceil(columns / tile), tiles = new Float32Array(wide * Math.ceil(rows / tile))
  // Up to three corners before the near edge is cut off, and four after it: x, y and w.
  const inside = new Float64Array(12), at = new Float64Array(12)
  // The four sides of the view: how far inside a place is, as four numbers each, and their sizes without the sign.
  const sides = new Float64Array(16), widths = new Float64Array(16)
  let m: Numbers = [], covered = false

  function fill(a: number, b: number, c: number) {
    const ax = at[a], ay = at[a + 1], az = at[a + 2], bx = at[b], by = at[b + 1], bz = at[b + 2], cx = at[c], cy = at[c + 1], cz = at[c + 2]
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-6) return
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(columns, Math.floor(Math.max(ax, bx, cx)))
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(rows, Math.floor(Math.max(ay, by, cy)))
    if (x0 > x1 || y0 > y1) return
    // The share of each corner at a point, and how it changes from one point to the next.
    const bRight = (cy - ay) / area, bDown = -(cx - ax) / area, cRight = -(by - ay) / area, cDown = (bx - ax) / area
    const right = (bz - az) * bRight + (cz - az) * cRight, slack = -1e-6
    for (let y = y0; y <= y1; y++) {
      let share = (x0 - ax) * bRight + (y - ay) * bDown, other = (x0 - ax) * cRight + (y - ay) * cDown
      let depth = az + (bz - az) * share + (cz - az) * other
      for (let x = x0, i = y * across + x0; x <= x1; x++, i++) {
        if (share >= slack && other >= slack && share + other <= 1 - slack && depth > points[i]) points[i] = depth
        share += bRight
        other += cRight
        depth += right
      }
    }
  }

  return {
    // 'lens' is the camera's projection times its view, the sixteen numbers of a Matrix4.
    begin(lens: Numbers) {
      m = lens
      for (let i = 0; i < 16; i++) {
        const side = i >> 2, k = (i & 3) * 4
        sides[i] = m[k + 3] + m[k + (side >> 1)] * (side & 1 ? -1 : 1)
        widths[i] = Math.abs(sides[i])
      }
      points.fill(0)
      covered = false
    },
    // Triangles of a solid surface, placed in the world, nine numbers each. 'twoSided' ones cover from behind as well.
    add(corners: Numbers, twoSided: boolean) {
      for (let t = 0; t < corners.length; t += 9) {
        let count = 0, left = 0, over = 0, up = 0, under = 0
        for (let k = 0; k < 3; k++) {
          const x = corners[t + k * 3], y = corners[t + k * 3 + 1], z = corners[t + k * 3 + 2]
          const w = m[3] * x + m[7] * y + m[11] * z + m[15]
          const sx = m[0] * x + m[4] * y + m[8] * z + m[12], sy = m[1] * x + m[5] * y + m[9] * z + m[13]
          inside[k * 3] = sx; inside[k * 3 + 1] = sy; inside[k * 3 + 2] = w
          if (sx < -w) left++
          if (sx > w) over++
          if (sy < -w) up++
          if (sy > w) under++
        }
        if (left === 3 || over === 3 || up === 3 || under === 3) continue
        for (let k = 0; k < 3; k++) {
          const a = k * 3, b = (k + 1) % 3 * 3, wa = inside[a + 2], wb = inside[b + 2]
          if (wa >= near) put(count++, inside[a], inside[a + 1], wa)
          if (wa >= near !== wb >= near) {
            const share = (near - wa) / (wb - wa)
            put(count++, inside[a] + (inside[b] - inside[a]) * share, inside[a + 1] + (inside[b + 1] - inside[a + 1]) * share, near)
          }
        }
        if (count < 3) continue
        // The picture is counted from the top, so a surface that faces the eye turns the other way round.
        if (!twoSided && (at[3] - at[0]) * (at[7] - at[1]) - (at[4] - at[1]) * (at[6] - at[0]) >= 0) continue
        covered = true
        fill(0, 3, 6)
        if (count === 4) fill(0, 6, 9)
      }
    },
    // After the last surface and before the first question.
    end() {
      tiles.fill(Infinity)
      for (let y = 0; y < rows; y++) for (let x = 0, i = y * across; x < columns; x++, i++) {
        const far = Math.min(points[i], points[i + 1], points[i + across], points[i + across + 1])
        squares[y * columns + x] = far
        const t = (y / tile | 0) * wide + (x / tile | 0)
        if (far < tiles[t]) tiles[t] = far
      }
    },
    // Whether a box in the world is wholly beside, above, below or behind the view. Quicker than hides(). The box is given by
    // its middle and half its size.
    outside(x: number, y: number, z: number, wide: number, high: number, deep: number) {
      for (let i = 0; i < 16; i += 4) if (sides[i] * x + sides[i + 1] * y + sides[i + 2] * z + sides[i + 3] +
        widths[i] * wide + widths[i + 1] * high + widths[i + 2] * deep < 0) return true
      return false
    },
    // Whether nothing of a box in the world can show: it is out of the picture, or behind what covers it.
    hides(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
      let nearest = 0, left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity, out = 15, close = false
      for (let i = 0; i < 8; i++) {
        const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0, z = i & 4 ? z1 : z0
        const w = m[3] * x + m[7] * y + m[11] * z + m[15]
        const sx = m[0] * x + m[4] * y + m[8] * z + m[12], sy = m[1] * x + m[5] * y + m[9] * z + m[13]
        out &= (sx < -w ? 1 : 0) | (sx > w ? 2 : 0) | (sy < -w ? 4 : 0) | (sy > w ? 8 : 0)
        if (w < near) { close = true; continue }
        const px = (sx / w * .5 + .5) * columns, py = (.5 - sy / w * .5) * rows
        if (px < left) left = px
        if (px > right) right = px
        if (py < top) top = py
        if (py > bottom) bottom = py
        if (1 / w > nearest) nearest = 1 / w
      }
      if (out) return true
      // It reaches behind the eye, so it cannot be judged.
      if (close || !covered) return false
      nearest *= 1.0005
      const a = Math.max(0, Math.floor(left)), b = Math.min(columns - 1, Math.floor(right))
      const c = Math.max(0, Math.floor(top)), d = Math.min(rows - 1, Math.floor(bottom))
      for (let v = c / tile | 0; v <= (d / tile | 0); v++) for (let u = a / tile | 0; u <= (b / tile | 0); u++) {
        if (tiles[v * wide + u] > nearest) continue
        for (let y = Math.max(c, v * tile); y <= Math.min(d, v * tile + tile - 1); y++)
          for (let x = Math.max(a, u * tile); x <= Math.min(b, u * tile + tile - 1); x++)
            if (squares[y * columns + x] <= nearest) return false
      }
      return true
    },
  }
  function put(i: number, x: number, y: number, w: number) {
    at[i * 3] = (x / w * .5 + .5) * columns
    at[i * 3 + 1] = (.5 - y / w * .5) * rows
    at[i * 3 + 2] = 1 / w
  }
}
