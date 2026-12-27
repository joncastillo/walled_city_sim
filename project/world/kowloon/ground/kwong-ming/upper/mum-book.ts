// The book Mei's mother reads: two halves that close over one another, a leaf that bends as it goes over, and the
// places her hands hold it. A Chinese book set in upright columns is bound on the right, so a leaf is taken by the
// left hand and carried across to the right.
import * as T from 'three'
import { tag } from '../../../../../../engine/tag'
import { box } from '../../../../../../engine/objects'
import type { Side } from '../../../../../components/characters/people/skeleton'

const WIDTH = .142, LEAF = .134, DEPTH = .19, STRIPS = 8
// The halves lie this far open from flat, and this far apart when the book is shut.
export const OPEN = .18, SHUT = .031

function printed() {
  const canvas = document.createElement('canvas')
  canvas.width = 134 * 4
  canvas.height = 190 * 4
  const c = canvas.getContext('2d')!
  c.fillStyle = '#eee0ba'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#796752'
  // The same columns as on the pages beneath, so the leaf can take over from a page unseen.
  for (let i = 0; i < 10; i++) c.fillRect((.019 + .011 * i - .002) * 4000, (DEPTH / 2 - .074) * 4000, 16, (i === 9 ? .086 : .146) * 4000)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function mumBook() {
  const group = tag(new T.Group(), 'home-mum-book')
  const halves = {} as Record<Side, T.Group>
  for (const [side, sign] of [['L', -1], ['R', 1]] as const) {
    const half = halves[side] = new T.Group()
    group.add(half)
    // One cover a hair shallower than the other, so the two never share a face at the spine.
    box(half, [sign * WIDTH / 2, 0, 0], [WIDTH, .015, sign < 0 ? .201 : .199], '#79342d')
    box(half, [sign * WIDTH / 2, .01, 0], [.137, .008, sign < 0 ? .194 : .192], '#eee0ba')
    for (let i = 0; i < 10; i++) {
      const length = i === 9 ? .086 : .146
      box(half, [sign * (.019 + .011 * i), .0143, -.074 + length / 2], [.004, .0005, length], '#796752')
    }
  }
  const geometry = new T.PlaneGeometry(LEAF, DEPTH, STRIPS, 1).rotateX(-Math.PI / 2)
  // The leaf is bent anew while it turns, so the page has to keep its numbers.
  geometry.userData.live = true
  const leaf = new T.Mesh(geometry, new T.MeshStandardMaterial({ map: printed(), side: T.DoubleSide, roughness: .85 }))
  leaf.visible = false
  leaf.frustumCulled = false
  group.add(leaf)

  let closed = 0
  // Shut is 0 for open and 1 for closed: the right half goes over onto the left one.
  function shut(amount: number) {
    closed = amount
    halves.L.rotation.z = -OPEN
    const s = T.MathUtils.smootherstep(amount, 0, 1)
    halves.R.rotation.z = OPEN + s * (Math.PI - 2 * OPEN)
    halves.R.position.set(Math.sin(OPEN) * SHUT * s, Math.cos(OPEN) * SHUT * s, 0)
  }
  // Where a point of the leaf is, out from the spine by `along`, when it is `over` of the way across.
  function leafPoint(over: number, along: number, out: T.Vector2) {
    const from = Math.PI - OPEN, angle = from + (OPEN - from) * T.MathUtils.smootherstep(over, 0, 1)
    const lag = .75 * Math.sin(Math.PI * over), step = LEAF / STRIPS
    out.set(0, .0168)
    for (let i = 0; i < STRIPS; i++) {
      const part = Math.min(1, along / step - i)
      if (part <= 0) break
      // The free edge trails behind the part by the spine.
      const a = T.MathUtils.clamp(angle + lag * (i / STRIPS - .25), OPEN, from)
      out.x += Math.cos(a) * step * part
      out.y += Math.sin(a) * step * part
    }
    return out
  }
  const point = new T.Vector2(), position = geometry.attributes.position
  function turn(over: number | null) {
    leaf.visible = over !== null && over > 0 && over < 1
    if (!leaf.visible) return
    for (let i = 0; i <= STRIPS; i++) {
      leafPoint(over!, i / STRIPS * LEAF, point)
      for (const row of [0, 1]) {
        const v = row * (STRIPS + 1) + i
        position.setXY(v, point.x, point.y)
      }
    }
    // The printed face reads the right way on the left page before the turn.
    const uv = geometry.attributes.uv
    for (let i = 0; i <= STRIPS; i++) for (const row of [0, 1]) uv.setX(row * (STRIPS + 1) + i, over! < .5 ? 1 - i / STRIPS : i / STRIPS)
    for (let i = 0; i <= STRIPS; i++) for (const row of [0, 1]) position.setZ(row * (STRIPS + 1) + i, (row ? 1 : -1) * DEPTH / 2)
    position.needsUpdate = uv.needsUpdate = true
    geometry.computeVertexNormals()
  }
  shut(0)
  return { group, halves, leaf, shut, turn, leafPoint, get closed() { return closed } }
}
export type Book = ReturnType<typeof mumBook>
