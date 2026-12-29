import { drainCut } from './drain-cut'

// The printed face of a cheap letterpress handbill: firm, headline, a cut picture, services and a telephone
// number. All firms and numbers are invented. Drawn on a 512 x 720 field and scaled to the sheet.

export type Picture = 'truck' | 'porter' | 'drum' | 'drain' | 'leak' | 'tap' | 'scissors' | 'television' | 'steelyard' | 'watch'

export interface Handbill {
  firm: string
  head: string
  services: [string, string]
  number: string
  picture?: Picture
  layout: number
  paper: string
  ink: string
}

const hei = '"Microsoft JhengHei","Noto Sans CJK TC",sans-serif'
const kai = 'KaiTi,"AR PL UKai TW","Noto Serif CJK TC",serif'

// Woodcut-style stock pictures, drawn about the origin in a 300 x 150 box.
function cut(c: CanvasRenderingContext2D, picture: Picture, ink: string, paper: string) {
  const fill = (colour: string, ...points: [number, number][]) => {
    c.fillStyle = colour
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.fill()
  }
  const disc = (x: number, y: number, r: number, colour = ink) => {
    c.fillStyle = colour
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  const line = (width: number, ...points: [number, number][]) => {
    c.strokeStyle = ink
    c.lineWidth = width
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.stroke()
  }
  c.lineCap = c.lineJoin = 'round'
  if (picture === 'truck') {
    fill(ink, [-128, -62], [42, -62], [42, 34], [-128, 34])
    for (let x = -104; x < 30; x += 26) fill(paper, [x, -52], [x + 4, -52], [x + 4, 24], [x, 24])
    fill(ink, [52, -30], [100, -30], [134, 6], [134, 34], [52, 34])
    fill(paper, [62, -20], [95, -20], [116, 4], [62, 4])
    for (const x of [-86, -46, 94]) { disc(x, 40, 23, paper); disc(x, 40, 19); disc(x, 40, 7, paper) }
    line(5, [-150, 66], [150, 66])
    for (const y of [-30, -6, 18]) line(4, [-162, y], [-138, y])
  } else if (picture === 'porter') {
    // Two porters with a wardrobe slung from a pole on their shoulders.
    line(8, [-125, -44], [125, -44])
    for (const side of [-1, 1]) {
      const x = side * 104
      disc(x, -62, 14)
      line(18, [x, -38], [x - side * 6, 14])
      line(11, [x - side * 6, 14], [x - 26, 66])
      line(11, [x - side * 6, 14], [x + 22, 66])
      line(8, [x, -32], [x - side * 22, -44])
    }
    for (const x of [-38, 38]) line(4, [x * .4, -44], [x, -20])
    fill(ink, [-48, -22], [48, -22], [48, 50], [-48, 50])
    line(3, [-48, -10], [48, -10])
    c.strokeStyle = paper
    c.lineWidth = 4
    c.strokeRect(-40, -14, 36, 56)
    c.strokeRect(4, -14, 36, 56)
    for (const x of [-9, 9]) disc(x, 14, 4, paper)
  } else if (picture === 'drum') {
    fill(ink, [-58, -52], [32, -52], [44, 4], [32, 60], [-58, 60], [-70, 4])
    for (const y of [-34, 34]) fill(paper, [-68, y], [42, y], [42, y + 7], [-68, y + 7])
    for (const [x, y, r] of [[82, -18, 13], [104, 20, 17], [70, 38, 9]]) {
      fill(ink, [x, y - r * 2], [x + r * .9, y - r * .4], [x - r * .9, y - r * .4])
      disc(x, y, r)
    }
  } else if (picture === 'drain' || picture === 'leak') {
    drainCut(c, ink, paper, picture)
  } else if (picture === 'television') {
    // A wooden-cased set on splayed legs with its rabbit-ear aerial: the dealer's stock in trade.
    fill(ink, [-124, -44], [124, -44], [124, 56], [-124, 56])
    fill(paper, [-108, -30], [52, -30], [58, -22], [58, 36], [52, 44], [-108, 44], [-114, 36], [-114, -22])
    fill(ink, [-98, -20], [44, -20], [44, 34], [-98, 34])
    line(5, [-84, -6], [-58, -14])
    for (const y of [-18, 8]) { disc(92, y, 12, paper); disc(92, y, 5) }
    for (let y = 28; y < 48; y += 7) fill(paper, [72, y], [112, y], [112, y + 3], [72, y + 3])
    for (const x of [-90, 90]) line(9, [x, 54], [x * 1.16, 76])
    line(4, [-62, -74], [-14, -44], [44, -76])
    disc(-62, -74, 5)
    disc(44, -76, 5)
  } else if (picture === 'steelyard') {
    // The scrap buyer's steelyard: a notched beam hung by a cord, a sliding weight and a hook with a bundle.
    // Both of these are drawn small, to stand clear of the lettering above and the rule below.
    c.save()
    c.translate(0, -14)
    c.scale(.7, .7)
    line(10, [-140, -36], [140, -50])
    for (let x = -60; x <= 128; x += 17) line(3, [x, -40 - x * .05], [x, -54 - x * .05])
    line(5, [-84, -39], [-84, -76])
    disc(-84, -74, 8)
    line(4, [88, -47], [88, 6])
    fill(ink, [74, 6], [102, 6], [112, 42], [64, 42])
    line(5, [-130, -36], [-130, -8], [-118, 6], [-130, 12], [-138, 2])
    line(3, [-130, 8], [-166, 34])
    line(3, [-130, 8], [-86, 34])
    fill(ink, [-170, 34], [-82, 34], [-88, 74], [-162, 74])
    for (const y of [46, 60]) fill(paper, [-166, y], [-86, y], [-86, y + 3], [-166, y + 3])
    c.restore()
  } else if (picture === 'watch') {
    // A pocket watch on its chain beside two holed coins.
    c.save()
    c.translate(0, -14)
    c.scale(.78, .78)
    disc(-24, 6, 66)
    disc(-24, 6, 54, paper)
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6
      line(k % 3 ? 3 : 7, [-24 + Math.cos(a) * 40, 6 + Math.sin(a) * 40], [-24 + Math.cos(a) * 49, 6 + Math.sin(a) * 49])
    }
    line(7, [-24, -24], [-24, 6], [-2, 18])
    disc(-24, 6, 6)
    line(10, [-24, -60], [-24, -72])
    for (let k = 0; k < 7; k++) disc(-44 - k * 15, -72 + Math.sin(k * .5) * 16, 6)
    for (const [x, y] of [[84, 4], [124, 38]]) {
      disc(x, y, 31)
      disc(x, y, 24, paper)
      disc(x, y, 20)
      fill(paper, [x - 7, y - 7], [x + 7, y - 7], [x + 7, y + 7], [x - 7, y + 7])
    }
    c.restore()
  } else if (picture === 'tap') {
    line(30, [-130, -26], [20, -26])
    line(30, [20, -26], [52, -18], [54, 14])
    fill(ink, [-58, -52], [-18, -52], [-18, -4], [-58, -4])
    line(10, [-38, -52], [-38, -74])
    line(12, [-68, -76], [-8, -76])
    for (const [x, y, r] of [[54, 44, 9], [54, 68, 12]]) {
      fill(ink, [x, y - r * 2], [x + r * .9, y - r * .4], [x - r * .9, y - r * .4])
      disc(x, y, r)
    }
  } else {
    for (const side of [-1, 1]) {
      fill(ink, [-22, side * -4], [128, side * 48], [120, side * 58], [-30, side * 14])
      c.strokeStyle = ink
      c.lineWidth = 13
      c.beginPath()
      c.ellipse(-72, side * 36, 40, 25, side * -.35, 0, Math.PI * 2)
      c.stroke()
      line(14, [-40, side * 22], [-10, side * 5])
    }
    disc(2, 0, 7, paper)
    c.setLineDash([12, 12])
    line(4, [-130, 72], [140, 72])
    c.setLineDash([])
  }
}

export function handbill(c: CanvasRenderingContext2D, bill: Handbill) {
  const { firm, head, services, number, picture, layout, paper, ink } = bill
  // A second red for the chop, unless the sheet is already printed in red.
  const red = /^#(8|9|a)/i.test(ink) ? '#2a2620' : '#9a2a1c'
  c.save()
  c.scale(c.canvas.width / 512, c.canvas.height / 720)
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.fillStyle = c.strokeStyle = ink
  const text = (words: string, x: number, y: number, size: number, face = hei, width = 440, colour = ink) => {
    c.font = 'bold ' + size + 'px ' + face
    c.fillStyle = colour
    c.fillText(words, x, y, width)
  }
  // Frame: a heavy rule, a fine one inside it and a square at each corner.
  c.lineWidth = 9
  c.strokeRect(24, 26, 464, 668)
  c.lineWidth = 3
  c.strokeRect(39, 41, 434, 638)
  for (const x of [24, 488]) for (const y of [26, 694]) c.fillRect(x - 11, y - 11, 22, 22)
  // The firm's name, reversed out of a band.
  c.fillRect(48, 50, 416, 76)
  text(firm, 256, 108, 56, hei, 390, paper)
  const [first, second] = [...head]
  if (layout === 1) {
    // Headline down the right, services down the left, the picture beside them.
    text(first, 356, 312, 188, kai)
    text(second, 356, 504, 188, kai)
    const columns = services.map(words => [...words.replace(/ /g, '')])
    if (picture === 'drain') {
      // The south passage copy has nine characters in one column. Leave room for the cut below.
      const pitch = Math.min(47, 270 / Math.max(...columns.map(column => column.length)))
      columns.forEach((column, k) => column.forEach((ch, i) =>
        text(ch, 182 - k * 62, 133 + (i + 1) * pitch, pitch - 5, hei)))
    } else {
      columns.forEach((column, k) => column.slice(0, 8).forEach((ch, i) =>
        text(ch, 182 - k * 62, 180 + i * 47, 42, hei)))
    }
    if (picture) {
      c.save()
      if (picture === 'steelyard') {
        // Fit the beam below the service columns and left of the second headline character.
        c.translate(154, 451)
        c.scale(.84, .84)
      } else if (picture === 'drain') {
        // Below the short service columns, clear of the large type and phone rule.
        c.translate(154, 474)
        c.scale(.66, .66)
      } else {
        c.translate(256, 562)
        c.scale(.74, .74)
      }
      cut(c, picture, ink, paper)
      c.restore()
    }
  } else {
    const high = layout === 2 ? 408 : 278
    text(first, 150, high, 172, layout === 2 ? hei : kai)
    text(second, 362, high, 172, layout === 2 ? hei : kai)
    if (picture) {
      c.save()
      if (picture === 'drain') {
        // Allow for descenders below the headline and the first line of small type.
        const scale = layout === 2 ? .74 : .86
        c.translate(256, layout === 2 ? 188 : 376)
        c.scale(scale, scale)
      } else if (picture === 'leak') {
        c.translate(244, 189)
        c.scale(.78, .78)
      } else {
        c.translate(256, layout === 2 ? 204 : 378)
      }
      cut(c, picture, ink, paper)
      c.restore()
    } else {
      for (let x = 76; x < 450; x += 40) { c.beginPath(); c.arc(x, layout === 2 ? 204 : 378, 9, 0, 7); c.fill() }
    }
    services.forEach((words, k) => text(words, 256, 500 + k * 54, k ? 38 : 46, hei, 400))
  }
  // The telephone number across the foot, the part a passer-by copies down.
  c.fillStyle = ink
  c.fillRect(48, 592, 416, 5)
  text('\u96fb\u8a71', 92, 650, 34)
  text(number, 298, 662, 62, 'Arial,sans-serif', 318)
  // A round chop struck by hand, never quite square to the print.
  c.save()
  c.translate(422, layout === 1 ? 160 : 148)
  c.rotate(-.28)
  c.strokeStyle = red
  c.lineWidth = 6
  c.beginPath()
  c.arc(0, 0, 38, 0, Math.PI * 2)
  c.stroke()
  c.textBaseline = 'middle'
  text('\u5ec9', 0, 3, 46, kai, 60, red)
  c.restore()
  // Starved ink: the worn type leaves the paper showing through in specks and streaks.
  let n = firm.codePointAt(0)! + layout * 977
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647
  c.fillStyle = paper
  for (let i = 0; i < 4200; i++) {
    c.globalAlpha = .25 + r() * .6
    c.fillRect(24 + r() * 464, 26 + r() * 668, 1 + r() * 4, 1 + r() * (i % 9 ? 3 : 14))
  }
  c.restore()
}

/** Damp on a pasted sheet: a grey-brown wash from the foot, runs from the top and fly spots. */
export function weathered(c: CanvasRenderingContext2D, seed: number) {
  const { width: w, height: h } = c.canvas
  let n = seed * 7919 + 1
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647
  const damp = c.createLinearGradient(0, h, 0, h * .35)
  damp.addColorStop(0, 'rgba(70,52,26,.42)')
  damp.addColorStop(1, 'rgba(70,52,26,0)')
  c.fillStyle = damp
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 9; i++) {
    const x = r() * w, long = h * (.2 + r() * .6)
    const run = c.createLinearGradient(0, 0, 0, long)
    run.addColorStop(0, 'rgba(96,66,28,.3)')
    run.addColorStop(.85, 'rgba(96,66,28,.14)')
    run.addColorStop(1, 'rgba(96,66,28,0)')
    c.fillStyle = run
    c.fillRect(x, 0, w * (.008 + r() * .03), long)
  }
  c.fillStyle = 'rgba(38,28,14,.5)'
  for (let i = 0; i < 160; i++) c.fillRect(r() * w, r() * h, 1 + r() * r() * 7, 1 + r() * r() * 6)
}
