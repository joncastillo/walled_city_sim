import { Node, type NodeBuilder } from 'three/webgpu'
import type { Texture } from 'three'
import type { Finish } from './source.ts'
import type { Translated } from './translate.ts'

// Puts translated GLSL (translate.ts) into a shader that Three.js builds, and calls its parts there.
export type Inputs = Record<string, Node>
// 'holder' only stands for the text, which goes into a shader once.
type Text = { parts: Translated, pictures: Inputs, crossing: Crossing[], holder: Node }
// What Three.js offers here and its type list leaves out.
type Name = { needsInterpolation: boolean }
type Builder = Omit<NodeBuilder, 'getCodeFromNode'> & {
  getVaryingFromNode(node: Node, name: string, type: string): Name
  getPropertyName(one: Name): string
  getCodeFromNode(node: Node, type: string): { code: string }
  addLineFlowCode(code: string, node: Node): void
  isUnfilterable(picture: Texture): boolean
}
// A value that the vertex shader hands to the fragment shader.
export type Crossing = { name: string, type: string, mark: Node }

export const crossings = ({ vertex, fragment }: Finish, given: string[]): Crossing[] => fragment.globals
  .filter(one => one.kind === 'varying' && !given.includes(one.name) && vertex.globals.some(({ name }) => name === one.name))
  .map(({ name, type }) => ({ name, type, mark: new Node(type) }))

function crossed({ name, type, mark }: Crossing, builder: Builder) {
  const one = builder.getVaryingFromNode(mark, 'w_' + name, type)
  one.needsInterpolation = true
  return builder.getPropertyName(one)
}

// A picture that shows its points as squares gets no reader from Three.js on WebGPU, so its nearest point is looked up.
function sharp(code: string, name: string) {
  const nearest = `fn nearest_${name}(at: vec2<f32>) -> vec4<f32> { let size = vec2<f32>(textureDimensions($${name}$));
  return textureLoad($${name}$, vec2<i32>(fract(at) * size), 0); }`
  return code.replaceAll(`textureSample($${name}$, $${name}$_sampler, `, `nearest_${name}(`) + '\n' + nearest
}

export class PartCall extends Node {
  text: Text
  part: number
  inputs: Node[]
  names: string[]
  pictures: Node[]
  // 'inputs' are set before the call. Those the text never reads are left out.
  constructor(text: Text, part: number, inputs: Inputs) {
    super('void')
    this.text = text
    this.part = part
    this.names = Object.keys(inputs).filter(name => text.parts.globals.some(one => one.name === name))
    this.inputs = this.names.map(name => inputs[name])
    this.pictures = Object.values(text.pictures)
  }

  override generate(plain: NodeBuilder) {
    const builder = plain as unknown as Builder
    const { parts, pictures, crossing } = this.text, types = new Map(parts.globals.map(({ name, type }) => [name, type]))
    const code = builder.getCodeFromNode(this.text.holder, 'void')
    if (!code.code) {
      const called = new Map(parts.pictures.map(name => [name, String(pictures[name].build(plain, 'property'))]))
      let own = parts.code
      for (const name of parts.pictures) {
        const { value } = pictures[name] as unknown as { value: Texture }
        if (builder.isUnfilterable(value)) own = sharp(own, name)
      }
      code.code = own.replace(/\$(\w+)\$/g, (_, name: string) => called.get(name)!)
    }
    const line = (text: string) => builder.addLineFlowCode(text, this)
    this.names.forEach((name, i) => {
      const type = types.get(name)!, list = type.includes('[')
      if (type === 'bool') line(`g_${name} = ${this.inputs[i].build(plain, 'float')} > 0.5`)
      else if (list) {
        // The card keeps every entry of a list at the size of four numbers.
        const [, one, count] = /^(\w+)\[(\d+)\]$/.exec(type)!, part = { float: '.x', vec2: '.xy', vec3: '.xyz' }[one] ?? ''
        line(`for (var i: i32 = 0; i < ${count}; i = i + 1) { g_${name}[i] = ${this.inputs[i].build(plain)}[i]${part}; };`)
      } else line(`g_${name} = ${this.inputs[i].build(plain, type)}`)
    })
    if (builder.shaderStage === 'fragment' && !this.part) for (const one of crossing) line(`g_${one.name} = ${crossed(one, builder)}`)
    if (parts.code.includes(`fn part_${this.part}(`)) line(`part_${this.part}()`)
    if (builder.shaderStage === 'vertex' && this.part) for (const one of crossing) line(`${crossed(one, builder)} = g_${one.name}`)
    return ''
  }
}
