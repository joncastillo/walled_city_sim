import * as T from 'three'
import type { Value, Values } from './format'

// Turns settings into plain words and numbers for the file, and back.
const sets = { Color: T.Color, Vector2: T.Vector2, Vector3: T.Vector3, Vector4: T.Vector4, Matrix3: T.Matrix3, Matrix4: T.Matrix4,
  Quaternion: T.Quaternion, Euler: T.Euler }
type SetName = keyof typeof sets
const setName = (value: object) => (Object.keys(sets) as SetName[]).find(name => value.constructor === sets[name])

// 'picture' takes in a texture and gives its number. 'lost' hears about what a file cannot hold.
export type Taker = { texture(value: T.Texture): number | undefined, lost(what: string): void }

export function writeValue(value: unknown, taker: Taker, where: string): Value | undefined {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : { set: 'number', to: [Math.sign(value)] }
  if (value === undefined) return undefined
  if (typeof value === 'object') {
    if (value instanceof T.Texture) {
      const texture = taker.texture(value)
      if (texture !== undefined) return { texture }
      return void taker.lost(where)
    }
    const set = setName(value)
    if (set) return { set, to: (value as T.Vector3).toArray() as number[] }
    if (Array.isArray(value)) {
      const all = value.map((one, i) => one === undefined ? { set: 'none', to: [] } : writeValue(one, taker, where + '.' + i))
      return all.includes(undefined) ? undefined : all as Value[]
    }
    if (Object.getPrototypeOf(value) === Object.prototype) return { values: writeValues(value, taker, where) }
  }
  taker.lost(where)
}

export function writeValues(all: object, taker: Taker, where: string): Values {
  const out: Values = {}
  for (const [name, one] of Object.entries(all)) {
    const value = writeValue(one, taker, where + '.' + name)
    if (value !== undefined) out[name] = value
  }
  return out
}

// What of an object is not as in a new one of its kind.
export function changed(object: object, usual: object, leave: Set<string>, taker: Taker, where: string) {
  const out: Values = {}
  for (const name of Object.keys(object)) {
    if (leave.has(name)) continue
    const value = (object as Record<string, unknown>)[name], plain = (usual as Record<string, unknown>)[name]
    if (value === plain) continue
    const written = writeValue(value, taker, where + '.' + name)
    if (written !== undefined && JSON.stringify(written) !== JSON.stringify(writeValue(plain, taker, where))) out[name] = written
  }
  return out
}

type Reader = { texture(number: number): T.Texture, live(name: string): T.IUniform }
export function readValue(value: Value, reader: Reader): unknown {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(one => readValue(one, reader))
  if ('set' in value && value.set === 'none') return undefined
  if ('set' in value) return value.set === 'number'
    ? value.to[0] * Infinity || NaN
    : new sets[value.set as SetName]().fromArray(value.to as never)
  if ('texture' in value) return reader.texture(value.texture)
  if ('values' in value) return readValues(value.values, reader)
  return reader.live(value.live)
}
export function readValues(all: Values, reader: Reader) {
  const out: Record<string, unknown> = {}
  for (const name in all) out[name] = readValue(all[name], reader)
  return out
}
// Sets the settings of a new object.
export function setValues(object: object, all: Values, reader: Reader) {
  Object.assign(object, readValues(all, reader))
}
