import * as T from 'three'
import { random, type Cell, type Finish, type Parts, type V3 } from './lot-3-kit'
import { cloth, iron, plastic, wood } from './lot-3-finishes'
import { dim } from './lot-3-fittings'

// Household goods of a 1980s Hong Kong hardware shop, each built standing at the origin and placed by the caller.
// Shapes are from memory of such shops, not from a photograph of this one.
// Round goods take a count of sides: many where a walker can put a face to them (the pavement, the hooks over it),
// few deep in the shop and up on the verandahs, where the outline is never seen close.
export const NEAR = 22, FAR = 8

// A stack of plastic buckets, the top one with its wire handle down.
export function buckets(p: Parts, at: V3, tint: string, count = 1, size = 1, sides = 12) {
  p.place(at, at[0] * 5, () => {
    // Only the top bucket shows its inside; the others show the band under their rim.
    for (let i = 0; i < count; i++) {
      const y = i * .075, top = i === count - 1, low = i === 0
      const profile: [number, number][] = top ? [[.105, y], [.112, y + .005], [.142, y + .27], [.152, y + .272], [.152, y + .285], [.136, y + .285], [.1, y + .012], [0, y + .012]]
        : [[low ? .105 : .132, low ? y : y + .18], [.142, y + .27], [.152, y + .272], [.152, y + .285], [.136, y + .285]]
      p.turned(plastic(), profile, [0, 0, 0], { tint: [dim(tint, low || top ? .75 : .9), tint], sides })
    }
    const top = (count - 1) * .075 + .26
    p.tube(iron(), [[-.15, top, 0], [-.14, top - .08, .09], [0, top - .13, .15], [.14, top - .08, .09], [.15, top, 0]], .004, { tint: '#8c8a84', sides: sides > FAR ? 4 : 3, steps: sides > FAR ? 16 : 6 })
  }, size)
}
// A stack of shallow basins.
export function basins(p: Parts, at: V3, tints: string[], count = 3, size = 1, sides = 13) {
  p.place(at, 0, () => {
    for (let i = 0; i < count; i++) {
      const y = i * .035, tint = tints[i % tints.length]
      const top = i === count - 1
      p.turned(plastic(), top ? [[.15, y], [.24, y + .1], [.262, y + .105], [.262, y + .115], [.23, y + .11], [.145, y + .012], [0, y + .012]] : [[i ? .21 : .15, i ? y + .07 : y], [.24, y + .1], [.262, y + .105], [.262, y + .115], [.23, y + .11]], [0, 0, 0], { tint: [dim(tint, .7), tint], sides })
    }
  }, size)
}
// A broom: 0 soft grass broom with a fanned head, 1 stiff yard broom, 2 a string mop. Stands head down at the origin.
export function broom(p: Parts, at: V3, turn: V3, kind: number, seed: number) {
  const r = random(seed), long = 1.15 + r() * .2
  p.place(at, turn, () => {
    p.rod(wood(), [0, .3, 0], [0, .3 + long, 0], .013, { tint: kind === 1 ? '#b08a4c' : '#c9b47a', sides: 6 })
    if (kind === 0) {
      // Grass bound into a flat fan, stitched across with coloured cord.
      // Each column of the fan is a bunch of stalks: alternate bunches darker, and the cut ends uneven.
      const head = new T.CylinderGeometry(.03, .19, .42, 16, 3, true), v = head.attributes.position as T.BufferAttribute, shade = new Float32Array(v.count * 3)
      for (let i = 0; i < v.count; i++) {
        const col = i % 17, low = v.getY(i) < -.2
        if (low) v.setY(i, v.getY(i) + (r() - .5) * .05)
        shade.fill((col % 2 ? .78 : 1) * (.9 + r() * .1), i * 3, i * 3 + 3)
      }
      head.setAttribute('color', new T.BufferAttribute(shade, 3))
      p.add(cloth(), head.scale(1, 1, .22).translate(0, .21, 0), { tint: ['#8a7440', '#c8b070'] })
      for (const y of [.3, .36]) p.add(plastic(), new T.CylinderGeometry(.075 - (y - .3) * .5, .095 - (y - .3) * .5, .012, 10).scale(1, 1, .3).translate(0, y, 0), { tint: y > .33 ? '#b8322a' : '#2f6a4a' })
    } else if (kind === 1) {
      p.box(wood(), [0, .3, 0], [.3, .04, .06], { tint: '#9a7a48' })
      p.box(cloth(), [0, .2, 0], [.29, .17, .05], { tint: ['#4a3a22', '#7a5c30'] })
    } else {
      p.add(cloth(), new T.CylinderGeometry(.03, .1, .36, 9, 3).translate(0, .16, 0), { tint: ['#9a968a', '#e0dcd0'] })
      p.add(plastic(), new T.CylinderGeometry(.03, .034, .06, 8).translate(0, .34, 0), { tint: '#3f6a9a' })
    }
  })
}
// A coil of garden hose hung flat against a wall or laid down: loops with two ties.
export function hose(p: Parts, at: V3, turn: V3, tint: string, loops = 6, radius = .2, around = 20) {
  p.place(at, turn, () => {
    for (let i = 0; i < loops; i++) {
      const g = new T.TorusGeometry(radius - (i % 3) * .012, .011, 4, around)
      p.add(plastic(), g.translate(Math.sin(i * 2.1) * .006, Math.cos(i * 1.7) * .006, (i - loops / 2) * .019), { tint: [dim(tint, .8), tint] })
    }
    for (const a of [.6, 3.6]) p.add(cloth(), new T.TorusGeometry(.03, .004, 4, 8).rotateY(Math.PI / 2).rotateZ(a).translate(Math.cos(a) * radius, Math.sin(a) * radius, 0), { tint: '#c9b890' })
  })
}
// A stack of moulded plastic stools.
export function stools(p: Parts, at: V3, tint: string, count = 4) {
  p.place(at, .3, () => {
    for (let i = 0; i < count; i++) {
      const y = i * .07
      p.add(plastic(), new T.CylinderGeometry(.15, .2, .26, 4, 1, true).rotateY(Math.PI / 4).translate(0, y + .13, 0), { tint: [dim(tint, .7), tint] })
      p.add(plastic(), new T.BoxGeometry(.225, .014, .225).translate(0, y + .262, 0), { tint })
    }
  })
}
// An aluminium kettle with a spout and a fixed arched handle.
export function kettle(p: Parts, at: V3, turn: number, size = 1, sides = 10) {
  p.place(at, turn, () => {
    // Spun aluminium is smooth and dull, so the body takes the smooth finish and not the pitted iron.
    const tint: [string, string] = ['#8e8e88', '#c6c6c0'], near = sides > 10
    p.turned(plastic(), [[0, 0], [.1, 0], [.115, .03], [.118, .07], [.11, .13], [.07, .17], [.05, .175], [.045, .19], [.012, .2], [.012, .215], [0, .22]], [0, 0, 0], { tint, sides })
    p.tube(plastic(), [[.1, .06, 0], [.16, .1, 0], [.2, .17, 0]], .014, { tint: '#aeaea8', sides: near ? 8 : 5, steps: near ? 8 : 4 })
    p.tube(iron(), [[-.07, .17, 0], [-.06, .27, 0], [0, .3, 0], [.06, .27, 0], [.07, .17, 0]], .007, { tint: '#3a3632', sides: near ? 5 : 3, steps: near ? 14 : 8 })
  }, size)
}
// A red clay charcoal stove.
export function stove(p: Parts, at: V3) {
  p.turned(cloth(), [[0, 0], [.13, 0], [.15, .2], [.17, .24], [.17, .27], [.13, .27], [.11, .12], [0, .12]], at, { tint: ['#7a4630', '#b0684a'], sides: 14 })
}
// A steel drum used as a bin for brooms and poles.
export function drum(p: Parts, at: V3, tint: string) {
  p.turned(iron(), [[0, 0], [.2, 0], [.2, .2], [.208, .21], [.2, .22], [.2, .42], [.208, .43], [.2, .44], [.2, .62], [.21, .63], [.19, .63], [.19, .02], [0, .02]], at, { tint: [dim(tint, .6), tint], sides: NEAR })
}
// A bamboo ladder leaning back against a wall from its feet at the origin.
export function ladder(p: Parts, at: V3, high: number, lean: number, turn = 0) {
  p.place(at, [lean, turn, 0], () => {
    for (const x of [-.19, .19]) p.rod(wood(), [x, 0, 0], [x * .8, high, 0], .02, { tint: '#bfa466', sides: 6 })
    for (let y = .28; y < high - .1; y += .3) p.rod(wood(), [-.19 + y / high * .038, y, 0], [.19 - y / high * .038, y, 0], .013, { tint: '#a88c54', sides: 5 })
  })
}
// A feather duster hung by its loop, feathers down.
export function duster(p: Parts, at: V3, seed: number) {
  const r = random(seed)
  p.place(at, [(r() - .5) * .2, r() * 6, (r() - .5) * .2], () => {
    p.rod(wood(), [0, 0, 0], [0, -.3, 0], .007, { tint: '#b8322a', sides: 5 })
    p.turned(cloth(), [[.01, -.28], [.06, -.36], [.075, -.5], [.05, -.62], [0, -.66]], [0, 0, 0], { tint: ['#3a2a1c', '#8a5a34'], sides: 9 })
  })
}
// A carton: a box showing a printed label cell on its front (toward -z).
export function carton(p: Parts, label: Finish, at: V3, size: V3, cell: Cell, tint = '#b89468') {
  p.box(cloth(), at, size, { tint: [dim(tint, .8), tint] })
  p.card(label, [at[0], at[1], at[2] - size[2] / 2 - .002], size[0] * .9, size[1] * .86, cell)
}
// A vacuum flask with a painted body, cup lid and handle.
export function flask(p: Parts, at: V3, tint: string) {
  p.turned(plastic(), [[0, 0], [.055, 0], [.06, .02], [.06, .26], [.045, .3]], at, { tint: [dim(tint, .8), tint], sides: 12 })
  p.turned(iron(), [[.045, .3], [.047, .36], [.03, .375], [0, .375]], at, { tint: '#d0d0ca', sides: 12 })
}
