import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'
import { badge } from '../crt/case'
import { cloth, dial, grille, metal } from './face'
import { aerial, handle, keys, knob, strap } from './fittings'

export type RadioStyle = 'portable' | 'cassette' | 'valve'
// Width, height and depth of each case.
export const radioSizes = { portable: [.26, .16, .075], cassette: [.4, .21, .1], valve: [.36, .23, .17] } as const
// How far above its top a stowed set carries whatever is stood on it: the flat strap, the folded handle.
export const radioRest = { portable: .012, cassette: .015, valve: 0 } as const
const silver = '#b4b2a6', dark = '#1b1a17'

// Base at the origin, front faces +Z. Safe to batch.
// stowed is a set put away on a shelf or under another: aerial pushed home in its clip along the back,
// handle folded back and strap lying flat, so nothing stands above the case but radioRest.
export function radio(style: RadioStyle = 'portable', color = '#2f2f2c', stowed = false) {
  const g = new T.Group(), [w, h, d] = radioSizes[style], front = d / 2
  const mast = (x: number, z: number, lean: number, length: number) =>
    stowed ? aerial(g, x, h - .03, -d / 2 - .0045, -Math.PI / 2, length * .42) : aerial(g, x, h - .004, z, lean, length)
  const chrome = metal(), body = shopFinish('mouldplastic', .35, 0, color, .2)
  const valve = style === 'valve'
  const shell = new T.Mesh(new RoundedBoxGeometry(w, h - .006, d, 3, valve ? .028 : .014), body)
  shell.position.y = h / 2 + .003
  g.add(shell)
  // Four rubber feet lift the case off its shelf.
  for (const x of [-1, 1]) for (const z of [-1, 1]) rod(g, [x * (w / 2 - .03), 0, z * (d / 2 - .018)], [x * (w / 2 - .03), .007, z * (d / 2 - .018)], .008, dark, 8)
  // A bright bead frames the face.
  const bead = (x: number, y: number, wide: number, tall: number) => {
    for (const s of [-1, 1]) {
      box(g, [x, y + s * tall / 2, front + .0012], [wide + .004, .004, .0035], chrome)
      box(g, [x + s * wide / 2, y, front + .0012], [.004, tall, .0035], chrome)
    }
  }
  function plate(x: number, y: number, wide: number, tall: number, finish: T.Material, z = front + .001) {
    const face = new T.Mesh(new T.PlaneGeometry(wide, tall), finish)
    face.position.set(x, y, z)
    g.add(face)
  }
  function round(x: number, y: number, radius: number) {
    rod(g, [x, y, front - .002], [x, y, front + .002], radius, dark, 28)
    const face = new T.Mesh(new T.CircleGeometry(radius * .9, 28), grille())
    face.position.set(x, y, front + .0026)
    g.add(face)
    const rim = new T.Mesh(new T.TorusGeometry(radius * .94, .0032, 6, 32), chrome)
    rim.position.set(x, y, front + .0028)
    g.add(rim)
    rod(g, [x, y, front + .002], [x, y, front + .0045], radius * .2, chrome, 16)
  }
  function scale(x: number, y: number, wide: number, tall: number, at: number) {
    box(g, [x, y, front + .001], [wide + .008, tall + .008, .002], dark)
    plate(x, y, wide, tall, dial(), front + .0024)
    box(g, [x + wide * at, y, front + .0034], [.0018, tall * .9, .0008], '#b3271e')
    bead(x, y, wide + .008, tall + .008)
  }

  if (style === 'cassette') {
    // Silver face, two speakers, the tape door between them and a long scale under the keys.
    box(g, [0, h * .46, front], [w * .95, h * .82, .0018], metal(silver, .45))
    bead(0, h * .46, w * .95, h * .82)
    for (const s of [-1, 1]) round(s * w * .325, h * .36, .056)
    box(g, [0, h * .33, front + .002], [.104, .078, .004], dark)
    box(g, [0, h * .36, front + .0046], [.074, .034, .001], '#3d4a48')
    for (const s of [-1, 1]) {
      rod(g, [s * .022, h * .36, front + .004], [s * .022, h * .36, front + .0058], .011, '#e2ddcc', 14)
      rod(g, [s * .022, h * .36, front + .005], [s * .022, h * .36, front + .0064], .0036, dark, 6)
    }
    box(g, [0, h * .2, front + .0046], [.05, .008, .001], '#c9b98c')
    scale(0, h * .7, w * .42, h * .13, .1)
    for (const s of [-1, 1]) knob(g, s * w * .36, h * .73, front, .013, s * .9)
    keys(g, -.06, h - .002, 0, 6)
    badge(g, 'GOLDEN SONIC', [0, h * .09, front + .0025], .1)
    handle(g, w * .76, h, .05, silver, stowed)
    mast(w * .44, -d * .32, -.5, .27)
  } else if (valve) {
    // Wooden mantel set: cloth behind brass bars, a wide scale and two big knobs.
    const brass = shopFinish('wornbrass', .35, .75)
    box(g, [0, h * .63, front], [w * .88, h * .54, .0015], dark)
    plate(0, h * .63, w * .85, h * .5, cloth(), front + .0016)
    for (let i = -3; i <= 3; i++) box(g, [i * w * .11, h * .63, front + .0045], [.0045, h * .52, .004], brass)
    bead(0, h * .63, w * .88, h * .54)
    scale(0, h * .22, w * .46, h * .2, -.18)
    for (const s of [-1, 1]) knob(g, s * w * .36, h * .21, front, .022, s * 1.2, '#e8d9b0')
    badge(g, 'PEARL RIVER', [0, h * .93, front + .0015], .09)
    box(g, [0, .014, 0], [w + .008, .016, d + .006], dark)
  } else {
    // Pocket portable: punched plate on the left, scale and two thumb knobs on the right.
    box(g, [-w * .215, h * .47, front], [w * .47, h * .72, .0015], dark)
    plate(-w * .215, h * .47, w * .45, h * .69, grille(), front + .0017)
    bead(-w * .215, h * .47, w * .47, h * .72)
    scale(w * .235, h * .68, w * .39, h * .23, -.12)
    for (let i = 0; i < 2; i++) knob(g, w * (.15 + i * .18), h * .27, front, .013, i * 2 - .7)
    badge(g, 'NEW STAR', [w * .235, h * .47, front + .0015], .075)
    strap(g, w * .7, h, stowed)
    mast(w * .42, -d * .28, -.28, .25)
    // Earphone socket and the battery door screw on the end.
    rod(g, [w / 2 - .002, h * .6, 0], [w / 2 + .002, h * .6, 0], .0055, chrome, 10)
    wire(g, [[w / 2 + .0015, h * .2, -.02], [w / 2 + .0015, h * .2, .02]], .001, dark)
  }
  return g
}
