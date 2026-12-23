import * as T from 'three'
import { box, rod, wire, random } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// A steel casement with pebbled glass: one fixed light of four panes and one leaf swung out to its left.
// The fixed light is centred on x = 0; the bottom of the frame sits on y = 0.
export function frostedCasement(o: T.Object3D, { height = 1.42, open = .62, seed = 9 } = {}) {
  const r = random(seed)
  const steel = aged('#4a5542')
  const putty = new T.MeshStandardMaterial({ color: '#8b8670', roughness: .92 })
  const brassWorn = new T.MeshStandardMaterial({ color: '#8a7442', roughness: .42, metalness: .65 })
  const glass = (tone: string, glow: string) => {
    const map = canvasMap(256, 256, c => {
      c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 5200; i++) { c.fillStyle = i % 2 ? 'rgba(235,235,228,.3)' : 'rgba(46,46,42,.3)'; c.beginPath(); c.arc(r() * 256, r() * 256, 1 + r() * 2.6, 0, 7); c.fill() }
      for (let i = 0; i < 130; i++) { c.fillStyle = 'rgba(24,20,14,.7)'; c.beginPath(); c.arc(r() * 256, r() * 256, r() * r() * 4, 0, 7); c.fill() }
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(30,28,22,.3)'); g.addColorStop(.3, 'rgba(30,28,22,0)'); g.addColorStop(1, 'rgba(60,46,24,.24)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256)
    })
    // Pebbled glass: rows of small domes pressed into one face, so each catches its own glint.
    const relief = canvasMap(256, 256, c => {
      c.fillStyle = '#404040'; c.fillRect(0, 0, 256, 256)
      for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 8) {
        const cx = x + (y % 16 ? 4 : 0) + r() * 3, cy = y + r() * 3, d = c.createRadialGradient(cx, cy, 0, cx, cy, 6)
        d.addColorStop(0, '#ffffff'); d.addColorStop(1, 'rgba(64,64,64,0)')
        c.fillStyle = d; c.fillRect(cx - 6, cy - 6, 12, 12)
      }
    })
    relief.colorSpace = T.NoColorSpace
    return new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 2.2, roughness: .2, metalness: .05,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: Number(glow) })
  }
  // A pane set in its bead of old putty.
  const pane = (p: T.Object3D, x: number, y: number, w: number, h: number, mat: T.Material) => {
    box(p, [x, y, -.01], [w, h, .008], mat)
    for (const s of [-1, 1]) {
      rod(p, [x + s * (w / 2 - .004), y - h / 2 + .004, -.004], [x + s * (w / 2 - .004), y + h / 2 - .004, -.004], .0055, putty, 6)
      rod(p, [x - w / 2 + .004, y + s * (h / 2 - .004), -.004], [x + w / 2 - .004, y + s * (h / 2 - .004), -.004], .0055, putty, 6)
    }
  }
  const light = (p: T.Object3D, left: number, w: number, rows: number[], mat: () => T.Material) => {
    for (const x of [left, left + w]) box(p, [x, height / 2, 0], [.03, height + .03, .035], steel)
    for (const y of [0, ...rows, height]) box(p, [left + w / 2, y, .004], [w, .03, .035], steel)
    let low = 0
    for (const top of [...rows, height]) { pane(p, left + w / 2, (low + top) / 2, w - .02, top - low - .02, mat()); low = top }
  }
  const upper = new T.Group(); upper.position.y = .425; o.add(upper)
  for (const x of [-.15, .15]) box(upper, [x, (height - .425) / 2, 0], [.03, height - .395, .035], steel)
  for (const y of [.275, .615, height - .425]) box(upper, [0, y, .004], [.3, .03, .035], steel)
  for (const [low, top] of [[0, .275], [.275, .615], [.615, height - .425]]) pane(upper, 0, (low + top) / 2, .27, top - low - .03, glass('#a8a69e', '.34'))
  // The lowest light is wider than the column above it.
  const foot = new T.Group(); o.add(foot)
  pane(foot, -.09, .245, .47, .35, glass('#9a988e', '.3'))
  for (const y of [.065, .425]) box(foot, [-.09, y, .006], [.5, .036, .035], steel)
  box(o, [.205, .9, -.08], [.022, .34, .01], new T.MeshBasicMaterial({ color: '#c6ccd0' }))
  box(o, [.21, .12, -.08], [.03, .16, .01], new T.MeshBasicMaterial({ color: '#8c8680' }))
  for (const x of [-.335, .155]) box(foot, [x, .22, .004], [.032, .4, .035], steel)
  box(o, [.15, .04, 0], [.03, .1, .035], steel)
  const leaf = new T.Group(); leaf.position.set(-.175, .46, .01); leaf.rotation.y = open; o.add(leaf)
  const inner = new T.Group(); inner.position.y = -.46; leaf.add(inner)
  for (const x of [-.34, 0]) box(inner, [x, (height + .46) / 2, 0], [.035, height - .46 + .04, .035], steel)
  for (const [low, top] of [[.46, .76], [.76, 1.08], [1.08, height]]) {
    box(inner, [-.17, low, .004], [.35, .032, .035], steel).rotation.z = -.16
    pane(inner, -.17, (low + top) / 2, .3, top - low - .03, glass('#706f68', '.14'))
  }
  box(inner, [-.17, height, .004], [.34, .032, .035], steel)
  box(inner, [-.012, (height + .46) / 2, .016], [.012, height - .46, .02], new T.MeshStandardMaterial({ color: '#6c6c4a', roughness: .8 }))
  // Butt hinges on the hung side, a cockspur handle and the peg stay that holds the leaf open.
  for (const y of [.58, height - .14]) {
    rod(o, [-.175, y - .045, .026], [-.175, y + .045, .026], .01, steel, 10)
    for (const e of [-.048, .048]) rod(o, [-.175, y + e - .004, .026], [-.175, y + e + .004, .026], .0125, steel, 10)
  }
  rod(inner, [-.325, .9, .01], [-.325, .9, .045], .012, brassWorn, 10)
  wire(inner, [[-.325, .9, .042], [-.322, .87, .052], [-.3, .825, .05]], .007, brassWorn)
  rod(inner, [-.29, .492, .02], [-.02, .475, .075], .005, steel, 8)
  for (const x of [-.24, -.18, -.12]) rod(inner, [x, .489 + (x + .29) * -.06, .03 + (x + .29) * .2], [x, .51 + (x + .29) * -.06, .03 + (x + .29) * .2], .0042, brassWorn, 8)
  // The dark opening behind the leaf and the stay wire across the glass.
  box(o, [-.34, height / 2 - .02, -.14], [.38, height, .02], new T.MeshStandardMaterial({ color: '#060606', roughness: 1 }))
  const tan = new T.MeshStandardMaterial({ color: '#57482c', roughness: .9 })
  rod(o, [-.145, .97, .03], [.02, .68, .06], .005, tan, 6)
  rod(o, [.02, .68, .06], [.2, .4, .04], .008, tan, 6)
  rod(o, [-.14, .78, .03], [.13, .68, .03], .004, steel, 6)
}
