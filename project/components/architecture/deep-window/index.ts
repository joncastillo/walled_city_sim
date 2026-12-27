import * as T from 'three'
import { box, rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A tall barred alley window seen into a deep dark recess. The wall needs an opening of
// width x height centred on the origin; everything here sits behind the wall face (z = 0).
export function deepWindow(o: T.Object3D, { width = .72, height = 1.45, depth = .26, seed = 5 } = {}) {
  const r = random(seed), flat = (color: string, roughness = .95, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const reveal = flat('#4a4032'), dark = flat('#060505'), wood = flat('#3a2a1c'), iron = flat('#4c3624', .7, .35)
  const paper = new T.MeshStandardMaterial({ roughness: .85, side: T.DoubleSide, map: canvasMap(64, 256, c => {
    c.fillStyle = '#9c9786'; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 3 ? 'rgba(40,32,20,.45)' : 'rgba(220,216,200,.4)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 9, 1 + r() * 5) }
  }) })
  const w = width / 2, h = height / 2
  for (const side of [-1, 1]) box(o, [side * (w + .02), 0, -depth / 2], [.04, height + .08, depth], reveal)
  box(o, [0, h + .02, -depth / 2], [width, .04, depth], reveal)
  box(o, [0, -h - .02, -depth / 2], [width, .04, depth], reveal)
  box(o, [0, 0, -depth - .01], [width, height, .02], dark)
  // Broken render along the sill and jambs, so the edge is not a ruled line.
  for (let i = 0; i < 46; i++) {
    const low = i < 30, x = low ? -w + r() * width : (i % 2 ? w : -w), y = low ? -h + r() * .02 : -h + r() * height * .45
    const chip = new T.Mesh(new T.IcosahedronGeometry(.01 + r() * r() * .03, 0), dark); chip.position.set(x, y, -.004); chip.scale.set(1, .7 + r() * .9, .2); o.add(chip)
  }
  // Inner timber frame, set back from the bars.
  for (const x of [-w + .02, .06, w - .02]) box(o, [x, 0, -depth + .05], [.035, height, .03], wood)
  for (const y of [-h + .02, h * .34, h - .02]) box(o, [0, y, -depth + .05], [width, .035, .03], wood)
  // Iron bars, uneven and a little bowed.
  for (let i = 0; i < 5; i++) {
    const x = -w * .3 + width * (i + .4) / 7.8, bow = (r() - .5) * .025
    rod(o, [x, -h, -.05], [x + bow, 0, -.045], .008, iron, 6)
    rod(o, [x + bow, 0, -.045], [x + (r() - .5) * .02, h, -.05], .008, iron, 6)
  }
  for (const y of [-h * .72, h * .02, h * .74]) rod(o, [-w * .35, y + (r() - .5) * .03, -.038], [w, y + (r() - .5) * .03, -.038], .009, iron, 6)
  // Painted timber uprights that catch the light low down, and a pale tag near the head.
  const lit = flat('#a89468', .8); lit.emissive.set('#2a2110')
  paper.emissive.set('#34312a')
  rod(o, [w * .38, -h * .97, -.09], [w * .33, h * .12, -.09], .018, lit, 6)
  rod(o, [w * .78, -h * .9, -.07], [w * .74, -h * .05, -.07], .012, lit, 6)
  const tag = new T.Mesh(new T.CircleGeometry(.05, 9), paper); tag.position.set(.13, h * .56, -.02); tag.scale.y = 1.35; o.add(tag)
  // Diagonal stays and wires crossing the upper corner.
  for (let i = 0; i < 6; i++) rod(o, [-w * .2 + r() * w, h * (1.04 - r() * .2), .02], [w * (.8 + r() * .5), h * (.55 - r() * .5), .03], .005 + r() * .007, i % 3 ? dark : iron, 5)
  // Torn pale strips caught behind the bars, slanting down to one side.
  const strip = (pts: [number, number][], wide: number) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay)
      const m = new T.Mesh(new T.PlaneGeometry(wide * (.6 + r() * .7), len * 1.05), paper)
      m.position.set((ax + bx) / 2, (ay + by) / 2, -.1 - r() * .02); m.rotation.set(0, (r() - .5) * .7, Math.atan2(ax - bx, by - ay)); o.add(m)
    }
  }
  strip([[-.06, h * .84], [.02, h * .66], [.06, h * .5]], .07)
  strip([[.1, h * .48], [.19, h * .26], [.25, h * .02], [.27, -h * .06]], .1)
  strip([[w * .55, -h * .12], [w * .6, -h * .5], [w * .57, -h * .78]], .025)
  // Slack cables across the head.
  for (const [a, b] of [[h * 1.02, h * .62], [h * .9, h * .5]]) {
    const curve = new T.CatmullRomCurve3([new T.Vector3(-w - .1, a, .02), new T.Vector3(.05, (a + b) / 2 - .09, .045), new T.Vector3(w + .12, b, .02)])
    o.add(new T.Mesh(new T.TubeGeometry(curve, 24, .007, 6), dark))
  }
}
