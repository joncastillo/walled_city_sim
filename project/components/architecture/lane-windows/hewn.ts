import * as T from 'three'

// Smooth value noise from 0 to 1, the same every run.
export function noise(x: number, y: number, z: number) {
  const hash = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) }
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), ease = (t: number) => t * t * (3 - 2 * t)
  const u = ease(x - X), v = ease(y - Y), w = ease(z - Z), mix = T.MathUtils.lerp
  const plane = (c: number) => mix(mix(hash(X, Y, c), hash(X + 1, Y, c), u), mix(hash(X, Y + 1, c), hash(X + 1, Y + 1, c), u), v)
  return mix(plane(Z), plane(Z + 1), w)
}

// A hand-broken stone filling w by h by d about its middle: arrises knocked round, faces humped and pitted.
// It never reaches outside that box, so what is laid beside it stays clear. A dressed stone takes less rough.
export function hewnStone(w: number, h: number, d: number, seed: number, rough = 1) {
  const cuts = (n: number) => Math.max(2, Math.min(14, Math.round(n / .01)))
  const g = new T.BoxGeometry(w, h, d, cuts(w), cuts(h), cuts(d)), p = g.attributes.position, uv = g.attributes.uv, normal = g.attributes.normal
  const half = [w / 2, h / 2, d / 2], soft = Math.min(.016, Math.min(w, h, d) * .34)
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)]
    // Stone-sized coordinates for the texture, from the flat face before it is broken.
    const n = [normal.getX(i), normal.getY(i), normal.getZ(i)]
    uv.setXY(i, ((Math.abs(n[0]) > .5 ? at[2] : at[0]) + seed * .013) / .3, ((Math.abs(n[1]) > .5 ? at[2] : at[1]) + seed * .029) / .3)
    const core = at.map((v, k) => T.MathUtils.clamp(v, soft - half[k], half[k] - soft))
    const out = new T.Vector3(at[0] - core[0], at[1] - core[1], at[2] - core[2]).normalize()
    const [x, y, z] = at.map(v => v + seed)
    const sunk = (noise(x * 24, y * 24, z * 24) * Math.min(.018, Math.min(w, h, d) * .3) + noise(x * 85, y * 85, z * 85) * Math.min(.005, d * .1)) * rough
    const [a, b, c] = core.map((v, k) => v + out.getComponent(k) * (soft - sunk))
    p.setXYZ(i, a, b, c)
  }
  g.computeVertexNormals()
  // Half-blend the normals across the box's seams: broken arrises, neither knife sharp nor rounded like soap.
  const sums = new Map<string, T.Vector3>(), keys: string[] = []
  for (let i = 0; i < p.count; i++) {
    const key = keys[i] = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(5)).join()
    let sum = sums.get(key)
    if (!sum) sums.set(key, sum = new T.Vector3())
    sum.add(new T.Vector3().fromBufferAttribute(normal, i))
  }
  for (let i = 0; i < p.count; i++) {
    const own = new T.Vector3().fromBufferAttribute(normal, i)
    own.lerp(sums.get(keys[i])!.clone().normalize(), .65).normalize()
    normal.setXYZ(i, own.x, own.y, own.z)
  }
  return g
}
