import * as T from 'three'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// The road face of the walled city was crowded with the boards of its unlicensed dentists and doctors (Girard's photos of
// the Tung Tau Tsuen Road front). Every name here is invented. Sheets share materials, so the detail group merges them.
const low = tier === 'low'
const FONT = '"Microsoft JhengHei", "PingFang HK", "Noto Sans CJK TC", sans-serif'
const texts = ['\u{7259}\u{79d1}\u{91ab}\u{751f}', '\u{9673}\u{6c0f}\u{7259}\u{79d1}', '\u{897f}\u{91ab}\u{8a3a}\u{6240}', '\u{9472}\u{7259}\u{812b}\u{7259}', '\u{674e}\u{6587}\u{7259}\u{91ab}', '\u{4e2d}\u{91ab}\u{8dcc}\u{6253}', '\u{7259}\u{75db}\u{5373}\u{6b62}', '\u{9ec3}\u{6c0f}\u{897f}\u{91ab}']
const colours = [['#e9e4d2', '#a5231c'], ['#e9e4d2', '#1c1c1a'], ['#e9e4d2', '#1f3f86'], ['#a5231c', '#f2e7c4'], ['#e3d9b4', '#1f4a3a']]

let flat: T.MeshLambertMaterial[] | null = null, tall: T.MeshLambertMaterial[] | null = null
function sheet(i: number, upright: boolean) {
  const text = [...texts[i % texts.length]], [paper, ink] = colours[i % colours.length], r = random(40 + i)
  const map = canvasMap(upright ? 96 : 384, upright ? 384 : 96, c => {
    const w = c.canvas.width, h = c.canvas.height
    c.fillStyle = paper; c.fillRect(0, 0, w, h)
    c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(5, 5, w - 10, h - 10)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 66px ' + FONT
    text.forEach((ch, k) => c.fillText(ch, upright ? w / 2 : w * (k + .5) / text.length, upright ? h * (k + .5) / text.length : h / 2 + 2))
    for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(55,42,28,' + (.05 + r() * .13) + ')'; c.fillRect(r() * w, r() * h * .7, 2 + r() * 4, 8 + r() * h * .4) }
  })
  // A little of its own colour stands in for the tubes that lit these boards.
  return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .09 })
}
const rim = new T.MeshLambertMaterial({ color: '#35302a' })

// One road face. at(u, out) puts a point u along the face and out from it. `from` is the lowest sign height, raised where
// shops or the owner's painted boards need the first floor.
export function signboards(into: T.Object3D, face: { at: (u: number, out: number) => [number, number], yaw: number, L: number, seed: number, from: number }) {
  flat ??= Array.from({ length: low ? 4 : 8 }, (_, i) => sheet(i, false))
  tall ??= Array.from({ length: low ? 4 : 8 }, (_, i) => sheet(i + 3, true))
  const r = random(5200 + face.seed * 7), { L, at, yaw, from } = face
  if (L < 2.5) return
  const put = (w: number, h: number, d: number, m: T.Material, u: number, y: number, out: number, turn: number, sides: boolean) => {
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
    into.add(g)
  }
  // Flat boards over three storeys, packed edge to edge with the odd gap.
  for (let row = 0; row < (low ? 2 : 3); row++) {
    for (let u = -L / 2 + .2 + r() * .6; u < L / 2 - 1;) {
      const w = Math.min(1.2 + r() * 1.4, L / 2 - u - .1)
      if (w > .8 && r() < (row ? .6 : .88)) put(w, w * .27, .06, flat[Math.floor(r() * flat.length)], u + w / 2, from + row * 1.75 + r() * .5, .2 + r() * .14, 0, false)
      u += w + .08 + r() * .35
    }
  }
  // Upright boards standing out from the wall, lettered on both sides.
  for (let u = -L / 2 + .7 + r(); u < L / 2 - .5; u += (low ? 3 : 1.4) + r() * 1.2) {
    const h = 1.7 + r() * 1.5
    put(.09, h, h * .25, tall[Math.floor(r() * tall.length)], u, from + .2 + h / 2 + r() * 2.6, .3 + h * .125, 0, true)
  }
}
