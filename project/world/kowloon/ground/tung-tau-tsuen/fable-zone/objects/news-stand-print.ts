import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { BRUSH, GROTESQUE, brush, cellOf, type Cell } from './double-decker-bus-kit'
import coverSheet from '../assets/news-stand/covers.webp?url'

// Everything printed that the stand sells. ALL OF IT IS INVENTED: the newspapers' names, their headlines and
// pictures, the magazines, the cigarette brands and the prices. None is a real title of 1989.
// The newsprint, the packs and the price cards are painted here on one sheet. The magazine covers are a picture file,
// ../assets/news-stand/covers.webp: coated colour printing is a job for a painted picture (docs-project/
// scene-workflow.md, "Choose the surface"), and the file in the repo is the flat guide drawn by covers-guide.mjs
// beside it until the owner's PC repaints it.
// A folded newspaper shows 38 cm by 27 cm; a magazine is 21 cm by 28 cm.
const PAPER_W = 320, PAPER_H = 228, MAG_W = 192, MAG_H = 256

// [name, masthead colour, headline, upright masthead at the right (true) or a band across the top]
const papers: [string, string, string, boolean][] = [
  ['\u6771\u57ce\u65e5\u5831', '#b3221a', '\u98b1\u98a8\u903c\u8fd1\u3000\u5e02\u6c11\u56e4\u7a4d\u7cf3\u6cb9', true],
  ['\u6e2f\u8072\u665a\u5831', '#1d4f8f', '\u8857\u5e02\u83dc\u50f9\u4e00\u9031\u4e09\u5347', false],
  ['\u4e5d\u9f8d\u5546\u5831', '#16130f', '\u5730\u7522\u6210\u4ea4\u5275\u4eca\u5e74\u65b0\u9ad8', true],
  ['\u7345\u5c71\u65e5\u5831', '#1f6a3c', '\u57ce\u5be8\u6e05\u62c6\u3000\u5c45\u6c11\u5f85\u5b89\u7f6e', false],
  ['\u99ff\u7a0b\u99ac\u7d93', '#b3221a', '\u4eca\u665a\u591c\u99ac\u3000\u4e09\u91cd\u5f69\u5fc3\u6c34', true],
  ['THE HARBOUR POST', '#16130f', 'Typhoon signal may go up tonight', false],
]
// [brand, pack colour, band colour]
const packs: [string, string, string][] = [
  ['\u91d1\u9f8d', '#b3221a', '#e9c04a'], ['\u96d9\u9db4', '#f1ecdc', '#27507c'], ['\u6d77\u9dd7', '#2c6fa8', '#f1ecdc'],
  ['\u7389\u862d', '#2f7a4a', '#e9c04a'], ['\u9280\u6cb3', '#1d1b17', '#c9c9c2'], ['\u7d05\u68c9', '#c2342c', '#f1ecdc'],
  ['\u5927\u5927', '#e9c04a', '#b3221a'], ['\u9577\u57ce\u724c', '#7a4a2a', '#f1ecdc'],
]

export const paperCell = (i: number): Cell => cellOf((i % 3) * PAPER_W, Math.floor(i / 3) * PAPER_H, PAPER_W, PAPER_H)
// On the covers sheet: sixteen front covers, then four back-cover advertisements, five to a row. A hair is trimmed
// from each side so that a neighbour never shows at a curled edge.
const coverAt = (i: number): Cell => cellOf((i % 5) * MAG_W + 1, Math.floor(i / 5) * MAG_H + 1, MAG_W - 2, MAG_H - 2)
export const magazineCell = (i: number): Cell => coverAt(i % MAGAZINES)
export const advertCell = (i: number): Cell => coverAt(MAGAZINES + i % 4)
export const packCell = (i: number): Cell => cellOf((i % 8) * 64, 800, 64, 100)
export const PAPERS = papers.length, MAGAZINES = 16, PACKS = packs.length
export const cells = {
  // The cut edges of a pile of newsprint, and the plain back of a folded paper.
  edges: cellOf(962, 2, 60, 452), price: cellOf(512, 800, 256, 100), racing: cellOf(768, 800, 256, 100),
  bill: cellOf(0, 900, 256, 124), sweets: cellOf(256, 900, 256, 124), gum: cellOf(512, 900, 128, 124), matches: cellOf(640, 900, 128, 124),
  blank: cellOf(770, 904, 250, 116),
}

export function printed() {
  const map = canvasMap(1024, 1024, c => {
    const b = brush(c, 1989)
    b.fill('#ddd8c8', 0, 0, 1024, 1024)
    c.textBaseline = 'middle'; c.textAlign = 'center'
    const text = (words: string, x: number, y: number, size: number, color: string, face = BRUSH, fit?: number) => {
      c.fillStyle = color; c.font = '700 ' + size + 'px ' + face; c.fillText(words, x, y, fit)
    }
    // Words set upright, as Chinese newspapers set them: one character under another.
    const upright = (words: string, x: number, y: number, size: number, color: string) =>
      [...words].forEach((ch, i) => text(ch, x, y + i * size * 1.04, size, color))
    // Columns of small type: short grey strokes, upright for Chinese and level for English.
    const type = (x: number, y: number, w: number, h: number, across = false) => {
      c.fillStyle = 'rgba(40,38,34,.62)'
      if (across) for (let ty = y; ty < y + h; ty += 5) for (let tx = x; tx < x + w;) { const run = 3 + b.r() * 14; c.fillRect(tx, ty, Math.min(run, x + w - tx), 2); tx += run + 3 }
      else for (let tx = x; tx < x + w; tx += 6) for (let ty = y; ty < y + h;) { const run = 3 + b.r() * 4; c.fillRect(tx, ty, 3, Math.min(run, y + h - ty)); ty += run + 2 }
    }
    // A press photograph in coarse halftone. Three stock subjects in turn: a street of tall blocks, a man at a
    // microphone, and waves breaking on a sea wall. Black ink only, as the news pages were.
    let taken = 0
    const photo = (x: number, y: number, w: number, h: number) => {
      const kind = taken++ % 3, grey = (v: number, a = 1) => 'rgba(' + v + ',' + v + ',' + (v - 4) + ',' + a + ')'
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
      const sky = c.createLinearGradient(0, y, 0, y + h)
      sky.addColorStop(0, grey(kind === 1 ? 70 : 196)); sky.addColorStop(1, grey(kind === 1 ? 120 : 150))
      c.fillStyle = sky; c.fillRect(x, y, w, h)
      if (kind === 0) {
        // Blocks either side of a road running away, windows as dots, a bus and heads at the foot.
        for (let px = x - 4; px < x + w;) {
          const wide = w * (.14 + b.r() * .14), top = y + h * (.08 + b.r() * .3), shade = 60 + b.r() * 70
          c.fillStyle = grey(Math.round(shade)); c.fillRect(px, top, wide, h)
          c.fillStyle = grey(206, .5); for (let wy = top + 4; wy < y + h * .7; wy += 5) for (let wx = px + 3; wx < px + wide - 2; wx += 5) if (b.r() < .6) c.fillRect(wx, wy, 2, 2)
          px += wide + b.r() * 3
        }
        c.fillStyle = grey(96); c.fillRect(x, y + h * .74, w, h * .26)
        c.fillStyle = grey(214); c.fillRect(x + w * .5, y + h * .6, w * .3, h * .2); c.fillStyle = grey(40); c.fillRect(x + w * .52, y + h * .63, w * .26, h * .06)
        c.fillStyle = grey(30); for (let k = 0; k < 9; k++) { const hx = x + b.r() * w, hy = y + h * (.84 + b.r() * .1); c.beginPath(); c.arc(hx, hy, 3.2, 0, 7); c.fill(); c.fillRect(hx - 4, hy + 2, 8, 12) }
      } else if (kind === 1) {
        // Head and shoulders, lit from the left, a microphone before him.
        const mx = x + w * .5, fy = y + h * .4
        b.blot('230,228,220', mx - w * .2, y + h * .3, w * .5, h * .6, .5)
        c.fillStyle = grey(34); c.beginPath(); c.ellipse(mx, y + h * 1.05, w * .42, h * .36, 0, 0, 7); c.fill()
        c.fillStyle = grey(226); c.beginPath(); c.moveTo(mx - 5, y + h * .7); c.lineTo(mx, y + h * .98); c.lineTo(mx + 5, y + h * .7); c.fill()
        c.fillStyle = grey(190); c.beginPath(); c.ellipse(mx, fy, w * .13, h * .21, 0, 0, 7); c.fill()
        b.blot('40,38,36', mx + w * .09, fy + 2, w * .12, h * .22, .6)
        c.fillStyle = grey(26); c.beginPath(); c.ellipse(mx, fy - h * .13, w * .14, h * .11, 0, Math.PI, 0); c.fill(); c.fillRect(mx - w * .14, fy - h * .14, w * .28, h * .05)
        c.fillStyle = grey(40); c.fillRect(mx - w * .08, fy - 2, w * .05, 2); c.fillRect(mx + w * .03, fy - 2, w * .05, 2); c.fillRect(mx - w * .04, fy + h * .1, w * .08, 1.5)
        c.fillStyle = grey(20); c.fillRect(mx - w * .3, y + h * .62, 3, h * .4); c.beginPath(); c.ellipse(mx - w * .29, y + h * .6, 5, 7, .3, 0, 7); c.fill()
      } else {
        // The sea wall in a gale: a dark wall, white water thrown over it, a bent lamp post.
        c.fillStyle = grey(70); c.fillRect(x, y + h * .58, w, h * .42)
        c.fillStyle = grey(44); c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + h * .66); c.lineTo(x + w * .62, y + h * .74); c.lineTo(x + w * .62, y + h); c.fill()
        for (let k = 0; k < 16; k++) b.blot('240,238,230', x + w * (.4 + b.r() * .6), y + h * (.2 + b.r() * .5), w * (.05 + b.r() * .12), h * (.06 + b.r() * .16), .55)
        for (let k = 0; k < 60; k++) { c.fillStyle = grey(240, .7); c.fillRect(x + w * (.3 + b.r() * .7), y + h * (.1 + b.r() * .6), 1.5, 1.5) }
        c.strokeStyle = grey(24); c.lineWidth = 2; c.beginPath(); c.moveTo(x + w * .2, y + h * .7); c.quadraticCurveTo(x + w * .2, y + h * .2, x + w * .32, y + h * .16); c.stroke()
      }
      // The screen: rows of dots, staggered, and the ink's grain over all.
      for (let gy = y; gy < y + h; gy += 2) { c.fillStyle = 'rgba(232,228,214,.34)'; for (let gx = x + (gy % 4 ? 1 : 0); gx < x + w; gx += 2) c.fillRect(gx, gy, 1, 1) }
      b.flecks('rgba(20,20,20,.22)', w * h / 20, x, y, w, h, 1, 1)
      c.restore()
      c.strokeStyle = '#2a2824'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1)
    }
    papers.forEach(([name, ink, headline, standing], i) => {
      const x = (i % 3) * PAPER_W, y = Math.floor(i / 3) * PAPER_H
      c.save(); c.beginPath(); c.rect(x, y, PAPER_W, PAPER_H); c.clip()
      b.fill(['#e1dccb', '#dedac9', '#e4dfd0'][i % 3], x, y, PAPER_W, PAPER_H)
      if (name.startsWith('THE')) {
        text(name, x + 160, y + 26, 30, ink, 'Georgia, "Times New Roman", serif', 300)
        b.fill(ink, x + 8, y + 46, 304, 2); b.fill(ink, x + 8, y + 51, 304, 1)
        text(headline, x + 110, y + 72, 17, '#16130f', 'Georgia, serif', 196)
        type(x + 10, y + 88, 96, 130, true); type(x + 112, y + 88, 96, 60, true); photo(x + 112, y + 152, 96, 66)
        photo(x + 216, y + 58, 96, 74); type(x + 216, y + 138, 96, 80, true)
      } else if (standing) {
        b.fill(ink, x + 262, y + 8, 50, 190)
        upright(name, x + 287, y + 34, 40, '#f3eedd')
        upright(headline.split('\u3000')[0], x + 232, y + 28, 30, '#16130f')
        if (headline.includes('\u3000')) upright(headline.split('\u3000')[1], x + 198, y + 28, 26, ink === '#16130f' ? '#b3221a' : ink)
        photo(x + 84, y + 12, 96, 82); type(x + 84, y + 102, 96, 118); type(x + 8, y + 12, 68, 150)
        c.strokeStyle = '#2a2824'; c.strokeRect(x + 8.5, y + 170.5, 68, 50); text('\u5ee3\u544a', x + 42, y + 196, 20, '#2a2824')
        type(x + 262, y + 204, 50, 16)
      } else {
        b.fill(ink, x + 8, y + 8, 304, 46)
        // Level mastheads of the time ran from right to left.
        text([...name].reverse().join(''), x + 160, y + 33, 40, '#f3eedd', BRUSH, 280)
        text([...headline.replace('\u3000', ' ')].reverse().join(''), x + 160, y + 78, 27, '#16130f', BRUSH, 300)
        photo(x + 8, y + 100, 120, 86); type(x + 136, y + 100, 176, 86); type(x + 8, y + 192, 304, 30)
      }
      // Newsprint yellows from the edges and the top copy has been handled.
      b.blot('176,150,90', x + b.r() * PAPER_W, y + b.r() * PAPER_H, 160, 90, .16)
      b.flecks('rgba(120,110,90,.12)', 300, x, y, PAPER_W, PAPER_H, 2, 2)
      c.restore()
    })
    // The cut edges of a pile: fine level lines, a few copies standing proud.
    b.fill('#d6d0be', 960, 0, 64, 456)
    for (let y = 0; y < 456; y += 2) b.fill('rgba(70,64,52,' + (.12 + b.r() * .3) + ')', 960, y, 64, 1)
    packs.forEach(([brand, ground, band], i) => {
      const x = i * 64
      b.fill(ground, x + 1, 800, 62, 100); b.fill(band, x + 1, 800, 62, 16); b.fill(band, x + 1, 872, 62, 8)
      c.fillStyle = band; c.beginPath(); c.arc(x + 32, 842, 17, 0, 7); c.fill()
      text(brand[0], x + 32, 843, 22, ground)
      text(brand, x + 32, 890, 9, band === '#f1ecdc' ? '#1d1b17' : band); text('20', x + 52, 809, 9, ground, GROTESQUE)
    })
    // Hand-lettered price cards on torn carton. The prices are guesses.
    for (const [x, words, small] of [[512, '\u65e5\u5831\u665a\u5831', '\u6bcf\u4efd\u8cb3\u5143'], [768, '\u99ac\u7d93', '\u4eca\u665a\u591c\u99ac']] as const) {
      b.fill('#b89a68', x, 800, 256, 100); for (let y = 804; y < 900; y += 6) b.fill('rgba(90,66,36,.22)', x, y, 256, 1)
      text(words, x + 128, 832, 44, '#1d1712', BRUSH, 236); text(small, x + 128, 878, 28, '#a51f17', BRUSH, 236)
    }
    // A faded handbill pasted to the back board, sweets, chewing gum and matches for the glass case, and blank newsprint.
    b.fill('#c9b98c', 0, 900, 256, 124); c.strokeStyle = '#8a2a1e'; c.lineWidth = 4; c.strokeRect(8, 908, 240, 108)
    text('\u5927\u6e1b\u50f9', 128, 944, 50, '#8a2a1e'); text('\u6b21\u8ca8\u5bb6\u5177\u3000\u5373\u8cb7\u5373\u9001', 128, 994, 22, '#3a2a1c')
    b.fill('rgba(214,204,176,.4)', 0, 900, 256, 124)
    for (let i = 0; i < 8; i++) { const x = 256 + (i % 4) * 64, y = 900 + Math.floor(i / 4) * 62, hue = ['#c2342c', '#e9c04a', '#2f7a4a', '#d9578a', '#2c6fa8', '#e07a2a', '#7a2c6a', '#f1ecdc'][i]
      b.fill(hue, x + 2, y + 2, 60, 58); b.fill('rgba(255,255,255,.75)', x + 8, y + 18, 48, 26); text(['\u8a71\u6885', '\u6ab8\u6aac', '\u8584\u8377', '\u679c\u6c41', '\u9999\u53e3', '\u9673\u76ae', '\u5c71\u6942', '\u5976\u7cd6'][i], x + 32, y + 32, 20, '#1d1712') }
    b.fill('#2f7a4a', 512, 900, 128, 124); b.fill('#f1ecdc', 520, 930, 112, 60); text('\u9999\u53e3\u81a0', 576, 950, 30, '#2f7a4a'); text('CHEWING GUM', 576, 978, 11, '#2f7a4a', GROTESQUE)
    b.fill('#e9c04a', 640, 900, 128, 124); c.fillStyle = '#b3221a'; c.beginPath(); c.arc(704, 950, 34, 0, 7); c.fill(); text('\u706b', 704, 952, 40, '#e9c04a'); text('\u5b89\u5168\u706b\u67f4', 704, 1004, 18, '#1d1712')
    b.fill('#dcd7c6', 768, 900, 256, 124); type(776, 908, 240, 108)
    b.fill('rgba(220,214,196,.55)', 768, 900, 256, 124)
  })
  return new T.MeshStandardMaterial({ map, roughness: .9 })
}

// The magazine covers: coated paper, so smoother than newsprint and with a dull shine. Both faces are drawn, as a
// hung magazine shows its back cover to the road.
export function covers() {
  const map = new T.TextureLoader().load(coverSheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: .48, name: 'news-stand-covers' })
}
