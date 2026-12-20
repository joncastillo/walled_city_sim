import * as T from 'three'
import { box, rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A steel casement with pebbled glass: one fixed light of four panes and one leaf swung out to its left.
// The fixed light is centred on x = 0; the bottom of the frame sits on y = 0.
export function frostedCasement(o: T.Object3D, { height = 1.42, open = .62, seed = 9 } = {}) {
  const r = random(seed)
  const steel = new T.MeshStandardMaterial({ color: '#343c30', roughness: .65, metalness: .3 })
  const glass = (tone: string, glow: string) => {
    const map = canvasMap(256, 256, c => {
      c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 5200; i++) { c.fillStyle = i % 2 ? 'rgba(235,235,228,.3)' : 'rgba(46,46,42,.3)'; c.beginPath(); c.arc(r() * 256, r() * 256, 1 + r() * 2.6, 0, 7); c.fill() }
      for (let i = 0; i < 130; i++) { c.fillStyle = 'rgba(24,20,14,.7)'; c.beginPath(); c.arc(r() * 256, r() * 256, r() * r() * 4, 0, 7); c.fill() }
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(30,28,22,.3)'); g.addColorStop(.3, 'rgba(30,28,22,0)'); g.addColorStop(1, 'rgba(60,46,24,.24)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256)
    })
    return new T.MeshStandardMaterial({ map, roughness: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: Number(glow) })
  }
  const light = (p: T.Object3D, left: number, w: number, rows: number[], mat: () => T.Material) => {
    for (const x of [left, left + w]) box(p, [x, height / 2, 0], [.03, height + .03, .035], steel)
    for (const y of [0, ...rows, height]) box(p, [left + w / 2, y, .004], [w, .03, .035], steel)
    let low = 0
    for (const top of [...rows, height]) { box(p, [left + w / 2, (low + top) / 2, -.01], [w - .02, top - low - .02, .008], mat()); low = top }
  }
  const upper = new T.Group(); upper.position.y = .425; o.add(upper)
  for (const x of [-.15, .15]) box(upper, [x, (height - .425) / 2, 0], [.03, height - .395, .035], steel)
  for (const y of [.275, .615, height - .425]) box(upper, [0, y, .004], [.3, .03, .035], steel)
  for (const [low, top] of [[0, .275], [.275, .615], [.615, height - .425]]) box(upper, [0, (low + top) / 2, -.01], [.28, top - low - .02, .008], glass('#a8a69e', '.34'))
  // The lowest light is wider than the column above it.
  const foot = new T.Group(); o.add(foot)
  box(foot, [-.09, .245, -.01], [.47, .35, .008], glass('#9a988e', '.3'))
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
    box(inner, [-.17, (low + top) / 2, -.01], [.31, top - low - .02, .008], glass('#706f68', '.14'))
  }
  box(inner, [-.17, height, .004], [.34, .032, .035], steel)
  box(inner, [-.012, (height + .46) / 2, .016], [.012, height - .46, .02], new T.MeshStandardMaterial({ color: '#6c6c4a', roughness: .8 }))
  // The dark opening behind the leaf and the stay wire across the glass.
  box(o, [-.34, height / 2 - .02, -.14], [.38, height, .02], new T.MeshStandardMaterial({ color: '#060606', roughness: 1 }))
  const tan = new T.MeshStandardMaterial({ color: '#57482c', roughness: .9 })
  rod(o, [-.145, .97, .03], [.02, .68, .06], .005, tan, 6)
  rod(o, [.02, .68, .06], [.2, .4, .04], .008, tan, 6)
  rod(o, [-.14, .78, .03], [.13, .68, .03], .004, steel, 6)
}
