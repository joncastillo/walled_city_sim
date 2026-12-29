import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { paintedMember, type Opening } from './finish'

export const uprightCount = 16

/** Compact frontage in metres, looking into the opening from +z. The tile face is at -.02. */
export function compactWindow(o: T.Object3D, opening: Opening, seed: number, iron: T.Material, film: T.Texture) {
  const { left, right, low, high } = opening
  const w = right - left, h = high - low, x = (left + right) / 2, y = (low + high) / 2
  const r = random(seed)
  const timber = (cx: number, cy: number, z: number, width: number, height: number, depth: number, color: string, key: number) => {
    const piece = paintedMember(width, height, depth, color, seed + key, height > width)
    piece.position.set(cx, cy, z)
    o.add(piece)
  }

  // The sill projects past the jambs. Its narrower throat leaves a drip edge over the paper.
  timber(x, low - .019, .0255, w + .068, .037, .089, '#aea48c', 54)
  timber(x, low - .0455, .014, w + .058, .015, .066, '#78694f', 59)
  timber(x, high + .022, .017, w + .064, .043, .072, '#b0a690', 55)
  for (const [i, at] of [left - .015, right + .015].entries()) {
    timber(at, y, .019, .03, h, .076, '#8f806a', 50 + i)
  }

  // Sliding lights on separate tracks. The stiles overlap in front view only.
  const glass = new T.MeshStandardMaterial({ map: film, transparent: true, depthWrite: false, roughness: .22 })
  const sash = (start: number, end: number, z: number, key: number) => {
    const mid = (start + end) / 2, span = end - start
    for (const [i, at] of [low + .014, high - .014].entries()) {
      timber(mid, at, z, span, .026, .012, '#4a3a28', key + i)
    }
    for (const [i, at] of [start + .011, end - .011].entries()) {
      timber(at, y, z, .022, h - .055, .012, '#51402d', key + 2 + i)
    }
    const pane = new T.Mesh(new T.PlaneGeometry(span - .045, h - .055), glass)
    pane.position.set(mid, y, z - .003)
    o.add(pane)
  }
  sash(left + .001, left + w * .41, -.012, 70)
  sash(left + w * .36, right - .001, .003, 74)

  // The flats cap the uprights. Turn each bar's coat around its axis to vary the worn patches.
  for (const at of [low + .011, high - .011]) {
    const flat = new T.Mesh(new T.BoxGeometry(w - .001, .02, .021), iron)
    flat.position.set(x, at, .025)
    o.add(flat)
  }
  const railY = y + .006, fall = .011
  rod(o, [left + .001, railY + fall / 2, .047], [right - .001, railY - fall / 2, .047], .011, iron, 12)
  const bead = new T.SphereGeometry(1, 10, 6)
  for (let i = 0; i < uprightCount; i++) {
    const u = (i + .5) / uprightCount, at = left + u * w, lean = (r() - .5) * .006
    const bar = rod(o, [at, low + .0215, .025], [at + lean, high - .0215, .025], .0075, iron, 12)
    const uv = bar.geometry.attributes.uv
    const turn = r()
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) + turn)
    // The weld occupies the narrow gap between the round sections.
    const weld = new T.Mesh(bead, iron)
    weld.scale.set(.006 + r() * .002, .005 + r() * .002, .0017)
    weld.position.set(at + lean * .51, railY + fall * (.5 - u), .03425)
    o.add(weld)
  }
}
