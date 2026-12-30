import * as T from 'three'

const { smoothstep, lerp } = T.MathUtils

// The young boy's trousers run down into separate shoes. Keep their skin weights
// and seam but shape the exposed leg about the actual shin, in metres.
export function bareShin(points: T.BufferAttribute | T.InterleavedBufferAttribute, i: number, socks: boolean) {
  const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
  const side = Math.sign(x), up = smoothstep(y, .063, .312)
  const calf = smoothstep(y, .088, .214) * (1 - smoothstep(y, .214, .298))
  const knee = smoothstep(y, .187, .306)
  const thigh = smoothstep(y, .307, .41)
  const blend = smoothstep(y, .373, .41)
  const ankle = 1 - smoothstep(y, .063, .086)
  const shin = smoothstep(y, .096, .218) * (1 - smoothstep(y, .23, .312))
  const a = .0736 - .0047 * up - .0032 * thigh
  const b = .0092 - .0194 * up + .0035 * calf
  const dx = Math.abs(x) - a, dz = z - b
  const length = Math.max(.004, Math.hypot(dx, dz))
  const u = dx / length, v = dz / length
  const rib = socks ? .0023 * (1 - smoothstep(y, .139, .145)) : 0
  const width = .0225 + .0105 * calf + .0103 * knee + .0105 * thigh + .002 * ankle + rib
  const hollow = .0027 * Math.exp(-(((y - .27) / .018) ** 2))
  const depth = width - hollow + .0043 * shin + .0033 * knee + .0014 * ankle
  // The calf is fuller on the inside and the kneecap lies forward of the joint.
  const kneecap = Math.exp(-(((y - .313) / .019) ** 2)) * Math.max(0, -v) ** 3
  const outer = side * (a + u * (width - .68 * hollow) - calf * .0024)
  const front = b + v * depth - .0041 * kneecap
  points.setXYZ(i, lerp(outer, x, blend), y, lerp(front, z, blend))
}

// Short cotton socks knitted in two colours. The same cut coordinates run down
// both legs and follow the ankle in a step. Fade the fine rib with distance.
export const stripedSocks = `
  float sock = 1. - smoothstep(.122, .124, y);
  float band = smoothstep(.094, .096, y) - smoothstep(.099, .101, y);
  band += smoothstep(.106, .108, y) - smoothstep(.113, .115, y);
  float rib = (x - .0736) * 1640. + cut.z * 860.;
  float knit = .962 + .038 * cos(rib) * (1. - smoothstep(1., 3., fwidth(rib)));
  float dim = .74 + .26 * smoothstep(.044, .075, y);
  vec3 cotton = mix(vec3(.68,.651,.604), vec3(.034,.061,.15), band) * knit * dim;
  flesh = mix(flesh, cotton, sock);
  flesh *= 1. - .16 * smoothstep(.115,.123,y) * (1. - smoothstep(.123,.13,y));
`
