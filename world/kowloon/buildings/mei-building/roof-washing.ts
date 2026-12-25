import * as T from 'three'
import { about } from '../../../../engine/tag'
import { rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { bambooPole } from '../../../../components/props/bamboo-pole'
import { babyCut, clothCut, cottonFace, cutCloth, denim, dots, lashing, neckband, overLine, pegs, printed, sagging, seams, sockCut, stripes,
  topCut, trousersCut, vestCut, washLine, weatheredPost, type Line, type Paint, type Point } from '../../../../components/household/rooftop-washing'
import { canvasMap } from '../../../../materials/canvas-map'
import { inner } from './plan'

// Washing day across the south end of Mei's roof, after the foreground of public/references/blue2.png: which
// pieces hang, their colours and order from west (the print's left) to east, and the lashed posts among them.
// Sizes, heights and the number of lines are inferred. Mei walks under it; only the post feet block her.

const dyed = new Map<string, T.MeshStandardMaterial>()
// A plain dyed cloth with its faded patches.
function plain(tone: string, seed: number, paint?: (c: CanvasRenderingContext2D) => void) {
  let cloth = dyed.get(tone + seed)
  if (!cloth) dyed.set(tone + seed, cloth = cottonFace(canvasMap(256, 256, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    paint?.(c)
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + seed * 31) % 256, y = (i * 61 + seed * 17) % 256
      c.fillStyle = i % 3 ? '#fff0dc0d' : '#3020180c'
      c.beginPath(); c.ellipse(x, y, 8 + i % 7 * 5, 5 + i % 5 * 4, i, 0, 7); c.fill()
    }
    for (let a = 0; a < 256; a += 3) { c.fillStyle = a % 2 ? '#00000012' : '#ffffff10'; c.fillRect(a, 0, 1, 256); c.fillRect(0, a + 1, 256, 1) }
  })))
  return cloth
}

export function roofWashing(g: T.Group, y: number) {
  // Four lines from upright to upright, the farthest highest, and a low twisted cord in front.
  const east = inner.east - .035, west = inner.west + .03
  const lines: Record<'far' | 'sheets' | 'middle' | 'near' | 'cord', [number, number, number, number, number]> = {
    // [west end, east end, z, height above the deck, sag]
    far: [-3.9, east, .98, 3.05, .07],
    sheets: [-8.05, east, 2.14, 2.96, .13],
    middle: [west, east, 2.48, 2.55, .14],
    near: [west, east, 2.72, 2.32, .12],
    cord: [-4.3, east, 2.93, 1.9, .06],
  }
  const at = Object.fromEntries(Object.entries(lines).map(([key, [a, b, z, high, sag]]) =>
    [key, { line: sagging(a, b, y + high, sag), z }])) as Record<keyof typeof lines, { line: Line, z: number }>
  const pinned: Record<keyof typeof lines, number[]> = { far: [], sheets: [], middle: [], near: [], cord: [] }

  about(g, 'home-roof-washing-line', () => {
    for (const [key, [a, b, z]] of Object.entries(lines) as [keyof typeof lines, number[]][])
      washLine(g, at[key].line, a, b, z, key === 'cord' ? '#a57c2e' : key === 'sheets' ? '#5c5a54' : '#8c846f', key === 'cord')
    // Bamboo uprights lashed inside the parapets; the sheet line's west end is made fast to an aerial pole.
    for (const [key, x, i] of [['far', -3.9, 0], ['far', east, 1], ['sheets', east, 2], ['middle', west, 3], ['middle', east, 4],
      ['near', west, 5], ['near', east, 6], ['cord', east, 7]] as const) {
      const [, , z, high] = lines[key]
      bambooPole(g, [x, y, z], [x, y + high + .11, z], .021, { seed: 40 + i })
      lashing(g, [x, y + high, z], .021)
    }
    lashing(g, [-8.05, y + 2.96, 2.12], .024)
    // The leaning pair that props the middle of the lines, lashed where they cross, and a pale pole beside them.
    weatheredPost(g, [-4.46, y, 2.99], [-4.24, y + 2.44, 2.69], .034)
    weatheredPost(g, [-4.08, y, 2.98], [-4.4, y + 2.46, 2.73], .029)
    lashing(g, [-4.3, y + 1.76, 2.77], .05, 7)
    lashing(g, [-4.3, y + 2.27, 2.715], .036, 5, '#6f6a5c')
    wire(g, [[-4.3, y + 1.74, 2.73], [-4.18, y + 1.5, 2.86], [-4.02, y + 1.56, 2.93]], .0028, '#4d4a44')
    weatheredPost(g, [-4.72, y, 2.96], [-4.56, y + 1.74, 2.9], .022, true)
    for (let i = 0; i < 6; i++) lashing(g, [-4.72 + .16 * (.3 + i * .09), y + 1.74 * (.3 + i * .09), 2.96 - .06 * (.3 + i * .09)], .022, 1, '#b4ad98')
    // Stays from the pole tops down to nails in the parapet.
    for (const [x, z, high] of [[east, .98, 3.1], [west, 2.48, 2.6]]) {
      wire(g, [[x, y + high, z], [x, y + .99, z - .5]], .0025, '#514c43')
      rod(g, [x - .012, y + .99, z - .5], [x + .012, y + .99, z - .5], .006, aged('#5d3c28'), 6)
    }
  })

  const hang = (build: () => void) => about(g, 'home-roof-laundry', build)
  // A sheet or blanket over a line, with two or three pegs.
  const sheet = (key: keyof typeof lines, x: number, wide: number, drop: number, cloth: T.Material, seed: number, fold?: number) => {
    hang(() => overLine(g, at[key], x, wide, drop, cloth, seed, { fold }))
    pinned[key].push(x - wide * .41, x + wide * .39)
    if (wide > 1) pinned[key].push(x + wide * .03)
  }
  const piece = (key: keyof typeof lines, x: number, outline: Point[], tone: string, seed: number, paint?: Paint, pins = .8) => {
    hang(() => cutCloth(g, at[key], x, outline, tone, seed, paint))
    const top = outline.filter(([, b]) => b > -.03).map(([a]) => a)
    pinned[key].push(x + Math.min(...top) * pins, x + Math.max(...top) * pins)
  }

  // The farthest line: the grey striped blanket, and a dark garment just thrown over, still bunched.
  sheet('far', -3.42, .4, .52, plain('#3b4557', 3), 71, .06)
  sheet('far', -2.38, 1.22, 1.08, printed('grey-blanket'), 72)
  // Bedding: the red blanket and the two flowered sheets.
  sheet('sheets', -4.72, 1.16, 1.22, printed('red-blanket'), 73, .042)
  sheet('sheets', -3.45, 1.18, 1.3, printed('peach-floral'), 74)
  sheet('sheets', -2.23, 1.06, 1.18, printed('pink-floral'), 75)

  // The middle line: two pairs of jeans, white cloths and the long pink one.
  piece('middle', -6.5, topCut(.36, .46), '#a89cb4', 11, neckband(.36, .46, '#8d8099'))
  piece('middle', -4.72, trousersCut(.34, .84), '#33506f', 12, denim(.34, .84))
  piece('middle', -4.24, trousersCut(.38, .9, 1.12), '#44679a', 13, denim(.38, .9))
  sheet('middle', -3.68, .52, .6, plain('#e7e3d8', 5), 76)
  sheet('middle', -3.27, .2, .5, plain('#ece9e0', 6), 77, .018)
  sheet('middle', -2.6, .98, .72, plain('#d9788a', 7, c => {
    c.fillStyle = '#f2c3c4aa'
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) c.fillRect(i * 22 + (j % 2) * 11, j * 22, 3, 3)
  }), 78)
  piece('middle', -1.93, clothCut(.3, .55), '#e9e6dc', 14)

  // The near line, small things: cloths, trousers, baby clothes and socks.
  sheet('near', -7.62, .56, .62, plain('#e4e1d9', 8), 79)
  sheet('near', -6.98, .5, .5, plain('#ebe7dc', 9), 80)
  piece('near', -6.5, trousersCut(.33, .8), '#857644', 15, c => {
    seams(.33, .8)(c)
    // The flapped thigh pocket.
    c.strokeStyle = '#00000066'; c.lineWidth = .005; c.strokeRect(.05, -.46, .09, .11)
    c.fillStyle = '#00000030'; c.fillRect(.047, -.372, .096, .028)
  })
  for (const [x, wide, long, tone] of [[-6.2, .13, .2, '#ebe8df'], [-6.04, .11, .25, '#dfdbd0']] as const)
    piece('near', x, clothCut(wide, long, .1), tone, 16 + Math.round(long * 100))
  piece('near', -5.86, vestCut(.2, .34), '#eeebe2', 17, neckband(.2, .34, '#cfc9ba'))
  for (let i = 0; i < 4; i++) piece('near', -5.68 + i * .09, sockCut(.19 + .012 * (i % 2), i % 2 ? -1 : 1), i === 2 ? '#e3dccb' : '#efede6', 20 + i,
    stripes(['#8c96a8'], .018, 0, .01), .7)
  for (let i = 0; i < 6; i++) piece('near', -5.25 + i * .098, i % 3 === 1 ? clothCut(.075, .15, .14) : sockCut(.15 + .02 * (i % 3), i % 2 ? 1 : -1),
    ['#eeece6', '#e6e2d6', '#d9dde0'][i % 3], 26 + i, undefined, .65)
  piece('near', -3.9, babyCut(.24, .34), '#efede5', 33, dots('#9bb3c4', .045, .006))
  piece('near', -3.63, trousersCut(.17, .3, 1.15), '#f1efe9', 34, seams(.17, .3, '#00000030'))
  piece('near', -3.4, babyCut(.2, .29), '#e9dfc2', 35, neckband(.2, .29, '#c4ae84'))
  // A child's white leggings, the grey striped sweater, shorts, tracksuit bottoms and pink trousers.
  piece('near', -3.12, trousersCut(.23, .66, 1.1), '#e8e6e0', 36, seams(.23, .66, '#00000030'))
  piece('near', -2.76, topCut(.38, .5), '#85878d', 37, c => {
    stripes(['#e4e1da', '#a93b3b', '#e4e1da'], .2, .032, .028)(c)
    neckband(.38, .5, '#666870')(c)
  })
  piece('near', -2.43, trousersCut(.25, .3), '#98abbd', 38, seams(.25, .3))
  piece('near', -2.13, trousersCut(.28, .82), '#b9b9bb', 39, seams(.28, .82))
  piece('near', -1.84, trousersCut(.23, .58, 1.12), '#bd2a72', 40, seams(.23, .58))

  // The low cord in front: the red knit top on its yellow hanger, printed pants and the last pale things.
  hang(() => cutCloth(g, at.cord, -3.82, topCut(.36, .42), '#c02f36', 41, c => {
    stripes(['#eadfd0', '#eadfd0', '#eadfd0'], .15, .075, .016)(c)
    neckband(.36, .42, '#8d1f28')(c)
  }, { lift: .075 }))
  about(g, 'home-roof-laundry', () => {
    const top = at.cord.line(-3.82), z = at.cord.z + .011, yellow = '#cfa21e'
    wire(g, [[-3.95, top - .11, z], [-3.89, top - .075, z], [-3.82, top - .06, z], [-3.75, top - .075, z], [-3.69, top - .11, z]], .006, yellow)
    wire(g, [[-3.82, top - .06, z], [-3.82, top - .012, z], [-3.82, top + .016, z + .002], [-3.82, top + .012, z - .022], [-3.82, top - .012, z - .02]], .004, yellow)
  })
  piece('cord', -3.25, trousersCut(.27, .46), '#e6e4de', 42, c => {
    dots('#6c7f9e', .05, .005)(c)
    seams(.27, .46, '#00000030')(c)
  })
  piece('cord', -2.72, topCut(.34, .42), '#e9e6de', 43, neckband(.34, .42, '#c9c3b4'))
  piece('cord', -2.27, clothCut(.24, .52), '#a7bbd2', 44)
  piece('cord', -1.9, clothCut(.26, .62, .09), '#ecebe6', 45)

  about(g, 'home-clothes-pegs', () => {
    for (const key of Object.keys(lines) as (keyof typeof lines)[]) pegs(g, at[key].line, at[key].z + (key === 'sheets' || key === 'far' ? 0 : .006), pinned[key])
  })
}
