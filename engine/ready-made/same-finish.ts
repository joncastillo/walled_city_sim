import * as T from 'three'
import { pictureAddress } from '../view-pictures'

// One material for all that look alike. Builders make a new one for each thing they build: the street held 20,844 of
// them on High where 13,294 differ (2026-12-25). Meshes only merge when they share a material, and every mesh is a draw
// of its own. Finding out takes seconds, so it is done when the files are made and not in the game.

const notLook = new Set(['uuid', 'name', 'version', 'userData', '_listeners', 'onBeforeCompile', 'customProgramCacheKey'])
const plainCompile = T.Material.prototype.onBeforeCompile

const numbers = new WeakMap<object, number>()
let last = 0
function numberOf(thing: object) {
  let number = numbers.get(thing)
  if (!number) numbers.set(thing, number = ++last)
  return number
}

function pictureKey(map: T.Texture) {
  if (map.isRenderTargetTexture) return 'own' + numberOf(map)
  return [pictureAddress(map)?.file ?? numberOf(map.source), map.mapping, map.channel, map.wrapS, map.wrapT,
    map.magFilter, map.minFilter, map.anisotropy, map.format,
    map.type, map.colorSpace, map.flipY, map.generateMipmaps, map.premultiplyAlpha, map.rotation, map.repeat.x, map.repeat.y,
    map.offset.x, map.offset.y, map.center.x, map.center.y].join()
}

function keyOf(value: unknown): string {
  if (value === null || typeof value !== 'object') return typeof value === 'function' ? 'f' + numberOf(value) : String(value)
  if (value instanceof T.Texture) return pictureKey(value)
  if ('toArray' in value) return (value as T.Vector3).toArray().join()
  if (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype)
    return '{' + Object.entries(value).map(([name, one]) => name + ':' + keyOf(one)).join() + '}'
  return '#' + numberOf(value)
}

// The changes a material makes to its shader: the new text, and the numbers it hands over. A number that the code keeps
// for itself may change later, so it counts by itself.
function changesKey(material: T.Material) {
  if (material.onBeforeCompile === plainCompile) return ''
  const compile = () => {
    const shader = { vertexShader: base.vertexShader, fragmentShader: base.fragmentShader, uniforms: {} as Record<string, T.IUniform> }
    material.onBeforeCompile(shader as never, {} as never)
    return shader
  }
  const base = T.ShaderLib[material.type === 'MeshLambertMaterial' ? 'lambert' : material.type === 'MeshPhongMaterial' ? 'phong'
    : material.type === 'MeshBasicMaterial' ? 'basic' : 'physical']
  const once = compile(), again = compile()
  return once.vertexShader + once.fragmentShader + Object.entries(once.uniforms).map(([name, uniform]) =>
    name + '=' + (again.uniforms[name] === uniform ? 'kept' + numberOf(uniform) : keyOf(uniform.value))).join('|')
}

function wordsOf(material: T.Material, without?: string) {
  const words = [material.type]
  for (const name of Object.keys(material)) if (!notLook.has(name) && name !== without)
    words.push(name + '=' + keyOf(material[name as keyof T.Material]))
  words.push(keyOf(material.userData), changesKey(material))
  return words.join('|')
}

// Hands out one material for each look. With 'white', it is one that differs from others in colour alone: the merged
// shape then carries the colours in its corners.
export type Shared = { material: T.Material, white?: T.Material, colour?: T.Color }
export function finishSharer() {
  const known = new Map<string, T.Material>(), answers = new Map<T.Material, Shared>()
  const first = (words: string, make: () => T.Material) => {
    let found = known.get(words)
    if (!found) known.set(words, found = make())
    return found
  }
  return (material: T.Material): Shared => {
    let answer = answers.get(material)
    if (answer) return answer
    answer = { material: first(wordsOf(material), () => material) }
    const lit = material instanceof T.MeshStandardMaterial
      || material instanceof T.MeshLambertMaterial || material instanceof T.MeshPhongMaterial
    if (lit && !material.vertexColors && !material.userData.lamp && material.onBeforeCompile === plainCompile) {
      answer.colour = material.color
      answer.white = first('white|' + wordsOf(material, 'color'), () => {
        const white = material.clone()
        white.color.set(1, 1, 1)
        white.vertexColors = true
        return white
      })
    }
    answers.set(material, answer)
    return answer
  }
}

// The same in a running game, for the still things that the static batcher has merged and frozen: those that look the
// same get one material between them, so that they can be drawn in one call (engine/shared-shapes.ts).
export function shareFinishes(root: T.Object3D) {
  const share = finishSharer(), before = new Set<T.Material>(), after = new Set<T.Material>(), from = performance.now()
  root.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.matrixWorldAutoUpdate || mesh.userData.partsOwner !== mesh.uuid) return
    before.add(mesh.material)
    if (!mesh.material.userData.lamp) mesh.material = share(mesh.material).material
    after.add(mesh.material as T.Material)
  })
  return { before: before.size, after: after.size, ms: Math.round(performance.now() - from) }
}
