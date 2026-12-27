import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { bald, patches, type Sheet } from './seep-paint'

// Lifted limewash: thin curled skins hinged on the sound coat round a bare patch and leaning out over it.
// Metres on the wall, as in seep-paint: x along it from the middle of the stain, y up from the paving.
// The hinge (x, y) lies on the rim, (inX, inY) points into the patch and `reach` covers the whole skin.
export type Flake = { x: number, y: number, inX: number, inY: number, long: number, wide: number, lift: number, reach: number }

export function flakes(sheet: Sheet, count: number) {
  const r = random(737), made: Flake[] = []
  for (let tries = 0; made.length < count && tries < count * 40; tries++) {
    const [cx, cy, wide, tall] = patches[tries % patches.length]
    // Most hang from the top and sides, where their own weight peels them.
    const a = r() < .75 ? r() * Math.PI : Math.PI + r() * Math.PI
    let far = .2
    while (far < 2.2 && bald(cx + Math.cos(a) * wide * far, cy + Math.sin(a) * tall * far) > 0) far += .03
    const x = cx + Math.cos(a) * wide * far, y = cy + Math.sin(a) * tall * far
    const dx = cx - x, dy = cy - y, length = Math.hypot(dx, dy)
    if (length < .008) continue
    const long = .008 + r() ** 2 * .03, across = .006 + r() * .012, reach = Math.max(long * 1.1, across * 1.2)
    if (made.some(f => Math.hypot(x - f.x, y - f.y) < reach + f.reach)) continue
    // Clear of every grain of relief under the hinge.
    if (sheet.height(x, y) > .006) continue
    made.push({ x, y, inX: dx / length, inY: dy / length, long, wide: across, lift: .002 + r() ** 2 * .009, reach })
  }
  return made
}

// All the skins as one mesh, each with a broken outline and a pale edge showing its thickness.
export function flakeSkins(sheet: Sheet, list: Flake[], side: number, z: number, clear: number) {
  const r = random(738), points: number[] = [], colours: number[] = [], index: number[] = []
  const rows = 6, cols = 8, tone = new T.Color()
  const coat = new T.Color('#8a7e62'), damp = new T.Color('#5b4f36'), edge = new T.Color('#a89c7e')
  for (const f of list) {
    const shade = .72 + r() * .4, stain = r()
    // The highest relief close by, so the skin never dips into the sheet between its points.
    const under = (x: number, y: number) => Math.max(sheet.height(x, y), sheet.height(x + .006, y), sheet.height(x - .006, y),
      sheet.height(x, y + .006), sheet.height(x, y - .006))
    const grid = Array.from({ length: rows + 1 }, (_, j) => {
      const u = j / rows
      return Array.from({ length: cols + 1 }, (_, i) => {
        const v = i / cols * 2 - 1
        // Ragged sides and a torn free end.
        const half = f.wide * (1 - .55 * u * u) * (i === 0 || i === cols ? .7 + r() * .5 : 1)
        const run = f.long * u * (j === rows ? .55 + r() * .55 : 1)
        const x = f.x + f.inX * run - f.inY * v * half, y = f.y + f.inY * run + f.inX * v * half
        const off = clear + under(x, y) + .0016 + f.lift * u * u + f.lift * .35 * v * v * u
        // Damp soaks in from the hinge; the free end has dried pale, and the old coats are blotched and gritty.
        tone.copy(coat).lerp(damp, T.MathUtils.clamp(stain * .7 + (1 - u) * .45 - .2 + (r() - .5) * .5, 0, 1))
          .lerp(edge, u * u * (1 - stain) * r()).multiplyScalar(shade * (.82 + r() * .36))
        return { at: [side * (1.5 - off), y, z + side * x], colour: [tone.r, tone.g, tone.b] }
      })
    })
    const push = (c: { at: number[], colour: number[] }) => {
      points.push(...c.at); colours.push(...c.colour)
      return points.length / 3 - 1
    }
    // The face shares its points, so each skin curls smoothly instead of showing flat facets.
    const face = grid.map(row => row.map(push))
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = face[j][i], b = face[j][i + 1], c = face[j + 1][i + 1], d = face[j + 1][i]
      index.push(a, b, c, a, c, d)
    }
    // The edge keeps its own points, so its arris stays sharp.
    const put = (...corners: { at: number[], colour: number[] }[]) => index.push(...corners.map(push))
    // The broken edge, turned back toward the wall.
    const rim = [...grid.map(row => row[0]), ...grid[rows].slice(1), ...grid.map(row => row[cols]).reverse().slice(1)]
    tone.copy(edge).multiplyScalar(shade)
    const pale = [tone.r, tone.g, tone.b]
    for (let k = 1; k < rim.length; k++) {
      const [p, q] = [rim[k - 1], rim[k]].map(c => ({ at: c.at, colour: pale }))
      const back = (c: typeof p) => ({ at: [c.at[0] + side * .0011, c.at[1], c.at[2]], colour: pale })
      put(p, q, back(q), p, back(q), back(p))
    }
  }
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  made.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  made.setIndex(index)
  made.computeVertexNormals()
  return made
}
