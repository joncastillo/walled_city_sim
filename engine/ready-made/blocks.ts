import * as T from 'three'
import { farther } from '../farther'
import type { Listed } from './index'
import type { simpleStreet } from './simple'

// Plain boxes that stand where a finished piece has not arrived yet, so that the street does not have holes that suddenly fill.
// rough.ts worked them out when the files were made. All of them are one drawing.
const most = 8000, numbers = 8
// Pieces a little farther off than those that get loaded have them too.
const beyond = 2
// A piece fades in over its boxes (engine/fade-in.ts), and then they go.
const fades = 1000
// How far back a box counts, in metres: beside its neighbours, and while its own piece fades in over it.
const beside = .02, under = .3

export function plainBlocks(file: ArrayBuffer, pieces: Listed[], simple?: Awaited<ReturnType<typeof simpleStreet>>) {
  const all = new Int16Array(file), from: number[] = [0]
  for (const { boxes = 0 } of pieces) from.push(from[from.length - 1] + boxes)
  const material = new T.MeshLambertMaterial()
  // The light that a piece has baked in.
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float glow, back; varying float boxGlow;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nboxGlow = glow;')
        .replace('#include <project_vertex>', farther('back'))
    shader.fragmentShader = 'varying float boxGlow;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight += diffuseColor.rgb * boxGlow;\n#include <opaque_fragment>')
  }
  const shape = new T.BoxGeometry(1, 1, 1), glow = new T.InstancedBufferAttribute(new Float32Array(most), 1)
  const back = new T.InstancedBufferAttribute(new Float32Array(most), 1)
  shape.setAttribute('glow', glow.setUsage(T.DynamicDrawUsage))
  shape.setAttribute('back', back.setUsage(T.DynamicDrawUsage))
  const mesh = new T.InstancedMesh(shape, material, most)
  mesh.name = 'plain-blocks'
  mesh.setColorAt(0, new T.Color())
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  mesh.frustumCulled = false
  // It changes all the time, so nothing keeps a box of it, and nobody can tap it.
  mesh.userData.live = mesh.geometry.userData.live = true
  mesh.raycast = () => {}
  const place = new T.Matrix4(), colour = new T.Color(), standing = new Map<number, number>()
  let shown = '', next = 0

  function fill(list: number[]) {
    let count = 0
    simple?.fill(list)
    for (const piece of list) if (!simple?.has(piece)) for (let i = from[piece]; i < from[piece + 1] && count < most; i++) {
      const at = i * numbers, low = (n: number) => all[at + n] / 100
      const long = (n: number) => Math.max(.01, (all[at + n + 3] - all[at + n]) / 100)
      place.makeScale(long(0), long(1), long(2)).setPosition(low(0) + long(0) / 2, low(1) + long(1) / 2, low(2) + long(2) / 2)
      mesh.setMatrixAt(count, place)
      back.setX(count, standing.has(piece) ? under : beside)
      glow.setX(count, 4 * ((all[at + 7] & 255) / 255) ** 2)
      mesh.setColorAt(count++, colour.setHex((all[at + 6] & 0xffff) << 8 | all[at + 7] >> 8 & 255))
    }
    mesh.count = count
    for (const list of [mesh.instanceMatrix, mesh.instanceColor!, glow, back]) {
      list.clearUpdateRanges()
      list.addUpdateRange(0, count * list.itemSize)
      list.needsUpdate = true
    }
  }
  return {
    mesh,
    // 'away' says how far she is from where a piece comes into view, and 'visible' whether that piece itself is drawn.
    update(time: number, away: (piece: number) => number, near: number, visible: (piece: number) => boolean) {
      if (time < next) return
      next = time + 300
      const list: { piece: number, far: number }[] = []
      for (let piece = 0; piece < pieces.length; piece++) {
        const far = away(piece)
        if (far > near + beyond) continue
        if (!visible(piece)) standing.delete(piece)
        else if (!standing.has(piece)) standing.set(piece, time)
        if (time - (standing.get(piece) ?? time) < fades) list.push({ piece, far })
      }
      const pick = list.sort((a, b) => a.far - b.far).map(one => one.piece), key = [...pick].sort((a, b) => a - b).map(piece => standing.has(piece) ? piece + '+' : piece).join()
      if (key === shown) return
      shown = key
      fill(pick)
    },
  }
}
