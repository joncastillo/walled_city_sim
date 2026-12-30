import { builtin, isMatrix, isType, made, ofWidth, single, stretched, width, written, type Value } from './builtins.ts'
import { preprocess, type Defines, type Token } from './tokens.ts'

// Turns GLSL into WGSL, the shader language of WebGPU, so that a finish written for WebGL looks the same there. It
// knows as much of GLSL as finishes use: no structures of their own and no cube pictures. What it cannot read is an
// error, and the finish then falls back to the plain material.
//
// Everything outside a function, and what 'main' declares at its top, becomes a variable 'g_name' of the whole shader.
// The caller sets those that come from outside before it calls, and reads the results the same way. Pictures are
// written as '$name$', as only the renderer knows what they are called.
export type Global = { name: string, type: string, kind: 'uniform' | 'varying' | 'attribute' | 'own' }
export type Translated = { code: string, globals: Global[], pictures: string[] }
type Input = { name: string, type: string, out: boolean }
type Routine = { name: string, type: string, inputs: Input[], from: number, as: string }

const signs = [['||'], ['^^'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']]
const precision = ['highp', 'mediump', 'lowp', 'flat', 'smooth']

// 'mains' are pieces of 'main', which become the functions 'part_0', 'part_1' and so on. 'known' are names from outside.
export function translate(head: string, mains: string[], defines: Defines, known: Record<string, string>,
  stage: 'vertex' | 'fragment', externalReads: string[] = []): Translated {
  const all = [...preprocess([head, ...mains.map((main, i) => `void part_${i}() {\n${main}\n}`)].join('\n'), defines)]
  const globals = new Map<string, Global & { code: string, start?: string }>(), routines: Routine[] = [], pictures = new Set<string>()
  const helpers = new Set<string>(), done = new Map<Routine, string>(), used = new Set(externalReads)
  for (const [name, type] of Object.entries(known)) globals.set(name, { name, type, kind: 'own', code: 'g_' + name })
  let at = 0, scopes: Map<string, Value>[] = [], before: string[] = [], temporary = 0, top = false, returns = 'void'

  const peek = (ahead = 0) => all[at + ahead]?.text
  const take = (text?: string) => {
    const one = all[at++]
    if (!one || text !== undefined && one.text !== text) throw Error(`Expected ${text}, found ${one?.text} near ${near()}`)
    return one.text
  }
  const has = (text: string) => peek() === text && !!++at
  const near = () => all.slice(Math.max(0, at - 12), at + 4).map(one => one.text).join(' ')

  function skipBlock() {
    let deep = 0
    while (peek() !== '{') take()
    do { const one = take(); if (one === '{') deep++; else if (one === '}') deep-- } while (deep)
  }

  // Outside every function.
  while (at < all.length) {
    if (has(';')) continue
    if (peek() === 'precision') { while (take() !== ';'); continue }
    if (peek() === 'layout') { while (take() !== ')'); continue }
    let kind: Global['kind'] = 'own', constant = false
    for (;;) {
      const word = peek()
      if (word === 'uniform' || word === 'attribute' || word === 'varying') kind = word
      else if (word === 'in' || word === 'out') kind = stage === 'vertex' && word === 'in' ? 'attribute' : 'varying'
      else if (word === 'const') constant = true
      else if (!precision.includes(word)) break
      at++
    }
    // Three.js brings a few for its lamps. What uses one is an error later.
    if (peek() === 'struct') { skipBlock(); take(';'); continue }
    const type = take(), name = take()
    if (peek() === '(') {
      const inputs = readInputs(), from = at
      if (has(';')) continue
      skipBlock()
      const more = routines.filter(one => one.name === name).length
      routines.push({ name, type, inputs, from, as: /^part_\d+$/.test(name) ? name : `f_${name}${more ? '_' + more : ''}` })
      continue
    }
    for (let own = name; ; own = take()) {
      const full = has('[') ? `${type}[${count()}]` : type
      if (type === 'sampler2D') globals.set(own, { name: own, type, kind, code: `$${own}$` })
      else if (!isType(type)) throw Error('Unknown type ' + type)
      else {
        const start = has('=') ? expression(full).code : undefined
        globals.set(own, { name: own, type: full, kind: constant ? 'own' : kind, code: 'g_' + own, start })
      }
      if (!has(',')) break
    }
    take(';')
  }

  function count() {
    const size = take()
    take(']')
    if (!/^\d+$/.test(size)) throw Error('A list of unknown length: ' + size)
    return size
  }

  function readInputs() {
    const inputs: Input[] = []
    take('(')
    while (!has(')')) {
      let out = false
      while (['in', 'out', 'inout', 'const', ...precision].includes(peek())) out = take().includes('out') || out
      const type = take()
      if (type === 'void') continue
      const name = take()
      inputs.push({ name, type: has('[') ? `${type}[${count()}]` : type, out })
      has(',')
    }
    return inputs
  }

  function routine(one: Routine) {
    if (done.has(one)) return
    done.set(one, '')
    const kept = { at, scopes, before, top, returns }, scope = new Map<string, Value>()
    at = one.from
    scopes = [scope]
    before = []
    top = one.as === one.name
    returns = one.type
    const inputs: string[] = [], copies: string[] = []
    for (const { name, type, out } of one.inputs) {
      if (type === 'sampler2D') inputs.push(`${name}_: texture_2d<f32>, ${name}__sampler: sampler`)
      else if (out) inputs.push(`${name}_p: ptr<function, ${written(type)}>`)
      else { inputs.push(`${name}_i: ${written(type)}`); copies.push(`var ${name}_ = ${name}_i;`) }
      scope.set(name, { code: out ? `(*${name}_p)` : name + '_', type })
    }
    const body = block()
    const gives = one.type === 'void' ? '' : ' -> ' + written(one.type)
    done.set(one, `fn ${one.as}(${inputs.join(', ')})${gives} {\n${copies.join('\n')}\n${body}\n}`);
    ({ at, scopes, before, top, returns } = kept)
  }

  function block() {
    const lines: string[] = [], outer = top
    take('{')
    if (!outer) scopes.push(new Map())
    while (!has('}')) lines.push(statement())
    if (!outer) scopes.pop()
    return lines.join('\n')
  }

  // One that stands alone after 'if' or 'for' gets its braces here.
  function inner() {
    const was = top
    top = false
    let body
    if (peek() === '{') body = block()
    else { scopes.push(new Map()); body = statement(); scopes.pop() }
    top = was
    return `{\n${body}\n}`
  }

  const flushed = (line: string) => { const lines = [...before, line]; before = []; return lines.join('\n') }

  function statement(): string {
    const word = peek()
    if (word === '{') return inner()
    if (has(';')) return ''
    if (word === 'if') {
      take(); take('(')
      const asked = expression().code
      take(')')
      const lead = before
      before = []
      let text = `if (${asked}) ${inner()}`
      if (has('else')) text += ` else { ${peek() === '{' ? inner() : inner()} }`
      return [...lead, text].join('\n')
    }
    if (word === 'for') {
      take(); take('(')
      const was = top
      top = false
      scopes.push(new Map())
      const start = peek() === ';' ? (take(), ';') : statement()
      const asked = peek() === ';' ? '' : expression().code
      take(';')
      const step = peek() === ')' ? '' : simple()
      take(')')
      if (before.length) throw Error('Too much in one for line')
      const text = `{ ${start}\nfor (; ${asked}; ${step.replace(/;$/, '')}) ${inner()} }`
      scopes.pop()
      top = was
      return text
    }
    if (word === 'while') {
      take(); take('(')
      const asked = expression().code
      take(')')
      if (before.length) throw Error('Too much in one while line')
      return `while (${asked}) ${inner()}`
    }
    if (word === 'break' || word === 'continue' || word === 'discard') { take(); take(';'); return word + ';' }
    if (word === 'return') {
      take()
      if (has(';')) return 'return;'
      const { code } = expression(returns)
      take(';')
      return flushed(`return ${code};`)
    }
    if (word === 'const' || precision.includes(word) || isType(word) && all[at + 1]?.kind === 'name') return declaration()
    const text = simple()
    take(';')
    return flushed(text)
  }

  function declaration() {
    while (peek() === 'const' || precision.includes(peek())) at++
    const type = take(), lines: string[] = []
    do {
      const name = take(), full = has('[') ? `${type}[${count()}]` : type
      const start = has('=') ? expression(full).code : undefined
      lines.push(...before)
      before = []
      if (top) {
        // The parts of 'main' share these, so they belong to the whole shader.
        globals.set(name, { name, type: full, kind: 'own', code: 'g_' + name })
        used.add(name)
        if (start) lines.push(`g_${name} = ${start};`)
      } else {
        // A new one of the same name in a block inside hides the one outside.
        scopes[scopes.length - 1].set(name, { code: name + '_', type: full })
        lines.push(`var ${name}_: ${written(full)}${start ? ' = ' + start : ''};`)
      }
    } while (has(','))
    take(';')
    return lines.join('\n')
  }

  // A line that sets something or calls something.
  function simple(): string {
    if (peek() === '++' || peek() === '--') { const sign = take(), one = unary(); return `${one.code} ${sign[0]}= ${unit(one.type)};` }
    const left = unary(), sign = peek()
    if (sign === '++' || sign === '--') { take(); return `${left.code} ${sign[0]}= ${unit(left.type)};` }
    if (!/^([-+*/%]|<<|>>)?=$/.test(sign)) return left.code.includes('(') &&
      !left.code.startsWith('(') ? (left.type === 'void' ? '' : '_ = ') + left.code + ';' : ''
    take()
    let right = expression(left.type)
    if (peek() === '=') throw Error('Two set in one line')
    const parts = /^(.*)\.([xyzw]{2,4})$/.exec(left.code)
    if (!parts) return `${left.code} ${sign} ${sign === '=' ? stretched(right, left.type) : right.code};`
    // WebGPU sets one part of a vector at a time.
    if (sign !== '=') right = { code: `${left.code} ${sign.slice(0, -1)} ${right.code}`, type: left.type }
    const held = `t${temporary++}`
    return `let ${held} = ${stretched(right, left.type)};\n` + [...parts[2]].map((part,
      i) => `${parts[1]}.${part} = ${held}.${'xyzw'[i]};`).join(' ')
  }
  const unit = (type: string) => single(type) === 'float' ? '1.' : '1'

  function expression(wanted?: string): Value {
    const asked = binary(0)
    if (!has('?')) {
      // Whole numbers are written without a point also where a broken number is meant.
      if (wanted === 'float' && asked.type === 'int') return { code: `f32(${asked.code})`, type: 'float' }
      return asked
    }
    const yes = expression(wanted)
    take(':')
    const no = expression(wanted), type = width(yes.type) >= width(no.type) ? yes.type : no.type
    return { code: `select(${stretched(no, type)}, ${stretched(yes, type)}, ${asked.code})`, type }
  }

  function binary(level: number): Value {
    if (level === signs.length) return unary()
    let left = binary(level + 1)
    while (signs[level].includes(peek())) {
      const sign = take(), right = binary(level + 1)
      if (sign === '^^') left = { code: `(${left.code} != ${right.code})`, type: 'bool' }
      else if (sign === '==' || sign === '!=') {
        const text = `(${left.code} ${sign} ${right.code})`
        left = { code: width(left.type) > 1 ? `${sign === '==' ? 'all' : 'any'}${text}` : text, type: 'bool' }
      } else if (level < 3 || level === 7) left = { code: `(${left.code} ${sign} ${right.code})`, type: 'bool' }
      else left = { code: `(${left.code} ${sign} ${right.code})`, type: joined(left.type, sign, right.type) }
    }
    return left
  }

  function joined(a: string, sign: string, b: string) {
    if (sign === '*' && isMatrix(a) && width(b) > 1) return b
    if (sign === '*' && isMatrix(b) && width(a) > 1) return a
    if (isMatrix(b)) return b
    return width(b) > width(a) ? b : a
  }

  function unary(): Value {
    if (has('+')) return unary()
    if (peek() === '-' || peek() === '!' || peek() === '~') { const sign = take(), one = unary(); return { code: `(${sign}${one.code})`,
      type: one.type } }
    let one = primary()
    for (;;) {
      if (has('.')) one = part(one, take())
      else if (has('[')) {
        const which = expression().code
        take(']')
        const list = /^(\w+)\[/.exec(one.type)
        one = { code: `${one.code}[${which}]`, type: list ? list[1] : isMatrix(one.type) ? 'vec' + one.type[3] : single(one.type) }
      } else return one
    }
  }

  function part(one: Value, name: string): Value {
    const letters = [...name].map(letter => 'xyzw'['rgba'.indexOf(letter)] ?? 'xyzw'['stpq'.indexOf(letter)] ?? letter).join('')
    if (!/^[xyzw]{1,4}$/.test(letters)) throw Error('Unknown part ' + name)
    if (width(one.type) === 1) return { code: made(ofWidth(one.type, letters.length), [one]).code, type: ofWidth(one.type, letters.length) }
    return { code: `${one.code}.${letters}`, type: ofWidth(single(one.type), letters.length) }
  }

  function primary(): Value {
    if (has('(')) { const inside = expression(); take(')'); return { code: `(${inside.code})`, type: inside.type } }
    const one: Token = all[at], name = take()
    if (one.kind === 'number') {
      if (/^\d+$/.test(name) || /^0[xX]/.test(name) || /[uU]$/.test(name)) return { code: name.toLowerCase(),
        type: /[uU]$/.test(name) ? 'uint' : 'int' }
      return { code: name.replace(/[fF]$/, ''), type: 'float' }
    }
    if (name === 'true' || name === 'false') return { code: name, type: 'bool' }
    if (peek() === '(') return call(name)
    for (let i = scopes.length - 1; i >= 0; i--) { const own = scopes[i].get(name); if (own) return own }
    const shared = globals.get(name)
    if (!shared) throw Error('Unknown name ' + name)
    if (shared.type === 'sampler2D') pictures.add(name)
    used.add(name)
    return shared
  }

  function call(name: string): Value {
    const given: Value[] = []
    take('(')
    while (!has(')')) { given.push(expression()); has(',') }
    if (isType(name)) return made(name, given)
    const fits = routines.filter(one => one.name === name && one.inputs.length === given.length)
    const one = fits.find(({ inputs }) => inputs.every(({ type }, i) => type === given[i].type)) ?? fits[0]
    if (!one) {
      const found = builtin(name, given, stage, helper => helpers.add(helper))
      if (!found) throw Error('Unknown function ' + name)
      return found
    }
    routine(one)
    const after: string[] = []
    const inputs = one.inputs.map(({ type, out }, i) => {
      const { code } = given[i]
      if (type === 'sampler2D') return `${code}, ${code}_sampler`
      if (!out) return type === 'float' && given[i].type === 'int' ? `f32(${code})` : code
      // Only a variable of the function itself can be handed over to be filled.
      const held = `t${temporary++}`
      before.push(`var ${held} = ${code};`)
      after.push(`${code} = ${held};`)
      return '&' + held
    })
    const text = `${one.as}(${inputs.join(', ')})`
    if (!after.length) return { code: text, type: one.type }
    if (one.type === 'void') { before.push(text + ';', ...after); return { code: '', type: 'void' } }
    const held = `t${temporary++}`
    before.push(`let ${held} = ${text};`, ...after)
    return { code: held, type: one.type }
  }

  for (const one of routines) if (/^part_\d+$/.test(one.name)) routine(one)
  const kept = [...globals.values()].filter(({ name }) => used.has(name))
  // What a starting value reads has to be there as well.
  const lines = kept.filter(({ type }) => type !== 'sampler2D')
    .map(({ code, type, start }) => `var<private> ${code}: ${written(type)}${start ? ' = ' + start : ''};`)
  return {
    code: [...lines, ...helpers, ...done.values()].join('\n'),
    globals: kept.map(({ name, type, kind }) => ({ name, type, kind })), pictures: [...pictures],
  }
}
