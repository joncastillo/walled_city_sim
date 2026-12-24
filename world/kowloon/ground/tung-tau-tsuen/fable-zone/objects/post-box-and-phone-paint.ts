import * as T from 'three'
import type { Rect } from './lot-5-kit'
import { BRUSH, brush, chips, letteredMap, mottle, runs, specks, type Ctx } from './lot-5-paint'

// The one painted map of the pillar box and the telephone kiosk. Nothing here is a photograph: both are painted
// from general memory of the types (a British-cast pillar box of the present reign, a Hong Kong Telephone coin
// telephone under a half-hood) and every notice, sticker and number is invented unless a comment says otherwise.
export const POST = {
  red: [0, 0, 384, 384] as Rect,
  door: [384, 0, 384, 512] as Rect,
  orange: [768, 0, 256, 256] as Rect,
  steel: [768, 256, 256, 256] as Rect,
  lining: [768, 512, 256, 256] as Rect,
  black: [0, 384, 128, 128] as Rect,
  keys: [128, 384, 128, 128] as Rect,
  tablet: [256, 384, 128, 128] as Rect,
  plate: [0, 512, 384, 192] as Rect,
  sign: [0, 704, 384, 128] as Rect,
  stickers: [0, 832, 384, 192] as Rect,
  phone: [384, 512, 256, 512] as Rect,
  book: [640, 512, 128, 256] as Rect,
  plastic: [640, 768, 128, 128] as Rect,
  concrete: [640, 896, 128, 128] as Rect,
  rust: [768, 768, 256, 128] as Rect,
  galv: [768, 896, 256, 128] as Rect,
}

const fill = (c: Ctx, [x, y, w, h]: Rect, colour: string) => { c.fillStyle = colour; c.fillRect(x, y, w, h) }
const inside = (c: Ctx, [x, y, w, h]: Rect, draw: () => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(); c.restore() }
const seed = (s: number) => () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
const RED = '#a51d17'

// Post Office red many coats deep: chalked by the sun, flaked back to an older darker coat, to grey primer and in
// places to brown iron, with dirt run down from the cap.
function weatherRed(c: Ctx, r: Rect, s: number, flakes: number, tall = 1.25) {
  mottle(c, r, s, 12, 18, 5, .15)
  const rnd = seed(s + 1), [x, y, w, h] = r
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
  // Each flake is three nested ragged blots: older red, primer, iron. Most stop at the first or second.
  for (let i = 0; i < flakes; i++) {
    const px = x + rnd() * w, py = y + (i % 3 ? rnd() : 1 - rnd() * rnd() * .5) * h, size = 3 + rnd() * rnd() * 22, deep = rnd()
    const layers = ['#7c1612', '#6f6a64', '#3f2618'], rims = ['#b9342a', '#7c1612', '#6f6a64']
    for (let k = 0; k < 3; k++) {
      if (k > 0 && deep < .35 * k + .1) break
      const reach = size * (1 - k * .32), lobes = 7 + Math.floor(rnd() * 5), turn = rnd() * 6
      for (const [grow, colour] of [[1.2, rims[k]], [0, layers[k]]] as const) {
        c.fillStyle = colour; c.beginPath()
        for (let j = 0; j <= lobes; j++) { const a = turn + j / lobes * Math.PI * 2, rr = (reach + grow) * (.5 + ((j * 5 + i * 3 + k) % 7) * .09); c.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr * tall) }
        c.closePath(); c.fill()
      }
    }
  }
  c.restore()
  runs(c, r, s + 2, 22, 'rgba(40,26,18,.4)', h * .5, 6)
  specks(c, r, s + 3, 260, ['rgba(40,14,10,.45)', 'rgba(226,150,130,.3)', 'rgba(30,30,28,.4)'], .4, 1.8)
}

// St Edward's crown, simply drawn, to be read as a casting: light on the upper left edge, shade on the lower right.
function crown(c: Ctx, x: number, y: number, s: number) {
  c.beginPath()
  c.moveTo(x - s, y + s * .55); c.lineTo(x + s, y + s * .55); c.lineTo(x + s * .92, y + s * .25); c.lineTo(x - s * .92, y + s * .25); c.closePath()
  c.moveTo(x - s * .9, y + s * .2)
  c.bezierCurveTo(x - s * 1.25, y - s * .7, x - s * .25, y - s * .8, x - s * .08, y - s * .3)
  c.lineTo(x + s * .08, y - s * .3)
  c.bezierCurveTo(x + s * .25, y - s * .8, x + s * 1.25, y - s * .7, x + s * .9, y + s * .2)
  c.closePath()
  c.fill()
  c.beginPath(); c.arc(x, y - s * .55, s * .14, 0, 7); c.fill()
  c.fillRect(x - s * .04, y - s * .98, s * .08, s * .34); c.fillRect(x - s * .16, y - s * .88, s * .32, s * .08)
}

// Raised work on a casting: the same drawing three times, shade below right, light above left, then the body.
function cast(c: Ctx, draw: () => void) {
  for (const [dx, dy, colour] of [[2, 2.5, 'rgba(50,6,4,.75)'], [-1.2, -1.5, 'rgba(238,120,104,.6)'], [0, 0, '#b3241c']] as const) {
    c.save(); c.translate(dx, dy); c.fillStyle = colour; c.strokeStyle = colour; draw(); c.restore()
  }
}

// The door picture's own page: 384 wide and TALL high, and where the plate frame is on it (x, y, w, h).
export const TALL = 788, FRAME = [92, 112, 200, 100]

// The front of the box from under the posting slot to the plinth: the words, the plate frame, the royal cypher of
// the present Queen (E II R under the crown, as on boxes cast after 1952), the door's seam and its lock.
function door(c: Ctx) {
  const r = POST.door
  fill(c, r, RED)
  inside(c, r, () => {
    // The picture is 384 x 512 but the door is twice as tall as it is wide: draw on a taller page and squash it.
    c.scale(1, 512 / TALL)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    cast(c, () => { c.font = '900 40px Georgia, "Times New Roman", serif'; c.fillText('POST  OFFICE', 192, 44) })
    // The frame that holds the collection plate.
    cast(c, () => { c.lineWidth = 7; c.strokeRect(FRAME[0], FRAME[1], FRAME[2], FRAME[3]) })
    cast(c, () => crown(c, 192, 356, 46))
    cast(c, () => { c.font = '900 70px Georgia, "Times New Roman", serif'; c.fillText('E', 104, 462); c.fillText('R', 282, 462); c.font = '900 44px Georgia, "Times New Roman", serif'; c.fillText('II', 192, 464) })
    // The door seam: a dark gap all round, lighter on its lower lip.
    c.strokeStyle = 'rgba(30,4,2,.9)'; c.lineWidth = 3.5; c.strokeRect(14, 84, 356, TALL - 100)
    c.strokeStyle = 'rgba(230,110,96,.4)'; c.lineWidth = 1.5; c.strokeRect(17, 87, 350, TALL - 106)
    // Lock: a brass escutcheon worn bright round the keyhole.
    c.fillStyle = '#5d4a22'; c.beginPath(); c.ellipse(46, 420, 11, 15, 0, 0, 7); c.fill()
    c.fillStyle = '#b79a4a'; c.beginPath(); c.ellipse(46, 420, 8, 12, 0, 0, 7); c.fill()
    c.fillStyle = '#120d08'; c.beginPath(); c.arc(46, 416, 3.2, 0, 7); c.fill(); c.fillRect(44.4, 416, 3.2, 10)
  })
  weatherRed(c, r, 211, 40, .8)
  // Hands and bags have polished the paint round the lock; shoes and dogs have had the foot.
  inside(c, r, () => { const foot = c.createLinearGradient(0, 420, 0, 512); foot.addColorStop(0, 'rgba(46,36,28,0)'); foot.addColorStop(1, 'rgba(46,36,28,.6)'); c.fillStyle = foot; c.fillRect(0, 420, 384, 92) })
}

// The white enamel collection plate, and the loose number tablet that says which collection is next.
function plate(c: Ctx) {
  const r = POST.plate, t = POST.tablet
  fill(c, r, '#e8e4d6')
  inside(c, r, () => {
    c.fillStyle = '#1b1a18'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 26px ' + BRUSH; c.fillText('收信時間', 100, 30)
    c.font = '900 17px Arial, sans-serif'; c.fillText('COLLECTIONS', 262, 30)
    c.fillRect(14, 50, 356, 2.5)
    c.font = '700 15px ' + BRUSH; c.textAlign = 'left'
    // Hours are invented.
    c.fillText('星期一至五', 18, 76); c.fillText('星期六', 18, 108); c.fillText('星期日及公眾假期', 18, 140)
    c.font = '700 13px Arial, sans-serif'
    c.fillText('MON - FRI', 150, 76); c.fillText('SATURDAY', 150, 108); c.fillText('SUN & HOLIDAYS', 150, 140)
    c.font = '900 14px Arial, sans-serif'; c.textAlign = 'right'
    c.fillText('9.30   1.15   5.45', 368, 76); c.fillText('9.30   1.15', 368, 108); c.fillText('10.00', 368, 140)
    c.textAlign = 'center'; c.font = '700 11px Arial, sans-serif'; c.fillText('LETTERS ONLY  ·  只限信件  ·  GENERAL POST OFFICE, HONG KONG', 192, 172)
  })
  mottle(c, r, 221, 8, 10, 4, .3)
  chips(c, r, 223, 12, '#1d1b19', '#f3f0e6', 9)
  runs(c, r, 225, 9, 'rgba(120,70,36,.4)', 120, 6)
  fill(c, t, '#e8e4d6')
  inside(c, t, () => { c.fillStyle = '#1b1a18'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 84px Arial, sans-serif'; c.fillText('2', 64, 70); c.font = '700 13px Arial, sans-serif'; c.fillText('NEXT · 下次', 64, 16) })
  mottle(c, t, 227, 8, 10, 4, .3)
  chips(c, t, 229, 5, '#1d1b19', '#f3f0e6', 7)
}

function plain(c: Ctx) {
  // The tarred plinth, a black plastic, and the pavement's concrete.
  fill(c, POST.black, '#1f1e1c'); mottle(c, POST.black, 231, 12, 12, 5)
  specks(c, POST.black, 233, 160, ['rgba(120,110,96,.35)', 'rgba(90,50,30,.4)'], .5, 3)
  inside(c, POST.black, () => { const g = c.createLinearGradient(0, 60, 0, 128); g.addColorStop(0, 'rgba(120,108,90,0)'); g.addColorStop(1, 'rgba(120,108,90,.45)'); c.fillStyle = g; c.fillRect(0, 60, 128, 68) })
  // The telephone's keys: twelve steel buttons with engraved figures filled black.
  fill(c, POST.keys, '#b4b8b8'); mottle(c, POST.keys, 249, 10, 6, 10)
  inside(c, POST.keys, () => {
    c.fillStyle = '#161616'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 20px Arial, sans-serif'
    ;[...'123456789*0#'].forEach((key, i) => { c.fillText(key, (i % 3 + .5) * 128 / 3, (Math.floor(i / 3) + .55) * 32); c.strokeStyle = 'rgba(40,42,44,.5)'; c.strokeRect(i % 3 * 128 / 3 + 1.5, Math.floor(i / 3) * 32 + 1.5, 128 / 3 - 3, 29) })
  })
  fill(c, POST.plastic, '#171716'); mottle(c, POST.plastic, 235, 7, 6, 6)
  specks(c, POST.plastic, 237, 60, ['rgba(150,150,146,.2)'], .5, 4)
  fill(c, POST.concrete, '#8d8a80'); mottle(c, POST.concrete, 239, 22, 14, 5)
  specks(c, POST.concrete, 241, 180, ['rgba(60,58,52,.4)', 'rgba(190,186,172,.4)'], .5, 2.4)
  fill(c, POST.rust, '#6b3f26'); mottle(c, POST.rust, 243, 30, 26, 6, .5)
  specks(c, POST.rust, 245, 300, ['rgba(40,22,12,.5)', 'rgba(170,96,44,.5)'], .5, 3)
  fill(c, POST.galv, '#a3a7a6'); mottle(c, POST.galv, 247, 12, 10, 8)
  // The armoured cord's turns show as fine rings across this swatch.
  inside(c, POST.galv, () => { for (let px = 0; px < 256; px += 4) { c.fillStyle = 'rgba(30,32,34,.4)'; c.fillRect(px, 0, 1.4, 128); c.fillStyle = 'rgba(240,244,244,.3)'; c.fillRect(px + 2, 0, 1, 128) } })
}

// The hood's orange glass fibre, faded and scratched, and the kiosk's grey hammer-finish steel.
function kioskSkins(c: Ctx) {
  const o = POST.orange, s = POST.steel, l = POST.lining, rnd = seed(251)
  fill(c, o, '#e0701e'); mottle(c, o, 253, 9, 16, 4, .2)
  inside(c, o, () => {
    for (let i = 0; i < 70; i++) { c.strokeStyle = rnd() < .6 ? 'rgba(250,214,170,.3)' : 'rgba(70,36,14,.3)'; c.lineWidth = .6 + rnd(); const px = rnd() * 256, py = rnd() * 256; c.beginPath(); c.moveTo(px, py); c.lineTo(px + (rnd() - .5) * 70, py + (rnd() - .5) * 30); c.stroke() }
  })
  runs(c, o, 255, 18, 'rgba(60,44,30,.32)', 200, 8)
  specks(c, o, 257, 90, ['rgba(60,40,24,.4)', 'rgba(250,220,190,.3)'], .5, 3)
  fill(c, s, '#8b9092'); mottle(c, s, 259, 16, 9, 12)
  specks(c, s, 261, 900, ['rgba(214,220,222,.16)', 'rgba(60,64,68,.18)'], 1, 3.2)
  chips(c, s, 263, 12, '#5a4030', '#a9aeb0', 6)
  runs(c, s, 265, 10, 'rgba(110,70,40,.3)', 150, 5)
  // The lining: grey board punched with rows of small holes, dirty where heads and shoulders lean.
  fill(c, l, '#b9b7ac'); mottle(c, l, 267, 10, 14, 4, .2)
  inside(c, l, () => {
    for (let py = 6; py < 256; py += 9) for (let px = 6 + (py / 9 % 2) * 4.5; px < 256; px += 9) { c.fillStyle = 'rgba(28,26,22,.8)'; c.beginPath(); c.arc(px, py, 1.7, 0, 7); c.fill(); c.fillStyle = 'rgba(240,238,228,.35)'; c.beginPath(); c.arc(px + .6, py + 1.9, 1.2, 0, 7); c.fill() }
    const grime = c.createRadialGradient(128, 150, 20, 128, 150, 150); grime.addColorStop(0, 'rgba(70,58,44,.42)'); grime.addColorStop(1, 'rgba(70,58,44,0)')
    c.fillStyle = grime; c.fillRect(0, 0, 256, 256)
    // Numbers scratched and pencilled by callers. Invented.
    c.strokeStyle = 'rgba(40,40,60,.6)'; c.fillStyle = 'rgba(40,40,60,.6)'; c.font = 'italic 13px Georgia, serif'
    c.save(); c.translate(30, 204); c.rotate(-.12); c.fillText('3-817 204', 0, 0); c.restore()
    c.save(); c.translate(150, 60); c.rotate(.08); c.fillText('阿明 3-296 551', 0, 0); c.restore()
  })
}

// The face of the coin telephone: maker's strip, coin slot and instructions, and below the keys the returned-coin
// flap. The keys themselves are separate pieces in front of this picture; their place is left as a dark well.
function phoneFace(c: Ctx) {
  const r = POST.phone
  fill(c, r, '#7f8587')
  mottle(c, r, 271, 14, 8, 12)
  specks(c, r, 273, 700, ['rgba(214,220,222,.16)', 'rgba(60,64,68,.18)'], 1, 3)
  inside(c, r, () => {
    c.textAlign = 'center'; c.textBaseline = 'middle'
    // The company's strip (Hong Kong Telephone was the colony's telephone company; the strip's layout is invented).
    c.fillStyle = '#d96a1c'; c.fillRect(12, 12, 232, 46)
    c.fillStyle = '#f4efe2'; c.font = '700 20px ' + BRUSH; c.fillText('香港電話有限公司', 128, 28)
    c.font = '700 10px Arial, sans-serif'; c.fillText('HONG KONG TELEPHONE CO. LTD.', 128, 47)
    // Coin slot in a steel plate, top right, and the instruction card under a clouded window.
    c.fillStyle = '#b9bdbd'; c.fillRect(170, 70, 72, 60); c.strokeStyle = '#4b4f50'; c.lineWidth = 2; c.strokeRect(170, 70, 72, 60)
    c.fillStyle = '#0c0c0c'; c.fillRect(200, 80, 6, 30)
    c.fillStyle = '#23211f'; c.font = '900 11px Arial, sans-serif'; c.fillText('$1', 185, 96); c.font = '700 8px Arial, sans-serif'; c.fillText('投幣 COINS', 206, 121)
    c.fillStyle = '#e4dfcc'; c.fillRect(14, 70, 146, 104)
    c.fillStyle = '#23211f'; c.font = '700 12px ' + BRUSH; c.fillText('使用方法', 87, 82)
    c.font = '700 7.5px Arial, sans-serif'
    ;['1 拿起聽筒 LIFT HANDSET', '2 投入一元 INSERT $1', '3 聽到訊號後撥號', '   DIAL ON TONE', '本地電話每次一元', 'LOCAL CALLS $1'].forEach((line, i) => c.fillText(line, 87, 97 + i * 11.5))
    c.fillStyle = '#b3261c'; c.font = '900 13px Arial, sans-serif'; c.fillText('999', 40, 166); c.font = '700 7.5px Arial, sans-serif'; c.fillText('緊急 EMERGENCY · 免費 FREE', 104, 166)
    c.fillStyle = 'rgba(210,214,210,.2)'; c.fillRect(14, 70, 146, 104)
    // The well the keys stand in.
    c.fillStyle = '#2a2c2d'; c.fillRect(56, 196, 144, 176)
    c.strokeStyle = '#b9bdbd'; c.lineWidth = 3; c.strokeRect(56, 196, 144, 176)
    // The number card (the kiosk's own number, invented).
    c.fillStyle = '#e4dfcc'; c.fillRect(70, 386, 116, 26)
    c.fillStyle = '#23211f'; c.font = '900 14px Arial, sans-serif'; c.fillText('3-270 4418', 128, 400)
    // Returned coins: a flap in a pressed surround.
    c.fillStyle = '#5d6263'; c.fillRect(168, 426, 70, 66); c.fillStyle = '#101010'; c.fillRect(176, 434, 54, 50)
    c.fillStyle = '#9da2a2'; c.fillRect(176, 434, 54, 22)
    c.fillStyle = '#23211f'; c.font = '700 8px Arial, sans-serif'; c.fillText('退幣 RETURNED COINS', 110, 472)
  })
  chips(c, r, 275, 10, '#4b3a2e', '#a9aeb0', 6)
  runs(c, r, 277, 8, 'rgba(50,40,30,.3)', 180, 6)
}

function signs(c: Ctx) {
  const s = POST.sign, k = POST.stickers, b = POST.book
  // The sign on the hood: white on the company's blue. A handset drawn as two pads and a bar.
  fill(c, s, '#1d4f8f')
  inside(c, s, () => {
    c.fillStyle = '#f1ede0'
    c.save(); c.translate(56, 64); c.rotate(-.6); c.fillRect(-34, -8, 68, 16); c.beginPath(); c.ellipse(-30, 6, 15, 18, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(30, 6, 15, 18, 0, 0, 7); c.fill(); c.restore()
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 26px Arial, sans-serif'; c.fillText('TELEPHONE', 244, 96)
  })
  brush(c, '電話', s[0] + 244, s[1] + 44, 62, '#f1ede0', false, 1.3, 3)
  mottle(c, s, 281, 10, 12, 4)
  chips(c, s, 283, 12, '#c9c5b8', '#2f66ad', 7)
  runs(c, s, 285, 10, 'rgba(30,30,30,.3)', 100, 6)
  // Three stickers. Every name and number is invented.
  const sheets: [string, string, string[], string][] = [['#e7de52', '#1b1a18', ['開鎖', '配匙'], '3-640 771'], ['#ece6d6', '#b3261c', ['搬屋', '吊機'], '3-881 362'], ['#cfe0ea', '#1e3f7a', ['的士', '電召'], '3-554 090']]
  sheets.forEach(([paper, ink, lines, phone], i) => {
    const r: Rect = [k[0] + i * 128, k[1], 128, 192]
    fill(c, r, paper)
    lines.forEach((line, j) => brush(c, line, r[0] + 64, r[1] + 44 + j * 56, 46, ink, false, 1.08, 31 + i + j))
    inside(c, r, () => { c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 20px Arial, sans-serif'; c.fillText(phone, 64, 164) })
    mottle(c, r, 287 + i, 10, 14, 4, .3)
    chips(c, r, 291 + i, 6, i === 1 ? '#e0701e' : '#8b9092', '#f4f0e4', 12)
  })
  // The directory's cover: the Kowloon volume, thumbed grey. The cover's layout is invented.
  fill(c, b, '#d9c25a')
  inside(c, b, () => {
    c.fillStyle = '#1b1a18'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 13px Arial, sans-serif'; c.fillText('TELEPHONE', 64, 150); c.fillText('DIRECTORY', 64, 166)
    c.font = '900 22px Arial, sans-serif'; c.fillText('1989', 64, 200)
    c.font = '700 10px Arial, sans-serif'; c.fillText('KOWLOON', 64, 226)
    c.fillStyle = '#b3261c'; c.fillRect(14, 238, 100, 5)
  })
  brush(c, '電話號碼簿', b[0] + 64, b[1] + 40, 23, '#1b1a18', false, 1.02, 41)
  brush(c, '九龍', b[0] + 64, b[1] + 92, 40, '#b3261c', false, 1.2, 43)
  mottle(c, b, 295, 12, 18, 4, .3)
  specks(c, b, 297, 30, ['rgba(60,50,36,.35)'], 2, 9)
}

function paintAll(c: Ctx) {
  c.fillStyle = '#808080'; c.fillRect(0, 0, 1024, 1024)
  fill(c, POST.red, RED); weatherRed(c, POST.red, 201, 60)
  door(c); plate(c); plain(c); kioskSkins(c); phoneFace(c); signs(c)
}

let made: T.MeshStandardMaterial | undefined
// One material for both things. Both faces are drawn so thin sheet parts need no second skin.
export function postFinish() {
  if (made) return made
  const map = letteredMap(1024, paintAll)
  made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness: .55, metalness: .1, vertexColors: true, side: T.DoubleSide })
  made.name = 'post-phone'
  return made
}
