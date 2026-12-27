import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A hand-painted timber shop board: a plank in a moulded frame, held by two iron straps with screws.
// Characters run along the longer side. Origin at the middle of the board, facing +Z, about 4 cm deep.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'
export type TimberBoard = { text: string, width: number, height: number, ground?: string, ink?: string, frame?: string, seed?: number, lift?: number }

export function timberBoard({ text, width, height, ground = '#c3b898', ink = '#9c1a12', frame = '#5c1710', seed = 1, lift = .03 }: TimberBoard) {
  const g = new T.Group(), down = height > width, px = 900
  const map = canvasMap(Math.round(width * px), Math.round(height * px), c => {
    const w = c.canvas.width, h = c.canvas.height, r = random(seed)
    c.fillStyle = ground; c.fillRect(0, 0, w, h)
    // Wood grain showing through thin paint, running the length of the plank.
    for (let i = 0; i < 90; i++) {
      c.fillStyle = 'rgba(112,82,48,' + (.04 + r() * .1) + ')'
      if (down) c.fillRect(r() * w, r() * h, 1 + r() * 2, h * (.08 + r() * .3))
      else c.fillRect(r() * w, r() * h, w * (.08 + r() * .3), 1 + r() * 2)
    }
    const step = (down ? h : w) / text.length, size = Math.min(step * .82, (down ? w : h) * .8)
    c.font = 'bold ' + size + 'px ' + han; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = size * .015
    ;[...text].forEach((t, i) => {
      const at = step * (i + .5), x = down ? w / 2 : at, y = down ? at : h / 2
      c.fillText(t, x, y); c.strokeText(t, x, y)
    })
    // Flaked paint, rain runs and the dirt that settles at the foot.
    for (let i = 0; i < 160; i++) {
      const x = r() < .5 ? r() * w * .12 + (r() < .5 ? 0 : w * .88) : r() * w, y = r() * h, s = 1 + r() * r() * 9
      c.fillStyle = i % 4 ? '#6e543a' : '#a99a7c'
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y + s * r()); c.lineTo(x + s * r(), y + s * 2.2); c.fill()
    }
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(70,52,30,' + r() * .22 + ')'; c.fillRect(r() * w, r() * h * .7, 1 + r() * 3, h * (.04 + r() * .2)) }
    const foot = c.createLinearGradient(0, h * .72, 0, h)
    foot.addColorStop(0, 'rgba(48,34,20,0)'); foot.addColorStop(1, 'rgba(48,34,20,.45)')
    c.fillStyle = foot; c.fillRect(0, h * .72, w, h * .28)
  })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z); g.add(m)
    return m
  }
  const bar = (w: number, h: number, d: number, material: T.Material, x: number, y: number, z: number) =>
    add(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .35), material, x, y, z)
  const lacquer = new T.MeshStandardMaterial({ color: frame, roughness: .4 })
  const iron = new T.MeshStandardMaterial({ color: '#4d3326', roughness: .65, metalness: .45 })
  bar(width, height, .022, lacquer, 0, 0, 0)
  // A little of its own light keeps the paint readable in the shade of the lane.
  add(new T.PlaneGeometry(width - .02, height - .02),
    new T.MeshStandardMaterial({ map, roughness: .6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift }), 0, 0, .0125)
  const rim = .014
  for (const s of [-1, 1]) {
    bar(rim, height, .016, lacquer, s * (width - rim) / 2, 0, .016)
    bar(width, rim, .016, lacquer, 0, s * (height - rim) / 2, .016)
  }
  const head = new T.SphereGeometry(.0055, 10, 8)
  for (const s of [-1, 1]) {
    const at = s * ((down ? height : width) / 2 + .016)
    bar(down ? .032 : .06, down ? .06 : .032, .006, iron, down ? 0 : at - s * .008, down ? at - s * .008 : 0, -.008)
    add(head, iron, down ? 0 : at + s * .004, down ? at + s * .004 : 0, -.004)
  }
  return g
}
