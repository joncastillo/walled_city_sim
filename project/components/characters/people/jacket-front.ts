import * as T from 'three'

type Panel = [number, number, number][]

// Work on the same surface as the coat. The facing, pockets and lower
// buttons all need the hips as well as the upper body when she leans.
export function jacketFront(hem: number, top: number, fabric: string, shirt: string,
  surface: (y: number, a: number, out: number) => T.Vector3,
  sew: (p: T.Vector3, tint: T.Color) => number, stitch: (rows: number[][]) => void) {
  const base = new T.Color(fabric)
  const tint = (hex: string) => {
    const { r, g, b } = new T.Color(hex)
    return new T.Color(r / Math.max(.03, base.r), g / Math.max(.03, base.g), b / Math.max(.03, base.b))
  }
  const lining = tint(shirt), facing = new T.Color(.89, .89, .89)
  const edge = new T.Color(.67, .67, .69)
  function panel(rows: Panel, colour: T.Color, height: number, wide = 10) {
    const rings = rows.map(([y, start, end]) =>
      Array.from({ length: wide + 1 }, (_, k) => {
        const u = k / wide, a = T.MathUtils.lerp(start, end, u)
        const lip = k === 0 || k === wide
        const lift = lip ? .001 : height + .00086 * Math.sin(u * Math.PI)
        return sew(surface(y, a, lift), lip && colour === facing ? edge : colour)
      }))
    stitch(rings)
  }
  const vee = top - .166, neck = top - .004
  const open = (y: number) => .48 * T.MathUtils.smoothstep(y, vee - .01, neck)
  const rows = (a: number, b: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => T.MathUtils.lerp(a, b, i / n))
  const yoke = rows(vee, neck, 32)
  panel(yoke.map(y => [y, -open(y), open(y)]), lining, .0024)
  panel(rows(hem + .003, vee, 48).map(y => [y, -.04, .088]), facing, .002, 6)
  for (const sign of [-1, 1]) {
    panel(yoke.map((y, i) => {
      const fold = .04 + .28 * Math.sin(i / 32 * Math.PI * .77)
      return [y, sign * open(y), sign * (open(y) + fold)]
    }), facing, .0045)
    panel(rows(top - .019, top, 8).map(y => [y, sign * .69, sign * Math.PI]), facing, .004, 32)
    const pocket = hem + .128
    panel(rows(pocket - .097, pocket, 13).map(y => [y, sign * .34, sign * 1.05]), facing, .0023)
    panel(rows(pocket - .009, pocket + .009, 4).map(y => [y, sign * .32, sign * 1.065]), facing, .0046)
  }
  const dark = tint('#453b35'), rim = tint('#655446')
  const profile = [[.007, -.002], [.0075, .0012], [.0065, .0021], [.0057, .002], [.004, .001], [0, .001]]
  for (const y of rows(hem + .063, vee - .012, 4)) {
    const middle = surface(y, .027, .004)
    const up = surface(y + .007, .027, 0).sub(surface(y - .007, .027, 0)).normalize()
    const across = surface(y, .07, 0).sub(surface(y, -.016, 0)).normalize()
    const normal = new T.Vector3().crossVectors(up, across).normalize()
    stitch(profile.map(([radius, out], j) => Array.from({ length: 17 }, (_, k) => {
      const angle = Math.PI * k / 8
      const p = middle.clone().addScaledVector(normal, out)
      p.addScaledVector(up, radius * Math.sin(angle)).addScaledVector(across, radius * Math.cos(angle))
      return sew(p, j === 2 ? rim : dark)
    })))
  }
}
