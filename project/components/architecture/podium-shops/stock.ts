import * as T from 'three'
import type { Room } from './trades'

// Keep print off the lids, flaps and sides. Sample plain paper above the label instead.
function carton(w: number, h: number, d: number) {
  const box = new T.BoxGeometry(w, h, d)
  const { normal, uv } = box.attributes
  for (let i = 0; i < uv.count; i++) {
    if (normal.getZ(i) < .5) uv.setY(i, .89 + .09 * uv.getY(i))
  }
  return box
}

// A continuous rolled edge at each end. The label seam faces the wall.
function tin(radius: number, h: number, low: boolean) {
  const body = radius - .003
  const profile = low
    ? [[0, 0], [body, 0], [body, h], [0, h]]
    : [[0, 0], [radius, 0], [radius, .005], [body, .008],
       [body, h - .008], [radius, h - .005], [radius, h], [0, h]]
  const g = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), low ? 8 : 12)
  const { position, uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / h)
  return g.rotateY(Math.PI)
}

export function row(room: Room, x0: number, x1: number, y: number, z: number, kinds: number[], size = 1, clearance = .36) {
  const { p, m, r, low } = room
  for (let x = x0; x < x1 - .08;) {
    const w = (.09 + r() * .14) * size
    const h = Math.min((.12 + r() * .18) * size, clearance - .012)
    const cell = kinds[Math.floor(r() * kinds.length)]
    const round = r() < .4, d = w * (.7 + r() * .3), angle = (r() - .5) * (round ? 1.8 : .24)
    const span = round ? w : w * Math.cos(angle) + d * Math.abs(Math.sin(angle))
    if (x + span > x1) break
    const cx = x + span / 2, cz = z + (r() - .5) * .024
    const pack = round ? tin(w / 2, h, low) : carton(w, h, d).translate(0, h / 2, 0)
    p.add(m.goods, p.packed(pack, cell).rotateY(angle).translate(cx, y + .001, cz))
    if (!round && h * 1.6 + .012 < clearance && r() < .25 && !low) {
      const top = carton(w * .86, h * .6, d * .9)
      p.add(m.goods, p.packed(top, cell).rotateY(angle).translate(cx, y + h * 1.3 + .002, cz))
    }
    x += span + .012
  }
}

export function shelves(room: Room, x0: number, x1: number, levels: number[], kinds: number[], size = 1) {
  const { p, m, back } = room
  const posts = [x0, (x0 + x1) / 2, x1]
  for (const x of posts) {
    p.box(m.wood, x - .025, x + .025, .026, levels[levels.length - 1] + .36, back + .02, back + .36)
  }
  for (let j = 1; j < posts.length; j++) {
    const left = posts[j - 1] + .026, right = posts[j] - .026
    levels.forEach((y, i) => {
      const clearance = i + 1 < levels.length ? levels[i + 1] - .03 - y : .36
      p.box(m.wood, left, right, y - .03, y, back + .02, back + .38)
      row(room, left + .01, right - .01, y, back + .2, kinds, size, clearance)
    })
  }
}
