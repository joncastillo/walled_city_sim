import * as T from 'three'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// The road face of the walled city was crowded with the boards of its unlicensed dentists and doctors (Girard's photos of
// the Tung Tau Tsuen Road front). Every name here is invented. Sheets share materials, so the detail group merges them.
const low = tier === 'low'
const FONT = '"Microsoft JhengHei", "PingFang HK", "Noto Sans CJK TC", sans-serif'
const texts = ['\u{7259}\u{79d1}\u{91ab}\u{751f}', '\u{9673}\u{6c0f}\u{7259}\u{79d1}', '\u{897f}\u{91ab}\u{8a3a}\u{6240}', '\u{9472}\u{7259}\u{812b}\u{7259}', '\u{674e}\u{6587}\u{7259}\u{91ab}', '\u{4e2d}\u{91ab}\u{8dcc}\u{6253}', '\u{7259}\u{75db}\u{5373}\u{6b62}', '\u{9ec3}\u{6c0f}\u{897f}\u{91ab}', '\u{5927}\u{773e}\u{8a3a}\u{6240}', '\u{5f35}\u{6a39}\u{8f1d}\u{7259}\u{79d1}', '\u{897f}\u{91ab}\u{6797}\u{5fd7}\u{826f}', '\u{5bcc}\u{58eb}\u{7259}\u{79d1}\u{6240}', '\u{65b0}\u{8208}\u{91ab}\u{52d9}\u{6240}', '\u{5149}\u{660e}\u{7259}\u{91ab}']
const colours = [['#e9e4d2', '#a5231c'], ['#e9e4d2', '#1c1c1a'], ['#e9e4d2', '#1f3f86'], ['#a5231c', '#f2e7c4'], ['#e9e4d2', '#1c1c1a'], ['#e8b423', '#1c1c1a'], ['#1b1b19', '#e8b84a'], ['#e9e4d2', '#a5231c'], ['#21498f', '#eee8d6'], ['#d9691e', '#161412'], ['#e3d9b4', '#1f4a3a']]

let flat: T.MeshLambertMaterial[] | null = null, tall: T.MeshLambertMaterial[] | null = null
function sheet(i: number, upright: boolean) {
  const text = [...texts[i % texts.length]], [paper, ink] = colours[i % colours.length], r = random(40 + i)
  const map = canvasMap(upright ? 96 : 384, upright ? 384 : 96, c => {
    const w = c.canvas.width, h = c.canvas.height
    c.fillStyle = paper; c.fillRect(0, 0, w, h)
    c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(5, 5, w - 10, h - 10)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 ' + Math.min(70, Math.floor(360 / text.length)) + 'px ' + FONT
    text.forEach((ch, k) => c.fillText(ch, upright ? w / 2 : w * (k + .5) / text.length, upright ? h * (k + .5) / text.length : h / 2 + 2))
    for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(55,42,28,' + (.05 + r() * .13) + ')'; c.fillRect(r() * w, r() * h * .7, 2 + r() * 4, 8 + r() * h * .4) }
  })
  // A little of its own colour stands in for the tubes that lit these boards.
  return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .24 })
}
const rim = new T.MeshLambertMaterial({ color: '#35302a' })

// One road face. at(u, out) puts a point u along the face and out from it. `from` is the lowest sign height, raised where
// shops or the owner's painted boards need the first floor.
// Boards are only proposed here. placeSignboards puts them up one at a time, in order, once the balcony cages are known,
// and leaves out any that would cross a board already up, its brackets, or a cage.
type Proposal = { board: T.Object3D, arms: T.Object3D[], tall: boolean }
const proposals: Proposal[] = []
export const signSolids: T.Box3[] = []
export const signBoxes: T.Box3[] = [] // where the boards ended up, for the far copies (photo-signs.ts)

export function placeSignboards(into: T.Object3D) {
  signBoxes.length = 0
  const up = signBoxes, brackets: T.Box3[] = []
  const bounds = (o: T.Object3D) => { o.updateMatrixWorld(true); return new T.Box3().setFromObject(o) }
  // Tall standing boards first: there are fewer places for them, and they carry the look of the street.
  for (const { board, arms } of [...proposals].sort((a, b) => +b.tall - +a.tall)) {
    const box = bounds(board), reach = arms.map(bounds), wide = box.clone().expandByScalar(.08)
    if (up.some(b => b.intersectsBox(wide)) || brackets.some(b => b.intersectsBox(box)) || signSolids.some(b => b.intersectsBox(box))) continue
    if (reach.some(a => up.some(b => b.intersectsBox(a)))) continue
    up.push(box)
    brackets.push(...reach)
    into.add(board, ...arms)
  }
  proposals.length = 0
  signSolids.length = 0
}

export function signboards(into: T.Object3D, face: { at: (u: number, out: number) => [number, number], yaw: number, L: number, seed: number, from: number, top: number }) {
  flat ??= Array.from({ length: low ? 6 : 14 }, (_, i) => sheet(i, false))
  tall ??= Array.from({ length: low ? 6 : 14 }, (_, i) => sheet(i + 5, true))
  const r = random(5200 + face.seed * 7), { L, at, yaw, from, top } = face
  if (L < 2.5) return
  const pick = (list: T.MeshLambertMaterial[]) => list[Math.floor(r() * list.length)]
  const put = (w: number, h: number, d: number, m: T.Material, u: number, y: number, out: number, turn: number, sides: boolean) => {
    // The stretch matched to the photograph keeps only its documented boards (photo-signs.ts).
    const [wx, wz] = at(u, out)
    if (wx > -22 && wx < 1 && wz < 2.6) return
    // One material per mesh, or the detail batch cannot merge them: a dark box with lettered planes just proud of it.
    const g = new T.Group(), [x, z] = at(u, out)
    g.position.set(x, y, z)
    g.rotation.y = yaw + turn
    g.add(new T.Mesh(new T.BoxGeometry(w, h, d), rim))
    for (const s of sides ? [-1, 1] : [1]) {
      const face = new T.Mesh(new T.PlaneGeometry(sides ? d : w, h), m)
      face.position.set(sides ? s * (w / 2 + .004) : 0, 0, sides ? 0 : d / 2 + .004)
      face.rotation.y = sides ? s * Math.PI / 2 : 0
      g.add(face)
    }
    proposals.push({ board: g, arms: [], tall: sides })
  }
  // A thin arm back to the wall, so a board standing clear of the balconies does not float.
  const arm = (u: number, y: number, out: number) => {
    const [wx, wz] = at(u, out)
    if (wx > -22 && wx < 1 && wz < 2.6) return
    const m = new T.Mesh(new T.BoxGeometry(.05, .05, out), rim), [x, z] = at(u, out / 2)
    m.position.set(x, y, z)
    m.rotation.y = yaw
    proposals[proposals.length - 1]?.arms.push(m)
    // The strut that makes it a triangle, down to the wall (U11-02, U26-03).
    const stay = new T.Mesh(new T.BoxGeometry(.035, .035, Math.hypot(out * .8, .6)), rim), [sx, sz] = at(u, out * .4)
    stay.position.set(sx, y - .3, sz)
    stay.rotation.set(-Math.atan2(.6, out * .8), yaw, 0, 'YXZ')
    proposals[proposals.length - 1]?.arms.push(stay)
  }
  // Flat boards up to about the sixth floor, packed edge to edge low down and thinning out above. The lowest row sits on
  // the wall; the rest stand out past the balconies.
  const rows = low ? 4 : 7
  for (let row = 0; row < rows; row++) {
    const y0 = from + row * 1.75
    if (y0 > top - 1.5) break
    for (let u = -L / 2 + .15 + r() * .6; u < L / 2 - 1.1;) {
      const w = Math.min(1.4 + r() * 1.9, L / 2 - u - .1), h = w * (.25 + r() * .07)
      if (w > 1 && r() < [.95, .8, .65, .55, .45, .3, .18][row]) {
        const y = y0 + r() * .7, out = row ? .72 + r() * .45 : .22 + r() * .14
        put(w, h, .08, pick(flat), u + w / 2, y, out, 0, false)
        if (row) for (const s of [-1, 1]) arm(u + w / 2 + s * w * .38, y + h * .3, out)
      }
      u += w + .05 + r() * .45
    }
  }
  // Tall boards standing out from the wall, lettered on both sides, some running up several floors.
  for (let u = -L / 2 + .6 + r(); u < L / 2 - .4; u += (low ? 2.6 : 1.35) + r() * 1.1) {
    const h = 2 + r() * r() * 4, y = Math.min(from + .2 + h / 2 + r() * 5.5, top - h / 2)
    if (y - h / 2 < from) continue
    const out = .45 + h * .13 + r() * .35
    put(.1, h, h * .25, pick(tall), u, y, out, 0, true)
    for (const s of [-1, 1]) arm(u, y + s * h * .4, out - h * .125)
  }
  // Now and then one along the roof edge.
  if (L > 5 && r() < .3) {
    const w = Math.min(L - 1, 4 + r() * 2.5)
    put(w, w * .24, .1, pick(flat), (r() - .5) * (L - w), top + w * .12 + .4, .1, 0, false)
    for (const s of [-1, 1]) { const [x, z] = at(s * w * .4, .02), post = new T.Mesh(new T.BoxGeometry(.07, .8, .07), rim); post.position.set(x, top + .2, z); into.add(post) }
  }
}
