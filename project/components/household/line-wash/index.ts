import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { clothesPeg } from '../clothes-peg'
import { foldAt, panel, type Cut } from './panel'
export { towelOverLine } from './towel'

export type Line = (x: number) => number
const flat = (a: number, b: number) => () => [a, b] as [number, number]

// Pegs stay with the line; only the cloth sways.
function hang(g: T.Object3D, at: number, line: Line, z: number, pegs: number[], drop: number,
  sew: (cloth: T.Group) => void, heft = 1) {
  const cloth = new T.Group()
  sew(cloth)
  suspend(cloth, 0, drop, .05, .016, heft)
  g.add(cloth)
  for (const dx of pegs) {
    const peg = clothesPeg(at * 13 + dx * 40)
    peg.position.set(at + dx, line(at + dx) + .006, z + .006)
    peg.rotation.z = Math.sin((at + dx) * 31) * .14
    g.add(peg)
  }
}

// Seams and turned edges read as darker lines.
const sewn = (dye: T.Color, seams: (u: number, v: number) => boolean) => {
  const dark = dye.clone().multiplyScalar(.66)
  return (u: number, v: number) => u < .04 || u > .96 || seams(u, v) ? dark : dye
}

// A short-sleeved shirt pegged by its hem: collar down, sleeves dangling from the shoulders.
export function shirtOnLine(g: T.Object3D, at: number, line: Line, z: number, colour: string, seed: number) {
  const dye = new T.Color(colour), button = new T.MeshStandardMaterial({ color: '#d9d3c0', roughness: .5 })
  hang(g, at, line, z, [-.19, .185], .82, cloth => {
    panel(cloth, at, line, z, seed, {
      from: 0, to: .6, columns: 40,
      edges: v => {
        const w = .215 - .014 * Math.sin(Math.min(1, v / .75) * Math.PI)
        const shoulder = Math.max(0, v - .86) * .5
        return [-w + shoulder, w - shoulder]
      },
      colour: sewn(dye, (u, v) => v < .035 || Math.abs(u - .5) < .013 || Math.abs(u - .545) < .006 ||
        u > .6 && u < .82 && (Math.abs(v - .66) < .008 || Math.abs(v - .46) < .008)),
    })
    for (const side of [-1, 1]) panel(cloth, at, line, z, seed, {
      from: .46, to: .73, lift: -.007, columns: 8,
      edges: v => {
        const a = side * (.12 + .12 * v), b = side * (.214 + .12 * v)
        return side > 0 ? [a, b] : [b, a]
      },
      colour: sewn(dye, (_, v) => v > .9),
    })
    for (const side of [-1, 1]) panel(cloth, at, line, z, seed, {
      from: .545, to: .625, lift: -.011, columns: 6,
      edges: v => {
        const a = side * (.008 + .015 * v), b = side * (.11 - .045 * v)
        return side > 0 ? [a, b] : [b, a]
      },
      colour: () => dye.clone().multiplyScalar(.8),
    })
    for (let i = 0; i < 5; i++) {
      const stud = new T.Mesh(new T.CylinderGeometry(.006, .006, .003, 10), button)
      stud.rotation.x = Math.PI / 2
      const depth = .08 + i * .105
      stud.position.set(at + .006, line(at + .006) - depth + .004, z + .0035 + foldAt(.006, depth, seed))
      stud.userData.excludeFromBake = true
      cloth.add(stud)
    }
  })
}

// Trousers pegged by the waistband, legs hanging free.
export function trousersOnLine(g: T.Object3D, at: number, line: Line, z: number, colour: string, seed: number) {
  const dye = new T.Color(colour), pale = dye.clone().lerp(new T.Color('#b9bcb4'), .22)
  hang(g, at, line, z, [-.14, .14], .98, cloth => {
    panel(cloth, at, line, z, seed, {
      from: 0, to: .26, columns: 30,
      edges: v => { const w = .162 + .016 * Math.sin(v * Math.PI / 2); return [-w, w] },
      colour: sewn(dye, (u, v) => v > .13 && v < .17 || Math.abs(u - .5) < .012 && v > .15 ||
        Math.abs(u - .22) < .008 && v > .17 && v < .7),
    })
    for (const side of [-1, 1]) panel(cloth, at, line, z, seed, {
      from: .26, to: side < 0 ? .96 : .93, columns: 14,
      edges: v => {
        const inside = side * (.001 + .032 * Math.min(1, v * 1.4)), outside = side * (.178 - .034 * v)
        return side > 0 ? [inside, outside] : [outside, inside]
      },
      // Worn pale at the knees.
      colour: (u, v) => u < .07 || u > .93 || v > .95 || Math.abs(u - .5) < .03 ? dye.clone().multiplyScalar(.72)
        : dye.clone().lerp(pale, Math.max(0, 1 - Math.hypot((u - .5) * 2, (v - .45) * 4))),
    })
  }, 1.7)
}

// A white singlet pegged by its hem, the straps and arm holes at the foot.
export function singletOnLine(g: T.Object3D, at: number, line: Line, z: number, seed: number) {
  const dye = new T.Color('#d8d5c8')
  const ribbed = (u: number, v: number) => dye.clone().multiplyScalar(.95 + .05 * Math.sin(u * 150) - (v > .97 ? .2 : 0))
  hang(g, at, line, z, [-.14, .14], .62, cloth => {
    panel(cloth, at, line, z, seed, { from: 0, to: .4, columns: 36, edges: flat(-.165, .165),
      colour: (u, v) => v < .05 ? dye.clone().multiplyScalar(.82) : ribbed(u, v * .9) })
    for (const side of [-1, 1]) panel(cloth, at, line, z, seed, {
      from: .4, to: .6, columns: 12,
      edges: v => {
        const scoop = Math.sin(Math.min(1, v * 1.8) * Math.PI / 2)
        const a = side * (.004 + .083 * scoop), b = side * (.165 - .043 * scoop)
        return side > 0 ? [a, b] : [b, a]
      },
      colour: (u, v) => u < .12 || u > .88 ? dye.clone().multiplyScalar(.8) : ribbed(u, v),
    })
  }, .8)
}

// Two socks, each on its own peg, the heel turned to one side.
export function socksOnLine(g: T.Object3D, at: number, line: Line, z: number, colour: string, seed: number) {
  const dye = new T.Color(colour), cuff = dye.clone().multiplyScalar(.6)
  for (const [i, dx] of [-.055, .06].entries()) {
    const sock: Cut = {
      from: 0, to: .3 - i * .015, columns: 8,
      edges: v => {
        const foot = Math.max(0, v - .62) * .25, toe = Math.max(0, v - .9) * .12
        return [-.036 + foot + toe, .036 + foot - toe]
      },
      colour: (_, v) => v < .16 ? cuff : v > .9 || v > .6 && v < .7 ? dye.clone().lerp(cuff, .5) : dye,
    }
    hang(g, at + dx, line, z, [0], .3, cloth => { panel(cloth, at + dx, line, z, seed + i, sock) })
  }
}
