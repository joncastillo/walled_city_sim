import * as T from 'three'
import { box, glow, random, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// What households hang off a passage window: a concrete hood, then by turns a barred cage with plants,
// washing on a pole, or a lifted tin awning. Built in a frame where the wall is at z = 0, +z faces the
// passage and the window is centred on the origin. All invented.
const iron = new T.MeshStandardMaterial({ color: '#7a5a44', roughness: .55, metalness: .45 })
const concrete = new T.MeshStandardMaterial({ color: '#a8a08c', roughness: .9 })
const tin = new T.MeshStandardMaterial({ color: '#93a09c', roughness: .42, metalness: .55 })
const cloths = ['#cfc8b4', '#6f89a6', '#a85a48', '#c9a24e', '#5f7a62'].map(color =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .06, roughness: .95, side: T.DoubleSide }))

export function windowFittings(parent: T.Object3D, width: number, height: number, seed: number) {
  const g = new T.Group(), r = random(seed * 193 + 71), w = width / 2, h = height / 2
  box(g, [0, h + .085, .085], [width + .2, .065, .19], concrete)
  box(g, [0, h + .05, .17], [width + .2, .02, .018], concrete)
  const kind = r()
  if (kind < .34) {
    const deep = .2 + r() * .1
    for (const y of [-h - .02, -h * .1, h * .8]) {
      box(g, [0, y, deep], [width + .06, .022, .014], iron)
      for (const s of [-1, 1]) box(g, [s * (w + .02), y, deep / 2], [.014, .022, deep], iron)
    }
    for (let i = 0; i <= 8; i++) rod(g, [-w - .02 + i * (width + .04) / 8, -h - .02, deep], [-w - .02 + i * (width + .04) / 8, h * .8, deep], .0085, iron, 4)
    for (let i = 1; i < 4; i++) box(g, [0, -h - .02, deep * i / 4], [width + .04, .01, .02], iron)
    for (let i = 0; i < 2 + r() * 2; i++) {
      const x = -w + .15 + r() * (width - .3)
      box(g, [x, -h + .07, deep * .6], [.16, .13, .13], '#9a5a3c')
      for (let k = 0; k < 6; k++) box(g, [x + (r() - .5) * .16, -h + .17 + r() * .12, deep * .6 + (r() - .5) * .1], [.07, .012, .045], k % 2 ? '#52703c' : '#6d8a48').rotation.set(r() - .5, r() * 3, r() - .5)
    }
  } else if (kind < .64) {
    // Two brackets carry a pole clear of the wall and the washing falls from it.
    const out = .34 + r() * .2, y = -h - .06
    for (const s of [-1, 1]) {
      rod(g, [s * w, y, 0], [s * w, y, out], .012, iron, 4)
      rod(g, [s * w, y - .22, 0], [s * w, y, out * .8], .009, iron, 4)
    }
    rod(g, [-w - .14, y + .014, out], [w + .14, y + .014, out], .014, '#b49a62', 6)
    for (let x = -w + .04; x < w - .2;) {
      const wide = .17 + r() * .2, long = .28 + r() * .42
      const cloth = new T.PlaneGeometry(wide, long, 6, 4), p = cloth.attributes.position
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / wide * 9 + x * 7) * .022 * (1 - (p.getY(i) / long + .5)))
      cloth.computeVertexNormals()
      const m = new T.Mesh(cloth, cloths[Math.floor(r() * cloths.length)])
      m.position.set(x + wide / 2, y - long / 2, out)
      g.add(m)
      x += wide + .03 + r() * .06
    }
  } else if (kind < .82) {
    const sheet = new T.Group()
    sheet.position.set(0, h + .03, .1)
    sheet.rotation.x = .42
    box(sheet, [0, 0, .2], [width + .24, .008, .44], tin)
    for (let x = -w - .1; x <= w + .1; x += .09) rod(sheet, [x, .008, -.02], [x, .008, .42], .014, tin, 5)
    g.add(sheet)
    for (const s of [-1, 1]) rod(g, [s * (w + .06), h - .28, .01], [s * (w + .06), h - .1, .4], .008, iron, 4)
  }
  parent.add(g)
  return g
}

let halo: T.Material | undefined
// A wired-glass bulkhead lamp on a passage wall, with the patch of light it throws on the render.
export function passageLamp(parent: T.Object3D) {
  const g = new T.Group()
  halo ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 128, c => {
    const f = c.createRadialGradient(64, 56, 3, 64, 64, 62)
    f.addColorStop(0, 'rgba(170,122,60,.9)'); f.addColorStop(.3, 'rgba(110,76,36,.45)'); f.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = f; c.fillRect(0, 0, 128, 128)
  }) })
  const spill = new T.Mesh(new T.PlaneGeometry(1.5, 1.7), halo)
  spill.position.set(0, -.4, .02)
  g.add(spill)
  box(g, [0, 0, .02], [.15, .23, .04], iron)
  const bulb = new T.Mesh(new T.SphereGeometry(.052, 12, 8), glow('#ffd595', 1.5))
  bulb.scale.set(1, 1.35, .8)
  bulb.position.set(0, -.01, .065)
  g.add(bulb)
  for (const y of [-.075, -.01, .055]) box(g, [0, y, .112], [.13, .008, .008], iron)
  for (const x of [-.062, 0, .062]) rod(g, [x, -.09, .11], [x, .07, .11], .005, iron, 4)
  box(g, [0, .095, .07], [.17, .025, .12], iron)
  rod(g, [0, .1, .02], [0, .24, .02], .011, iron, 6)
  parent.add(g)
  return g
}
