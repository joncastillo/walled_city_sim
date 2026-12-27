// Reads GLSL text into tokens and settles its '#' lines, as the browser does before it builds a shader.
export type Token = { kind: 'name' | 'number' | 'sign', text: string }
type Macro = { inputs?: string[], body: Token[] }
export type Defines = Record<string, string>

const pattern = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(\d+\.\d*(?:[eE][-+]?\d+)?[fF]?|\.\d+(?:[eE][-+]?\d+)?[fF]?|\d+[eE][-+]?\d+[fF]?|0[xX][\da-fA-F]+[uU]?|\d+[uU]?)|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|&&|\|\||\^\^|<=|>=|==|!=|\+=|-=|\*=|\/=|%=|<<|>>|[-+*/%<>=!?:;,.(){}[\]&|^~])/y

export function tokens(text: string): Token[] {
  const all: Token[] = []
  pattern.lastIndex = 0
  while (pattern.lastIndex < text.length) {
    const at = pattern.lastIndex, found = pattern.exec(text)
    if (!found) throw Error('Unreadable shader text: ' + text.slice(at, at + 30))
    const [, number, name, sign] = found
    if (number) all.push({ kind: 'number', text: number })
    else if (name) all.push({ kind: 'name', text: name })
    else if (sign) all.push({ kind: 'sign', text: sign })
  }
  return all
}

// The tokens left after '#ifdef' and its like, with every '#define' filled in.
export function preprocess(text: string, defines: Defines): Token[] {
  const macros = new Map<string, Macro>(Object.entries(defines).map(([name, value]) => [name, { body: tokens(value) }]))
  const out: Token[] = [], branches: { on: boolean, taken: boolean, outer: boolean }[] = []
  let on = true, plain = ''
  const flush = () => { out.push(...expand(tokens(plain), macros)); plain = '' }
  // A comment can hold a '#', and a '#' line can go on over the next one.
  const lines = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\\\r?\n/g, ' ').split('\n')
  for (const line of lines) {
    const [, word, rest] = /^\s*#\s*(\w+)\s*(.*?)\s*(?:\/\/.*)?$/.exec(line) ?? []
    if (!word) { if (on) plain += line + '\n'; continue }
    if (on) flush()
    const last = branches[branches.length - 1]
    if (word === 'ifdef' || word === 'ifndef' || word === 'if') {
      const yes = on && (word === 'if' ? holds(rest, macros) : macros.has(rest) === (word === 'ifdef'))
      branches.push({ on: yes, taken: yes, outer: on })
    } else if (word === 'elif') {
      last.on = last.outer && !last.taken && holds(rest, macros)
      last.taken ||= last.on
    } else if (word === 'else') last.on = last.outer && !last.taken
    else if (word === 'endif') branches.pop()
    else if (on && word === 'define') {
      const [, name, inputs, body] = /^(\w+)(?:\(([^)]*)\))?\s*(.*)$/.exec(rest)!
      macros.set(name, { inputs: inputs?.split(',').map(one => one.trim()), body: tokens(body) })
    } else if (on && word === 'undef') macros.delete(rest)
    on = branches.length ? branches[branches.length - 1].on : true
  }
  flush()
  return out
}

function expand(all: Token[], macros: Map<string, Macro>, busy: string[] = []): Token[] {
  const out: Token[] = []
  for (let i = 0; i < all.length; i++) {
    const { kind, text } = all[i], macro = kind === 'name' && !busy.includes(text) ? macros.get(text) : undefined
    if (!macro || macro.inputs && all[i + 1]?.text !== '(') { out.push(all[i]); continue }
    let body = macro.body
    if (macro.inputs) {
      const given: Token[][] = [[]]
      let deep = 1
      for (i += 2; ; i++) {
        if (i >= all.length) throw Error('A macro is not closed: ' + text)
        const one = all[i].text
        if ('([{'.includes(one)) deep++
        else if (')]}'.includes(one) && !--deep) break
        if (one === ',' && deep === 1) given.push([])
        else given[given.length - 1].push(all[i])
      }
      const filled = given.map(one => expand(one, macros, busy)), { inputs } = macro
      body = body.flatMap(one => one.kind === 'name' && inputs.includes(one.text) ? filled[inputs.indexOf(one.text)] : [one])
    }
    out.push(...expand(body, macros, [...busy, text]))
  }
  return out
}

// The value of an '#if' line. A name that is not defined counts as 0.
function holds(text: string, macros: Map<string, Macro>) {
  const asked = text.replace(/defined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a, b) => macros.has(a ?? b) ? '1' : '0')
  const all = expand(tokens(asked), macros)
  let at = 0
  const order = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']]
  const does: Record<string, (a: number, b: number) => number | boolean> = {
    '||': (a, b) => a || b, '&&': (a, b) => a && b, '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b,
    '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '+': (a, b) => a + b, '-': (a, b) => a - b,
    '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b,
  }
  function value(level: number): number {
    if (level === order.length) {
      const one = all[at++]
      if (one?.text === '!') return Number(!value(level))
      if (one?.text === '-') return -value(level)
      if (one?.text === '(') { const inside = value(0); at++; return inside }
      return one?.kind === 'number' ? Number(one.text) : 0
    }
    let left = value(level + 1)
    while (order[level].includes(all[at]?.text)) { const sign = all[at++].text; left = Number(does[sign](left, value(level + 1))) }
    return left
  }
  return !!value(0)
}
