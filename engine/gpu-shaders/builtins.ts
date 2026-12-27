// The functions that GLSL has built in, written the way WebGPU wants them. WebGPU does not stretch one number over a
// vector by itself, so that is done here.
export type Value = { code: string, type: string }

const vectors: Record<string, [string, number]> = {
  vec2: ['f32', 2], vec3: ['f32', 3], vec4: ['f32', 4], ivec2: ['i32', 2], ivec3: ['i32', 3], ivec4: ['i32', 4],
  uvec2: ['u32', 2], uvec3: ['u32', 3], uvec4: ['u32', 4], bvec2: ['bool', 2], bvec3: ['bool', 3], bvec4: ['bool', 4],
}
const plain: Record<string, string> = { float: 'f32', int: 'i32', uint: 'u32', bool: 'bool', mat2: 'mat2x2<f32>', mat3: 'mat3x3<f32>',
  mat4: 'mat4x4<f32>' }
export const isType = (name: string) => name in plain || name in vectors || name === 'sampler2D' || name === 'void'
export const width = (type: string) => vectors[type]?.[1] ?? 1
export const isMatrix = (type: string) => /^mat\d$/.test(type)
export const single = (type: string) => ({ i: 'int', u: 'uint',
  b: 'bool' })[/^([iub])vec/.exec(type)?.[1] ?? ''] ?? (vectors[type] ? 'float' : type)
export const ofWidth = (one: string, n: number) => n === 1 ? one : ({ float: '', int: 'i', uint: 'u', bool: 'b' })[one] + 'vec' + n

export function written(type: string): string {
  const list = /^(\w+)\[(\d+)\]$/.exec(type)
  if (list) return `array<${written(list[1])}, ${list[2]}>`
  if (vectors[type]) return `vec${vectors[type][1]}<${vectors[type][0]}>`
  if (!plain[type]) throw Error('Unknown type ' + type)
  return plain[type]
}

export const stretched = ({ code, type }: Value, to: string) => width(to) > 1 && width(type) === 1 ? `${written(to)}(${code})` : code

const same = ['abs', 'acos', 'asin', 'atan', 'ceil', 'cos', 'cosh', 'degrees', 'exp', 'exp2', 'floor', 'fract', 'log', 'log2', 'normalize',
  'radians', 'round', 'sign', 'sin', 'sinh', 'sqrt', 'tan', 'tanh', 'trunc', 'fwidth', 'transpose', 'reflect', 'refract', 'cross']
const compare: Record<string, string> = { lessThan: '<', lessThanEqual: '<=', greaterThan: '>', greaterThanEqual: '>=', equal: '==',
  notEqual: '!=' }

// Undefined for a function that is not built in. 'need' asks for a small helper to go with the shader.
export function builtin(name: string, given: Value[], stage: 'vertex' | 'fragment', need: (helper: string) => void): Value | undefined {
  const [a, b, c] = given, codes = given.map(one => one.code), first = a?.type
  const wide = given.reduce((most, one) => width(one.type) > width(most) ? one.type : most, first ?? 'float')
  const all = (type = wide) => given.map(one => stretched(one, type)).join(', ')
  if (name === 'atan' && b) return { code: `atan2(${all()})`, type: wide }
  if (same.includes(name)) return { code: `${name}(${codes.join(', ')})`, type: first }
  if (['min', 'max', 'clamp', 'step', 'smoothstep', 'pow'].includes(name)) {
    // WebGL cards answer pow of a number just below 0 with 0. Here it would be no number at all, and a black point.
    if (name === 'pow') return { code: `pow(max(${stretched(a, wide)}, ${written(wide)}(0.)), ${stretched(b, wide)})`, type: wide }
    // GLSL lets the two edges come in either order on every card there is. WebGPU does not promise it.
    if (name === 'smoothstep') { need(smooth(wide)); return { code: `smooth_${wide}(${all()})`, type: wide } }
    return { code: `${name}(${all()})`, type: wide }
  }
  if (name === 'mod') { need(modulo(wide)); return { code: `mod_${wide}(${all()})`, type: wide } }
  if (name === 'mix') {
    if (single(c.type) === 'bool') return { code: `select(${codes.join(', ')})`, type: first }
    return { code: `mix(${stretched(a, wide)}, ${stretched(b, wide)}, ${stretched(c, wide)})`, type: wide }
  }
  if (['dot', 'length', 'distance', 'determinant'].includes(name)) {
    return { code: name === 'dot' && width(first) === 1 ? `(${codes[0]} * ${codes[1]})` : `${name}(${codes.join(', ')})`, type: 'float' }
  }
  if (name === 'inverse' && first === 'mat2') { need(turnedBack); return { code: `inverse_mat2(${codes[0]})`, type: first } }
  if (name === 'inversesqrt') return { code: `inverseSqrt(${codes[0]})`, type: first }
  if (name === 'faceforward') return { code: `faceForward(${codes.join(', ')})`, type: first }
  if (name === 'dFdx') return { code: `dpdx(${codes[0]})`, type: first }
  // Rows count from the top here and from the bottom in WebGL.
  if (name === 'dFdy') return { code: `(-dpdy(${codes[0]}))`, type: first }
  if (compare[name]) return { code: `(${codes[0]} ${compare[name]} ${codes[1]})`, type: 'bvec' + width(first) }
  if (name === 'any' || name === 'all') return { code: `${name}(${codes[0]})`, type: 'bool' }
  if (name === 'not') return { code: `(!${codes[0]})`, type: first }
  if (first === 'sampler2D') return picture(name, codes, stage, b, c)
}

function picture(name: string, [map, at, more, other]: string[], stage: 'vertex' | 'fragment', place?: Value,
  third?: Value): Value | undefined {
  const spot = `${map}, ${map}_sampler, ${at}`, type = 'vec4'
  if (name === 'texture2D' || name === 'texture') {
    if (stage === 'vertex') return { code: `textureSampleLevel(${spot}, 0.)`, type }
    return { code: third ? `textureSampleBias(${spot}, ${more})` : `textureSample(${spot})`, type }
  }
  if (name === 'textureLod' || name === 'texture2DLodEXT') return { code: `textureSampleLevel(${spot}, ${more})`, type }
  if (name === 'textureGrad' || name === 'texture2DGradEXT') return { code: `textureSampleGrad(${spot}, ${more}, ${other})`, type }
  if (name === 'textureSize') return { code: `vec2<i32>(textureDimensions(${map}, ${at}))`, type: 'ivec2' }
  if (name === 'texelFetch' && place) return { code: `textureLoad(${map}, ${at}, ${more})`, type }
}

const turnedBack = 'fn inverse_mat2(m: mat2x2<f32>) -> mat2x2<f32> {' +
  ' return mat2x2<f32>(m[1].y, -m[0].y, -m[1].x, m[0].x) * (1. / determinant(m)); }'
const modulo = (type: string) => `fn mod_${type}(x: ${written(type)}, y: ${written(type)}) -> ${written(type)} {
  return x - y * floor(x / y); }`
const smooth = (type: string) => `fn smooth_${type}(a: ${written(type)}, b: ${written(type)}, x: ${written(type)}) -> ${written(type)} {
  let t = clamp((x - a) / (b - a), ${written(type)}(0.), ${written(type)}(1.)); return t * t * (3. - 2. * t); }`

// 'vec3(...)' and its like. A longer vector or a larger matrix gives its first parts.
export function made(type: string, given: Value[]): Value {
  const [a] = given, codes = given.map(one => one.code).join(', ')
  if (given.length === 1 && isMatrix(type) && isMatrix(a.type) && a.type !== type) {
    const n = Number(type[3]), part = 'xyzw'.slice(0, n)
    return { code: `${written(type)}(${Array.from({ length: n }, (_, i) => `(${a.code})[${i}].${part}`).join(', ')})`, type }
  }
  if (given.length === 1 && isMatrix(type) && a.type === 'float') {
    const n = Number(type[3])
    return { code: `${written(type)}(${Array.from({ length: n * n }, (_, i) => i % (n + 1) ? '0.' : a.code).join(', ')})`, type }
  }
  const n = width(type)
  if (!isMatrix(type)) {
    // The last one given may be longer than what is left.
    let left = n
    const parts = given.map(({ code, type: from }) => {
      const has = width(from), takes = Math.min(has, left)
      left -= takes
      const cut = takes < has ? `(${code}).${'xyzw'.slice(0, takes)}` : code, kind = single(type)
      return given.length > 1 && single(from) !== kind ? `${written(ofWidth(kind, takes))}(${cut})` : cut
    })
    return { code: `${written(type)}(${parts.join(', ')})`, type }
  }
  return { code: `${written(type)}(${codes})`, type }
}
