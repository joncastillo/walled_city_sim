const mix = (a, b, t) => a + (b - a) * t
const blend = (a, b, t) => a.map((value, i) => mix(value, b[i], t))
const add = (a, b, amount = 1) => a.map((value, i) => value + b[i] * amount)
const delta = (a, b) => add(a, b, -1)
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x]
const unit = vector => vector.map(value => value / (Math.hypot(...vector) || 1))
const smooth = value => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

// An illustrative backbone with a buried beta sheet and helices packing around it.
const folds = [
  ['helix', [80, 169, 5], [224, 49, 47], [61, 173, 213], 4],
  ['loop', [224, 49, 47], [258, 17, -22], [277, 19, -48], [298, 44, -29]],
  ['sheet', [298, 44, -29], [352, 143, -25], [232, 190, 104]],
  ['loop', [352, 143, -25], [358, 178, -19], [331, 166, -26], [323, 146, -22]],
  ['sheet', [323, 146, -22], [268, 42, -32], [224, 179, 90]],
  ['loop', [268, 42, -32], [258, 21, -38], [238, 28, -27], [240, 49, -25]],
  ['sheet', [240, 49, -25], [296, 151, -20], [241, 204, 114]],
  ['loop', [296, 151, -20], [317, 200, 11], [445, 178, -38], [425, 60, 16]],
  ['helix', [425, 60, 16], [511, 164, 38], [168, 137, 213], 3],
  ['loop', [511, 164, 38], [492, 211, 88], [400, 206, 100], [398, 164, 78]],
  ['helix', [398, 164, 78], [216, 123, 73], [72, 201, 154], 4],
  ['loop', [216, 123, 73], [180, 119, 71], [235, 71, 57], [142, 79, 20]],
]

function curve([a, b, c, d], t) {
  const ab = blend(a, b, t), bc = blend(b, c, t), cd = blend(c, d, t)
  return blend(blend(ab, bc, t), blend(bc, cd, t), t)
}

function ribbon([kind, ...parts], index) {
  const [start, end, color, turns] = parts
  const count = kind === 'helix' ? 56 : kind === 'sheet' ? 14 : 22
  const axis = unit(delta(end, start))
  const sideways = unit(cross(axis, [0, 0, 1]))
  const outward = cross(axis, sideways)
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const along = (index + t) / folds.length
    const spine = blend(start, end, t)
    if (kind === 'loop') {
      const pos = curve(parts, t)
      const tangent = delta(curve(parts, Math.min(1, t + .01)), curve(parts, Math.max(0, t - .01)))
      return { pos, side: unit(cross(tangent, [0, 0, 1])), width: 3.4, color: [163, 180, 169], along }
    }
    if (kind === 'sheet') {
      const width = t === 1 ? 0 : t >= .72 ? 16 * (1 - t) / .28 : 8.6
      return { pos: spine, side: sideways, width, color, along }
    }
    const angle = t * turns * 2 * Math.PI
    const radial = add(sideways.map(value => value * Math.sin(angle)), outward, Math.cos(angle))
    const radius = 20 * Math.min(1, t * 10, (1 - t) * 10)
    return { pos: add(spine, radial, radius), side: unit(add(axis, radial, .3)), width: 7, color, along }
  })
}
const ribbons = folds.map(ribbon)

function unfolded(sample, opening) {
  const { pos, side, width, along } = sample
  const phase = smooth((opening - along * .28) / .72)
  const strand = [36 + 568 * along, 111 + 30 * Math.sin(along * 12.6), 9 * Math.sin(along * 22)]
  return {
    pos: blend(pos, strand, phase),
    side: unit(blend(side, [0, 1, 0], phase)),
    width: mix(width, 2.5, phase),
  }
}

function camera(time) {
  const angle = -.21 + .34 * Math.cos(time / 12 * 2 * Math.PI)
  const sine = Math.sin(angle), cosine = Math.cos(angle)
  return ([x, y, z]) => {
    const center = x - 310
    const depth = -center * sine + z * cosine
    const scale = 1 + depth / 960
    return [314 + (center * cosine + z * sine) * scale, 108 + (y - 107 - depth * .13) * scale, depth]
  }
}

function face(points, color) {
  const normal = unit(cross(delta(points[1], points[0]), delta(points[2], points[0])))
  const light = .5 + .56 * Math.abs(normal[0] * -.3 + normal[1] * -.55 + normal[2] * .78)
  const depth = points.reduce((sum, point) => sum + point[2] / points.length, 0)
  const tint = color.map(value => Math.min(255, Math.round(value * light + Math.max(0, depth) * .22)))
  return { points, fill: 'rgb(' + tint.join(',') + ')', depth }
}

export function drawProteinRibbon(ctx, time) {
  const opening = smooth((time - 1) / 5) * (1 - smooth((time - 8) / 3.5))
  const project = camera(time)
  const faces = []
  for (const samples of ribbons) {
    const edges = samples.map(sample => {
      const { pos, side, width } = unfolded(sample, opening)
      return [project(add(pos, side, -width)), project(add(pos, side, width))]
    })
    for (let i = 1; i < edges.length; i++) {
      faces.push(face([edges[i - 1][0], edges[i][0], edges[i][1], edges[i - 1][1]], samples[i].color))
    }
  }
  for (const { points, fill } of faces.sort((a, b) => a.depth - b.depth)) {
    ctx.beginPath()
    ctx.moveTo(points[0][0], points[0][1])
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.strokeStyle = fill
    ctx.lineWidth = .85
    ctx.fill()
    ctx.stroke()
  }
}
