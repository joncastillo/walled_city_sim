import * as T from 'three'
import { box, grime, rod, type XYZ } from '../../../../../../../engine/objects'
import { scan } from '../../../../../../materials/scans'
import { lot, stair } from '../../plan'

// The Japanese section shows a single pitch over the final flight. Arranz's
// cutaway shows the short runs of corrugated zinc, patched at different times.
export function roofStair(): T.Group {
  const g = new T.Group()
  g.name = 'Roof stair shelter'
  g.userData.excludeFromBake = true
  const a = stair.landing, b = stair.end, north = stair.inner, south = lot.south
  const pitch = (x: number) => 2.93 - .123 * (x - a)
  const steel = new T.MeshStandardMaterial({ ...scan('green_metal_rust'), color: '#d2b59c',
    metalness: .23, roughness: .85, normalScale: new T.Vector2(.35,.35) })
  steel.userData.grain = .7
  const zinc = new T.MeshStandardMaterial({ ...scan('rusty_metal_02', grime), side: T.DoubleSide,
    vertexColors: true, roughness: .84, metalness: .19, normalScale: new T.Vector2(.32,.32) })
  const rust = new T.Color('#985534')
  const paints = ['#a3b1ae', '#87989b', '#98a5a3', '#927c70', '#aeb0a1']
  function sheet(n: number, width: number, length: number, point: (u: number, v: number, wave: number) => XYZ) {
    const levels = 10, ribs = Math.round(width / .085)
    const geo = new T.PlaneGeometry(1, 1, ribs * 6, levels)
    const { position, uv } = geo.attributes
    const colour = new Float32Array(position.count * 3)
    const base = new T.Color(paints[n % paints.length]), tint = new T.Color()
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      const wave = Math.cos(u * ribs * 2 * Math.PI)
      const run = Math.sin(u * 51 + n * 13) * Math.cos(u * 19 + 2 * v)
      const edge = (1 - v) ** 8
      const bent = .004 * edge * Math.sin(u * 14 + n)
      position.setXYZ(i, ...point(u * width, v * length, wave * .012 + bent))
      uv.setXY(i, u * width * .65 + n * .31, v * length * .46 + n * .17)
      tint.copy(base).lerp(rust, Math.min(1, .61 * edge + Math.max(0, run - .62) * 1.95))
        .multiplyScalar(.88 + wave * .14).toArray(colour, i * 3)
    }
    geo.setAttribute('color', new T.BufferAttribute(colour, 3))
    geo.computeVertexNormals()
    const panel = new T.Mesh(geo, zinc)
    panel.name = 'Corrugated zinc'
    g.add(panel)
  }

  const post = (x: number, z: number, foot: number, size: number) => {
    const h = pitch(x) - .079 - foot
    box(g, [x, foot + h / 2, z], [.055, h, size], steel)
  }
  const near = a + .103, far = b - .102, rear = north + .045, front = south - .052
  // Pick up the exposed edge of the north partition, behind the existing
  // round rail. The two south brackets bear on the parapet above the turn.
  for (const x of [near, a + 1.09, stair.turn, far]) post(x, rear, -.2, .015)
  for (const x of [stair.turn + .13, far]) {
    box(g, [x, 1.062, south - .05], [.12, .076, .10], steel)
    post(x, front, 1.1, .052)
  }
  const run = b - a - .1
  for (const z of [rear, front]) {
    const slope = box(g, [(a + b) / 2, pitch((a + b) / 2) - .126, z],
      [Math.hypot(run, run * .123), .095, .05], steel)
    slope.rotation.z = -Math.atan(.123)
  }
  for (const x of [near, a + 1.09, stair.turn, far]) {
    box(g, [x, pitch(x) - .045, (north + south) / 2], [.053, .068, south - north - .035], steel)
  }
  // A welded knee stiffens the unsupported corner above the clear exit.
  rod(g, [near, 2.34, rear], [near, pitch(near) - .05, rear + .71], .024, steel)
  rod(g, [stair.turn + .13, 1.29, front], [a + 1.03, pitch(a + 1.03) - .13, front], .021, steel)
  for (let i = 0; i < 3; i++) {
    const depth = (south - north) / 3
    sheet(i, depth, b - a - .018 * (i % 2), (u, v, wave) => {
      const x = b - v - .018 * (i % 2)
      return [x, pitch(x) + wave, north + i * depth + u]
    })
  }
  // Turn the exposed roof edges down over the end purlins.
  const flashing = '#736759'
  for (const x of [a + .027, b - .023])
    box(g, [x, pitch(x) - .034, (north + south) / 2], [.012, .094, south - north - .004], flashing)

  // A barred slot below the eave vents the stairwell. Keep the bottom
  // course above the rail and the whole east screen above the half landing.
  for (const h of [.04, .89, 1.043, 1.94, 2.29])
    box(g, [(a + b) / 2, h, north + .045], [run, .04, .026], steel)
  for (let i = 0; i < 3; i++) {
    const w = run / 3
    // A shallow rib fits behind the original guard. The back of the
    // sheet is 26 mm from the rail centreline, outside its 25 mm radius.
    sheet(i + 6, w, 1.02, (u, v, wave) => [a + .05 + i * w + u, v - .012, north + .032 + wave * .37])
    sheet(i + 4, w, .97, (u, v, wave) => [a + .05 + i * w + u, 1.008 + v, north + .021 + wave])
    sheet(i + 7, w, 1, (u, v, wave) => {
      const x = a + .05 + i * w + u
      return [x, 2.26 + v * (pitch(x) - 2.29), north + .021 + wave]
    })
  }
  for (let i = 0; i < 16; i++) {
    const x = a + .145 + i * .193
    rod(g, [x, 1.94, north + .045], [x, 2.29, north + .045], .008, steel, 6)
  }
  // The hem follows the rise of the welded brace above the return
  // flight. Only the last bay, above the half landing, reaches the sill.
  const start = a + 1.03, elbow = stair.turn + .13
  for (const [i, x0, x1, low, high] of [
    [3, start, elbow, pitch(start) - .13, 1.29],
    [5, elbow, far, 1.12, 1.12],
  ]) {
    sheet(i, x1 - x0, 1, (u, v, wave) => {
      const x = x0 + u, foot = low + (high - low) * u / (x1 - x0)
      return [x, foot + v * (pitch(x) - .056 - foot), south - .019 + wave * .76]
    })
  }
  box(g, [(elbow + far) / 2, 1.15, front], [far - elbow - .055, .05, .046], steel)
  for (const h of [1.077, 1.85])
    box(g, [far, h, (north + south) / 2], [.046, .047, south - north - .08], steel)
  for (let i = 0; i < 3; i++) {
    const width = (south - north - .08) / 3
    sheet(9 + i, width, pitch(far) - 1.08, (u, v, wave) => [far + .035 + wave, 1.04 + v, rear + width * i + u])
  }
  return g
}
