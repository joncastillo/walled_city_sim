import * as T from 'three'
import { random } from '../../../../engine/objects'

// Cross section in metres. Both skins turn round the same centre at the drip edge.
function foldedSheet() {
  const section = new T.Shape()
  section.moveTo(-.001, .044)
  section.lineTo(-.001, -.038)
  section.absarc(.005, -.038, .006, Math.PI, 2 * Math.PI, false)
  section.lineTo(.009, -.038)
  section.absarc(.005, -.038, .004, 0, -Math.PI, true)
  section.lineTo(.001, .044)
  return section
}

// Fit each strip between the stiles. The ends stay put when the exposed fold takes a knock.
export function blades(group: T.Object3D, length: number, height: number, paint: T.Material, seed: number) {
  const r = random(seed), section = foldedSheet()
  for (const [bottom, top] of [[.12, .775], [1.645, height - .085]]) {
    const count = Math.round((top - bottom) / .095)
    const pitch = (top - bottom) / count
    const bruised = Math.floor(count * (.2 + .6 * r()))
    for (let row = 0; row < count; row++) {
      const geometry = new T.ExtrudeGeometry(section, { depth: length, steps: 24, curveSegments: 4, bevelEnabled: false })
      geometry.rotateY(-Math.PI / 2).translate(length / 2, 0, 0)
      const { position, uv } = geometry.attributes
      const colours = new Float32Array(position.count * 3)
      const u = r(), v = (row % 8 + .5) / 8 + (r() - .5) * .012
      const angle = .56 + r() * .18
      const tilt = (r() - .5) * .006, sag = .001 + r() * .004
      const dent = row === bruised ? .017 : r() ** 2 * .006
      const centre = (r() - .5) * length * .65
      const scuff = Array.from({ length: 25 }, () => r() ** 2)
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
        const span = x / length, free = 1 - 4 * span ** 2
        const fold = T.MathUtils.smoothstep(-y, -.018, .038)
        const knock = dent * free * fold * Math.exp(-(((x - centre) / .045) ** 2))
        const rise = y * Math.cos(angle) + z * Math.sin(angle) + tilt * span - free * sag + knock * .55
        const depth = z * Math.cos(angle) - y * Math.sin(angle) - knock
        position.setXYZ(i, x, rise, depth)
        // Carry the paint around the return. The brighter patches belong to the bent metal itself.
        uv.setXY(i, u + x / .5, v + Math.max(y, -.038) - Math.max(0, z - .001))
        const rub = T.MathUtils.smoothstep(z, .004, .011) * scuff[Math.round((span + .5) * 24)]
        const shade = 1 - .34 * T.MathUtils.smoothstep(y, .016, .044)
        colours.set([shade + rub * 1.3, shade + rub * .85, shade + rub * .56], i * 3)
      }
      geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
      geometry.computeVertexNormals()
      geometry.computeBoundingBox()
      const bounds = geometry.boundingBox!
      const strip = new T.Mesh(geometry, paint)
      // Leave daylight between adjacent folds even on a short upper bank.
      const half = pitch / 2 - .001
      strip.scale.y = Math.min(1, 2 * half / (bounds.max.y - bounds.min.y))
      const offset = T.MathUtils.clamp((r() - .5) * .005, -half - bounds.min.y * strip.scale.y, half - bounds.max.y * strip.scale.y)
      strip.position.set(0, bottom + (row + .5) * pitch + offset, .022)
      group.add(strip)
    }
  }
}

// Each run ends on the rail with a flared weld. Bow the longer runs between fixed ends.
export function screenBars(group: T.Object3D, left: number, right: number, rails: number[], paint: T.Material, rust: T.Material,
  seed: number) {
  const r = random(seed)
  const count = Math.max(1, Math.round((right - left - .07) / .085))
  const pitch = (right - left - .07) / count
  for (let i = 0; i < count; i++) {
    const x = left + .035 + pitch * (i + .5) + (r() - .5) * .008
    const radius = i % 4 ? .012 : .021
    const lean = (r() - .5) * .01
    for (let bay = 0; bay < rails.length - 1; bay++) {
      const bottom = rails[bay] + .023, length = rails[bay + 1] - .023 - bottom
      const bow = bay === 0 && i === 2 ? .017 : (r() - .5) * .012
      const profile = [[.005, 0], [.004, .003], [.001, .007], [0, .01]]
      const rings = profile.map(([extra, y]) => new T.Vector2(radius + extra, y))
      const middle = Array.from({ length: 9 }, (_, j) => new T.Vector2(radius, length * (j + 1) / 10))
      const end = rings.map(p => new T.Vector2(p.x, length - p.y)).reverse()
      const geometry = new T.LatheGeometry([...rings, ...middle, ...end], 14)
      const { position, uv } = geometry.attributes
      const u = r(), v = r()
      for (let j = 0; j < position.count; j++) {
        const y = position.getY(j), t = y / length
        const bend = 4 * t * (1 - t) * bow
        position.setX(j, position.getX(j) + lean * (bottom + y - .72) + bend)
        uv.setXY(j, u + uv.getX(j), v + y / 1.8)
      }
      geometry.computeVertexNormals()
      const corroded = i % 3 === 0 || (i === 2 && bay === 0)
      const bar = new T.Mesh(geometry, corroded ? rust : paint)
      bar.position.set(x, bottom, .013)
      group.add(bar)
    }
  }
}
