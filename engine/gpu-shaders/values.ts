import * as T from 'three'
import { attribute, texture, uniform, uniformArray } from 'three/tsl'
import type { Node } from 'three/webgpu'
import type { Global, Translated } from './translate.ts'

// What a finish's shader reads from outside: its own uniforms, those that Three.js sets from the material, and the
// attributes of the shape. Things that look alike share one shader, so each value is read anew for each thing.
type Uniforms = Record<string, T.IUniform>
type Look = T.MeshPhysicalMaterial & { bumpScale: number }
type Shader = { uniforms: Uniforms, vertexShader: string, fragmentShader: string }

const base: Record<string, keyof typeof T.ShaderLib> = { MeshStandardMaterial: 'physical', MeshPhysicalMaterial: 'physical',
  MeshLambertMaterial: 'lambert', MeshPhongMaterial: 'phong', MeshBasicMaterial: 'basic' }
export const stockOf = (material: T.Material) => T.ShaderLib[base[material.type]]

// The shader as its WebGL patch leaves it. Its uniforms stay the ones that the game changes while it runs.
const patched = new WeakMap<T.Material, Shader>()
export function patchedShader(material: T.Material): Shader {
  let shader = patched.get(material)
  if (!shader) {
    const { vertexShader, fragmentShader } = stockOf(material)
    patched.set(material, shader = { uniforms: {}, vertexShader, fragmentShader })
    material.onBeforeCompile(shader as never, undefined as never)
  }
  return shader
}

const glow = new T.Color()
const usual: Record<string, (look: Look) => unknown> = {
  diffuse: look => look.color, emissive: look => glow.copy(look.emissive).multiplyScalar(look.emissiveIntensity),
  specular: look => (look as unknown as T.MeshPhongMaterial).specular,
  bumpScale: look => look.side === T.BackSide ? -look.bumpScale : look.bumpScale,
}

// A shader uses the same names on every draw. Resolve transforms and stock
// material fields once, but read the current material and its own uniforms each time.
export function readerFor(name: string) {
  const map = /^(\w+)Transform$/.exec(name)?.[1] as 'map' | undefined
  const read = map ? (look: Look) => {
    const picture = look[map]
    if (picture?.matrixAutoUpdate) picture.updateMatrix()
    return picture?.matrix
  } : usual[name] ?? ((look: Look) => look[name as keyof Look])
  return (material: T.Material, uniforms = patchedShader(material).uniforms) => {
    const own = uniforms[name]
    return own ? own.value : read(material as Look)
  }
}

type Drawn = { material: T.Material }
// Its type list differs from one kind of value to the next.
type Read = { onObjectUpdate(read: (drawn: Drawn, self: { value: unknown }) => unknown): Node }
const blank = new T.Texture()

function uniformOf({ name, type }: Global, material: T.Material): Node {
  const read = readerFor(name), first = read(material)
  if (first === undefined) throw Error('No value for ' + name)
  if (Array.isArray(first)) return uniformArray(first as never[], /^\w+/.exec(type)![0])
  if (typeof first === 'boolean') {
    return (uniform(Number(first)) as unknown as Read).onObjectUpdate(({ material }) => Number(read(material)))
  }
  // A copy, as Three.js compares by it. Colours and vectors that are made anew each time would else be one.
  const held = typeof first === 'object' ? (first as T.Color).clone() : first
  return (uniform(held as number) as unknown as Read).onObjectUpdate(({ material }, self) => {
    const now = read(material), kept = self.value as T.Color
    if (typeof now !== 'object') return now
    kept.copy(now as T.Color)
  })
}

function pictureOf(name: string, material: T.Material): Node {
  const value = readerFor(name), read = (from: T.Material) => (value(from) ?? blank) as T.Texture
  const node = texture(read(material))
  return (node as unknown as Read).onObjectUpdate(({ material }) => read(material))
}

export function outside({ globals, pictures }: Translated, material: T.Material) {
  const inputs: Record<string, Node> = {}
  for (const one of globals) {
    if (one.type === 'sampler2D') continue
    if (one.kind === 'uniform') inputs[one.name] = uniformOf(one, material)
    if (one.kind === 'attribute') inputs[one.name] = attribute(one.name, one.type)
  }
  return { inputs, pictures: Object.fromEntries(pictures.map(name => [name, pictureOf(name, material)])) }
}
