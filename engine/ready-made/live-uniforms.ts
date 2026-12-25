import type { IUniform } from 'three'

// Numbers that the game changes while it runs and that shaders read, such as the time or how wet the street is. A
// finished part of the world is stored without the code that made it, so its shaders find these by name.
const named = new Map<string, IUniform>()

export function liveUniform<V>(name: string, value: V): IUniform<V> {
  const uniform = { value }
  if (named.has(name)) throw Error('Two live uniforms are called ' + name)
  named.set(name, uniform)
  return uniform
}

export const uniformNamed = (name: string) => named.get(name)
export function nameOfUniform(uniform: unknown) {
  for (const [name, one] of named) if (one === uniform) return name
}
