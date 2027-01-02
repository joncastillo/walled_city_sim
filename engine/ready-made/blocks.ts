import * as T from 'three'
import { farther } from '../farther'
import type { Listed } from './index'
import type { simpleStreet } from './simple'
import { coarseBlocks } from './coarse-blocks'

// Plain boxes that stand where a finished piece has not arrived yet, so that the street does not have holes that suddenly fill.
// rough.ts worked them out when the files were made. All of them are one drawing.
// Floors and walls come first, as up to 23,000 boxes are wanted in the alley. Cut off in no order, she walked over a hole
// with litter on it (2026-12-26). A surface counts as large from this many square metres.
const most = 12000, numbers = 8, large = .1
// Pieces a little farther off than those that get loaded have them too.
const beyond = 2
// A piece fades in over its boxes (engine/fade-in.ts), and then they go.
const fades = 1000
// How far back a box counts, in metres: beside its neighbours, and while its own piece fades in over it.
const beside = .02, under = .3

export function plainBlocks(file: ArrayBuffer, pieces: Listed[], simple?: Awaited<ReturnType<typeof simpleStreet>>) {
  const all = new Int16Array(file), from: number[] = [0]
  for (const { boxes = 0 } of pieces) from.push(from[from.length - 1] + boxes)
  const isLarge = new Uint8Array(from[from.length - 1])
  for (let i = 0; i < isLarge.length; i++) {
    const [a, b] = [0, 1, 2].map(n => (all[i * numbers + n + 3] - all[i * numbers + n]) / 100).sort((x, y) => y - x)
    if (a * b >= large) isLarge[i] = 1
  }
  const material = new T.MeshLambertMaterial()
  // For the WebGPU renderer, which draws the same (project/apps/native-ready.ts).
  material.userData.standIn = 'boxes'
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
  const colour = new T.Color(), standing = new Map<number, number>(), places = mesh.instanceMatrix.array
  const covered = new Uint8Array(pieces.length)
  let shown = '', next = 0, count = 0

  const coarse = new Map<number, Int16Array>()
  function put(i: number, behind: number, data: Int16Array = all) {
    const at = i * numbers, to = count * 16
    for (let n = 0; n < 3; n++) {
      const long = Math.max(.01, (data[at + n + 3] - data[at + n]) / 100)
      places[to + n * 5] = long
      places[to + 12 + n] = data[at + n] / 100 + long / 2
    }
    places[to + 15] = 1
    back.setX(count, behind)
    glow.setX(count, 4 * ((data[at + 7] & 255) / 255) ** 2)
    mesh.setColorAt(count++, colour.setHex((data[at + 6] & 0xffff) << 8 | data[at + 7] >> 8 & 255))
  }
  function fill(list: number[], distant: Set<number>) {
    count = 0
    simple?.fill(list)
    const plain = list.filter(piece => !simple?.has(piece)), missing = plain.filter(piece => !standing.has(piece))
    for (const size of [1, 0]) for (const piece of missing) {
      if (distant.has(piece)) {
        if (!size) continue
        let rough = coarse.get(piece)
        if (!rough) coarse.set(piece, rough = coarseBlocks(all, from[piece], from[piece + 1]))
        for (let i = 0; i < rough.length / numbers && count < most; i++) put(i, beside, rough)
      } else for (let i = from[piece]; i < from[piece + 1] && count < most; i++) if (isLarge[i] === size) put(i, beside)
    }
    // Behind a piece that is there already and only fades in.
    for (const piece of plain) if (standing.has(piece))
      for (let i = from[piece]; i < from[piece + 1] && count < most; i++) put(i, under)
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
    update(time: number, away: (piece: number) => number, near: number, visible: (piece: number) => boolean,
      priority?: (piece: number) => number, detailWithin = Infinity) {
      if (time < next) return
      next = time + 300
      const list: { piece: number, far: number }[] = []
      const distant = new Set<number>()
      for (let piece = 0; piece < pieces.length; piece++) {
        const far = away(piece)
        // The simple street looks right from afar as well. Boxes do not.
        if (far > near + beyond && !simple?.has(piece)) {
          covered[piece] = 0
          continue
        }
        if (!visible(piece)) {
          covered[piece] = 1
          standing.delete(piece)
          if (far > detailWithin) distant.add(piece)
        } else {
          // Only fade out existing cover. A finished piece can enter range before it ever needs boxes.
          if (!covered[piece]) continue
          if (!standing.has(piece)) standing.set(piece, time)
          if (time - standing.get(piece)! >= fades) {
            covered[piece] = 0
            continue
          }
        }
        list.push({ piece, far: priority?.(piece) ?? far })
      }
      const pick = list.sort((a, b) => a.far - b.far).map(one => one.piece)
      const key = [...pick].sort((a, b) => a - b).map(piece => piece + (standing.has(piece) ? '+' : distant.has(piece) ? '-' : '')).join(',')
      if (key === shown) return
      shown = key
      fill(pick, distant)
    },
  }
}
