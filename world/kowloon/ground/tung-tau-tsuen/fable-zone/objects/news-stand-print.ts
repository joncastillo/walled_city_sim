import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { BRUSH, GROTESQUE, brush, cellOf, type Cell } from './double-decker-bus-kit'
import portraits from '../assets/news-stand/portraits.webp?url'

// Everything printed that the stand sells, on one sheet. ALL OF IT IS INVENTED: the newspapers' names, their
// headlines and pictures, the magazines, the cigarette brands and the prices. None is a real title of 1989.
// A folded newspaper shows 38 cm by 27 cm; a magazine is 21 cm by 28 cm.
const PAPER_W = 320, PAPER_H = 228, MAG_W = 128, MAG_H = 172

// [name, masthead colour, headline, upright masthead at the right (true) or a band across the top]
const papers: [string, string, string, boolean][] = [
  ['\u6771\u57ce\u65e5\u5831', '#b3221a', '\u98b1\u98a8\u903c\u8fd1\u3000\u5e02\u6c11\u56e4\u7a4d\u7cf3\u6cb9', true],
  ['\u6e2f\u8072\u665a\u5831', '#1d4f8f', '\u8857\u5e02\u83dc\u50f9\u4e00\u9031\u4e09\u5347', false],
  ['\u4e5d\u9f8d\u5546\u5831', '#16130f', '\u5730\u7522\u6210\u4ea4\u5275\u4eca\u5e74\u65b0\u9ad8', true],
  ['\u7345\u5c71\u65e5\u5831', '#1f6a3c', '\u57ce\u5be8\u6e05\u62c6\u3000\u5c45\u6c11\u5f85\u5b89\u7f6e', false],
  ['\u99ff\u7a0b\u99ac\u7d93', '#b3221a', '\u4eca\u665a\u591c\u99ac\u3000\u4e09\u91cd\u5f69\u5fc3\u6c34', true],
  ['THE HARBOUR POST', '#16130f', 'Typhoon signal may go up tonight', false],
]
// [title, ground, ink, what is pictured]
const magazines: [string, string, string, 'face' | 'car' | 'fighter' | 'child' | 'horse' | 'set'][] = [
  ['\u9280\u6cb3\u756b\u5831', '#c2342c', '#f6e7a2', 'face'], ['\u5bb6\u5ead\u5929\u5730', '#e5b93a', '#7a1c14', 'face'],
  ['\u5c0f\u7ae5\u5929\u5730', '#3f8fc4', '#fff3c2', 'child'], ['\u6b66\u6797\u5947\u4fe0\u50b3', '#2c2a36', '#e9c04a', 'fighter'],
  ['\u96fb\u8996\u4e00\u9031', '#d9578a', '#fdf5dc', 'set'], ['\u9e97\u4eba', '#e8e2d2', '#b3221a', 'face'],
  ['\u6f2b\u756b\u8857', '#f0d43c', '#1d1b17', 'child'], ['\u8eca\u8ff7', '#27507c', '#f2f0e6', 'car'],
  ['\u99ac\u5834\u5feb\u7dda', '#2f7a4a', '#f6e7a2', 'horse'], ['\u5f71\u8ff7\u4e4b\u53cb', '#7a2c6a', '#f6e7a2', 'face'],
  ['\u5947\u60c5\u5c0f\u8aaa', '#b8502a', '#fdf5dc', 'face'], ['\u7121\u7dda\u96fb\u6280\u8853', '#4a5a66', '#f0d43c', 'set'],
  ['\u529f\u592b\u5c0f\u5b50', '#c2342c', '#1d1b17', 'fighter'], ['\u7d05\u8c46\u6587\u85dd', '#8a1f2a', '#f6e7a2', 'face'],
  ['\u91e3\u9b5a\u6a02', '#3a8a8a', '#fdf5dc', 'car'], ['\u65b0\u77e5\u6708\u520a', '#e8e2d2', '#27507c', 'set'],
]
// Cover photographs: which portrait of ../assets/news-stand/portraits.webp (five to a row, each 128 by 172) goes on
// which magazine. The sheet is rendered from the game's own figures under studio lights, so the models on the covers
// are invented people, not stars of 1989. The comics, motoring, racing and wireless covers keep their drawings.
const PORTRAIT: Record<number, number> = { 0: 0, 1: 1, 5: 2, 9: 3, 10: 4, 13: 5, 2: 6, 3: 7, 12: 8 }
// [brand, pack colour, band colour]
const packs: [string, string, string][] = [
  ['\u91d1\u9f8d', '#b3221a', '#e9c04a'], ['\u96d9\u9db4', '#f1ecdc', '#27507c'], ['\u6d77\u9dd7', '#2c6fa8', '#f1ecdc'],
  ['\u7389\u862d', '#2f7a4a', '#e9c04a'], ['\u9280\u6cb3', '#1d1b17', '#c9c9c2'], ['\u7d05\u68c9', '#c2342c', '#f1ecdc'],
  ['\u5927\u5927', '#e9c04a', '#b3221a'], ['\u9577\u57ce\u724c', '#7a4a2a', '#f1ecdc'],
]

export const paperCell = (i: number): Cell => cellOf((i % 3) * PAPER_W, Math.floor(i / 3) * PAPER_H, PAPER_W, PAPER_H)
export const magazineCell = (i: number): Cell => cellOf((i % 8) * MAG_W, 456 + Math.floor(i / 8) * MAG_H, MAG_W, MAG_H)
export const packCell = (i: number): Cell => cellOf((i % 8) * 64, 800, 64, 100)
export const PAPERS = papers.length, MAGAZINES = magazines.length, PACKS = packs.length
export const cells = {
  // The cut edges of a pile of newsprint, and the plain back of a folded paper.
  edges: cellOf(962, 2, 60, 452), price: cellOf(512, 800, 256, 100), racing: cellOf(768, 800, 256, 100),
  bill: cellOf(0, 900, 256, 124), sweets: cellOf(256, 900, 256, 124), gum: cellOf(512, 900, 128, 124), matches: cellOf(640, 900, 128, 124),
  blank: cellOf(770, 904, 250, 116),
}

export function printed() {
  // Set while the sheet is painted: paints the covers again once their photographs have loaded.
  let photographed: (sheet: HTMLImageElement) => void = () => {}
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
    // A coarse halftone photograph: a grey ground with darker and lighter shapes.
    const photo = (x: number, y: number, w: number, h: number) => {
      b.fill('#8d8b84', x, y, w, h)
      for (let i = 0; i < 7; i++) b.blot(b.r() < .5 ? '40,38,36' : '214,210,200', x + b.r() * w, y + b.r() * h, w * (.15 + b.r() * .25), h * (.2 + b.r() * .3), .55)
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); b.flecks('rgba(20,20,20,.25)', w * h / 14, x, y, w, h, 1, 1); c.restore()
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
    const cover = (i: number, sheet?: HTMLImageElement) => {
      const [title, ground, ink, subject] = magazines[i], shot = sheet ? PORTRAIT[i] : undefined
      const x = (i % 8) * MAG_W, y = 456 + Math.floor(i / 8) * MAG_H, mx = x + MAG_W / 2
      c.save(); c.beginPath(); c.rect(x, y, MAG_W, MAG_H); c.clip()
      b.fill(ground, x, y, MAG_W, MAG_H)
      // A studio backdrop: lighter behind the head, darker toward the foot and the corners.
      b.blot('255,255,255', mx + 8, y + 86, 84, 78, .34)
      const foot = c.createLinearGradient(0, y + 90, 0, y + MAG_H)
      foot.addColorStop(0, 'rgba(20,14,10,0)'); foot.addColorStop(1, 'rgba(20,14,10,.34)')
      c.fillStyle = foot; c.fillRect(x, y + 90, MAG_W, MAG_H - 90)
      const dark = '#1d1b17'
      if (sheet && shot !== undefined) c.drawImage(sheet, (shot % 5) * MAG_W, Math.floor(shot / 5) * MAG_H, MAG_W, MAG_H, x, y, MAG_W, MAG_H)
      else if (subject === 'face' || subject === 'child') {
        // A cover portrait in the manner of a tinted studio photograph: shoulders, neck, hair, a lit and a shaded
        // cheek, eyes, brows, nose and mouth. Each cover varies the hair, the dress and the turn of the head.
        const kid = subject === 'child', turn = (i % 3 - 1) * 3, fy = y + (kid ? 100 : 96), fw = kid ? 20 : 19, fh = kid ? 22 : 25
        const dress = ['#f3eedd', '#2c6fa8', '#b3221a', '#e9c04a', '#3a8a6a', '#d9578a'][i % 6]
        c.fillStyle = dress; c.beginPath(); c.ellipse(mx, y + 176, 50, 38, 0, 0, 7); c.fill()
        b.blot('0,0,0', mx + 26, y + 168, 30, 30, .3)
        c.fillStyle = '#d7a583'; c.fillRect(mx - 8, fy + fh - 8, 16, 24)
        b.blot('90,50,30', mx + 3, fy + fh + 4, 12, 8, .5)
        // Hair behind the face: a bob, a perm of small curls, or cropped short.
        c.fillStyle = dark
        if (i % 3 === 0) { c.beginPath(); c.ellipse(mx, fy - 2, fw + 9, fh + 10, 0, 0, 7); c.fill(); c.fillRect(mx - fw - 9, fy, fw * 2 + 18, fh + 6) }
        else if (i % 3 === 1) for (let k = 0; k < 26; k++) { const a = Math.PI + k / 25 * Math.PI * 1.9 - .45 * Math.PI; c.beginPath(); c.arc(mx + Math.cos(a) * (fw + 5), fy - 3 + Math.sin(a) * (fh + 5), 8, 0, 7); c.fill() }
        else { c.beginPath(); c.ellipse(mx, fy - 5, fw + 4, fh + 2, 0, 0, 7); c.fill() }
        const face = c.createRadialGradient(mx - 6 + turn, fy - 6, 3, mx + turn, fy, fh + 6)
        face.addColorStop(0, '#f2cfae'); face.addColorStop(.6, '#e0b08c'); face.addColorStop(1, '#a9775a')
        c.fillStyle = face; c.beginPath(); c.ellipse(mx + turn * .3, fy, fw, fh, 0, 0, 7); c.fill()
        // Fringe, with a catch of light on the crown.
        c.fillStyle = dark; c.beginPath(); c.ellipse(mx + turn * .3 - 3, fy - fh + 6, fw + 1, 11, -.15, Math.PI, 0); c.fill()
        c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.beginPath(); c.arc(mx - 4, fy - fh + 2, fw - 4, 3.6, 4.6); c.stroke()
        for (const s of [-1, 1]) {
          const ex = mx + turn + s * 8, ey = fy - 2
          c.fillStyle = '#f4efe6'; c.beginPath(); c.ellipse(ex, ey, 4.2, 2.4, 0, 0, 7); c.fill()
          c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(ex + turn * .15, ey, 2.1, 0, 7); c.fill()
          c.strokeStyle = dark; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ex - 5, ey - 6); c.quadraticCurveTo(ex, ey - 8.5, ex + 5, ey - 6); c.stroke()
          b.blot('214,110,96', mx + turn + s * 11, fy + 8, 7, 5, .3)
        }
        c.strokeStyle = 'rgba(120,70,50,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx + turn, fy); c.lineTo(mx + turn + 2, fy + 8); c.lineTo(mx + turn - 1, fy + 9); c.stroke()
        c.fillStyle = kid ? '#b5554a' : '#b3221a'; c.beginPath(); c.ellipse(mx + turn, fy + 15, kid ? 5 : 6, 2.4, 0, 0, 7); c.fill()
        c.strokeStyle = '#f4efe6'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx + turn - 4, fy + 15); c.lineTo(mx + turn + 4, fy + 15); c.stroke()
      } else if (subject === 'fighter') {
        c.fillStyle = ink; c.beginPath(); c.arc(mx + 22, y + 70, 30, 0, 7); c.fill()
        c.strokeStyle = dark; c.lineWidth = 9; c.lineCap = 'round'
        c.beginPath(); c.moveTo(mx - 6, y + 96); c.lineTo(mx - 2, y + 130); c.lineTo(mx - 26, y + 160); c.moveTo(mx - 2, y + 130); c.lineTo(mx + 28, y + 150)
        c.moveTo(mx - 4, y + 104); c.lineTo(mx + 34, y + 92); c.moveTo(mx - 4, y + 104); c.lineTo(mx - 34, y + 116); c.stroke()
        c.fillStyle = dark; c.beginPath(); c.arc(mx - 8, y + 84, 10, 0, 7); c.fill()
      } else if (subject === 'car') {
        b.fill('#d8d4c4', x + 14, y + 112, 100, 20); b.fill('#d8d4c4', x + 36, y + 94, 52, 20); b.fill('#6f8794', x + 42, y + 98, 40, 14)
        c.fillStyle = dark; for (const wx of [x + 36, x + 92]) { c.beginPath(); c.arc(wx, y + 134, 10, 0, 7); c.fill() }
      } else if (subject === 'horse') {
        c.fillStyle = '#5a3a22'; c.beginPath(); c.ellipse(mx, y + 108, 36, 17, -.1, 0, 7); c.fill(); c.beginPath(); c.ellipse(mx + 38, y + 86, 9, 19, .7, 0, 7); c.fill()
        c.strokeStyle = '#5a3a22'; c.lineWidth = 5; for (const lx of [-26, -12, 16, 28]) { c.beginPath(); c.moveTo(mx + lx, y + 118); c.lineTo(mx + lx - 5, y + 148); c.stroke() }
        b.fill(ink, mx - 10, y + 84, 14, 12)
      } else {
        b.fill('#3a3632', x + 26, y + 80, 76, 60); b.fill('#9fb0b4', x + 34, y + 88, 46, 38); b.fill('#c9c2a8', x + 86, y + 92, 10, 6); b.fill('#c9c2a8', x + 86, y + 106, 10, 6)
      }
      // Title across the head, lines of contents down the side, the issue and the price at the foot.
      b.fill('rgba(0,0,0,.18)', x, y, MAG_W, 46)
      text(title, mx, y + 25, title.length > 3 ? 27 : 36, ink, BRUSH, 118)
      for (let k = 0; k < 3; k++) b.fill(ink, x + 8, y + 62 + k * 9, 22 + b.r() * 14, 3)
      text('\u7b2c' + (112 + i * 7) + '\u671f', x + 30, y + 162, 11, ink, BRUSH); text('$' + (3 + i % 4), x + 108, y + 160, 15, ink, GROTESQUE)
      // The coarse screen of cheap colour printing.
      for (let gy = y + 48; gy < y + MAG_H; gy += 3) for (let gx = x + (gy % 2); gx < x + MAG_W; gx += 3) if (b.r() < .5) b.fill('rgba(40,30,24,.1)', gx, gy, 1, 1)
      // Cover lines down one side in two inks, and a starred price.
      for (let k = 0; k < 4; k++) { b.fill(k % 2 ? '#fdf5dc' : ink, x + 6, y + 120 + k * 8, 26 + b.r() * 20, 4) }
      c.fillStyle = '#f0d43c'; c.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rad = k % 2 ? 9 : 14; c.lineTo(x + 108 + Math.cos(a) * rad, y + 66 + Math.sin(a) * rad) } c.fill()
      text('\u65b0', x + 108, y + 67, 13, '#b3221a')
      // Covers hung in the sun fade and curl.
      b.fill('rgba(236,230,210,' + (.1 + b.r() * .22) + ')', x, y, MAG_W, MAG_H)
      c.restore()
    }
    magazines.forEach((_, i) => cover(i))
    photographed = sheet => { c.textBaseline = 'middle'; c.textAlign = 'center'; for (const i of Object.keys(PORTRAIT)) cover(+i, sheet) }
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
  }, true)
  const sheet = new Image()
  sheet.onload = () => { photographed(sheet); map.needsUpdate = true }
  sheet.src = portraits
  return new T.MeshStandardMaterial({ map, roughness: .9 })
}
