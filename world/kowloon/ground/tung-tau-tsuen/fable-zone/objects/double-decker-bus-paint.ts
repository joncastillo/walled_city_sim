import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { streetReflection } from '../../../../../../materials/shop-reflection'
import { BRUSH, GROTESQUE, brush, cellOf, type UVOf } from './double-decker-bus-kit'

// The painted surfaces of the bus: the livery with its road dirt, the lettering atlas and the window glass.
// Heights the livery and the body share, in metres above the road.
export const H = { skirt: .34, joint: .98, sill1: 1.46, head1: 2.28, sill2: 2.98, head2: 3.76, cant: 4.02, roof: 4.4, top: 4.5 }
export const LENGTH = 9.6, HALF = 1.25
export const axles = [-2.6, 2.52]

const CREAM = '#e3d7ae', RED = '#a2281d'

// The livery lies along the side: u runs the length of the bus and v from the road to 4.5 m. The ends take a clean
// stretch of the same picture, and the roof takes its top band.
export const liveryUV: UVOf = (p, n) => [Math.abs(n.x) > .8 && Math.abs(p.x) > LENGTH / 2 - .2 ? .47 + p.z / LENGTH : p.x / LENGTH + .5, p.y / H.top]

// Cream above, red from the skirt to the lower deck sills, as the brief gives the Kowloon Motor Bus colours of the 1980s.
export function livery() {
  return new T.MeshPhysicalMaterial({ roughness: .5, metalness: .05, clearcoat: .35, clearcoatRoughness: .35,
    envMap: streetReflection(), envMapIntensity: .32, map: canvasMap(1024, 512, c => {
      const b = brush(c, 8821), X = (x: number) => (x / LENGTH + .5) * 1024, Y = (y: number) => 512 * (1 - y / H.top)
      b.fill(CREAM, 0, 0, 1024, 512)
      b.fill(RED, 0, Y(H.sill1), 1024, 512)
      // Panels repainted at different times differ a little in tone.
      for (let x = -4.8; x < 4.8; x += .64) {
        b.fill('rgba(' + (b.r() < .5 ? '255,244,214' : '70,52,30') + ',' + b.r() * .06 + ')', X(x), Y(H.sill2), X(x + .64) - X(x), Y(H.head1) - Y(H.sill2))
        b.fill('rgba(' + (b.r() < .5 ? '255,190,160' : '40,10,6') + ',' + b.r() * .09 + ')', X(x), Y(H.sill1), X(x + .64) - X(x), Y(H.skirt) - Y(H.sill1))
      }
      // Chalky, sun-worn paint, and the shadow line of the skirt joint.
      b.flecks('rgba(255,250,232,.05)', 2600, 0, 0, 1024, 512, 3, 3)
      b.flecks('rgba(74,60,40,.05)', 2600, 0, 0, 1024, 512, 3, 3)
      b.fill('rgba(30,8,5,.35)', 0, Y(H.joint) - 1, 1024, 2)
      // Panel joints at every pillar: a dark line with a catch of light beside it.
      for (let x = -4.52; x < 4.6; x += 1.28) { b.fill('rgba(40,28,18,.34)', X(x), Y(H.cant), 1, Y(H.skirt) - Y(H.cant)); b.fill('rgba(255,250,235,.16)', X(x) + 1, Y(H.cant), 1, Y(H.skirt) - Y(H.cant)) }
      // The roof: ribs under the skin and dust that rain has pushed about.
      for (let x = -4.48; x < 4.6; x += .64) b.fill('rgba(88,78,58,.2)', X(x), 0, 2, Y(H.cant))
      for (let i = 0; i < 70; i++) b.blot('92,84,66', b.r() * 1024, b.r() * Y(H.cant), 12 + b.r() * 40, 5 + b.r() * 8, .1)
      // Rain carries dirt down from the gutter, the sills and the advert frame.
      b.streaks('74,62,44', 240, 0, Y(H.cant), 1024, 30, .3)
      b.streaks('74,62,44', 300, 0, Y(H.sill2), 1024, 46, .34)
      b.streaks('74,62,44', 200, 0, Y(H.head1), 1024, 16, .25)
      b.streaks('34,20,14', 300, 0, Y(H.sill1), 1024, 50, .3)
      // Long scuffs along the lower panels where the bus has rubbed kerbside things.
      for (let i = 0; i < 46; i++) b.fill('rgba(236,214,190,' + (.08 + b.r() * .16) + ')', b.r() * 1024, Y(.5 + b.r() * .85), 20 + b.r() * 150, 1)
      // Road film thrown up from below, thickest behind each wheel, and soot round the engine at the back.
      const film = c.createLinearGradient(0, Y(1.5), 0, Y(.3))
      film.addColorStop(0, 'rgba(96,80,58,0)'); film.addColorStop(.55, 'rgba(96,80,58,.3)'); film.addColorStop(1, 'rgba(84,70,50,.82)')
      c.fillStyle = film; c.fillRect(0, Y(1.5), 1024, Y(.3) - Y(1.5))
      for (const x of axles) { b.blot('84,70,50', X(x + .75), Y(.6), 96, 62, .62); b.blot('84,70,50', X(x - .7), Y(.55), 50, 40, .4) }
      b.blot('24,20,18', X(4.3), Y(.8), 76, 72, .6)
      b.flecks('rgba(70,58,42,.2)', 900, 0, Y(1.15), 1024, Y(.3) - Y(1.15), 2, 2)
      // Chips to primer and rust along the skirt edge and the joint.
      b.flecks('rgba(96,44,20,.6)', 140, 0, Y(.46), 1024, 10, 3, 3)
      b.flecks('rgba(96,44,20,.45)', 50, 0, Y(H.joint) - 2, 1024, 5, 3, 2)
      b.streaks('110,52,22', 60, 0, Y(H.joint), 1024, 22, .4)
    }) })
}

// Cells of the lettering atlas, in pixels of a 1024 square.
export const cells = {
  advertA: cellOf(0, 0, 1024, 200), advertB: cellOf(0, 200, 1024, 200), blind: cellOf(0, 400, 640, 180), route: cellOf(0, 400, 160, 180),
  fleet: cellOf(646, 404, 180, 58), plateFront: cellOf(832, 400, 192, 52), plateRear: cellOf(832, 452, 192, 52),
  maker: cellOf(640, 470, 192, 60), legal: cellOf(0, 580, 1024, 56), enter: cellOf(0, 640, 192, 128), exit: cellOf(192, 640, 192, 128),
  smoking: cellOf(384, 640, 256, 128), fare: cellOf(640, 640, 384, 128), seats: cellOf(0, 776, 512, 110),
  emergency: cellOf(512, 768, 320, 128), disc: cellOf(832, 768, 128, 128), rear: cellOf(0, 896, 640, 128), lens: cellOf(644, 900, 120, 120), mirror: cellOf(772, 900, 88, 120),
}

// Everything written on the bus. The operator's name is the real one of the time. The route (1, to the Star Ferry) is
// from memory and not checked against a 1989 timetable. The adverts, their brands, the fleet number, the registration
// and the seating figures are all invented.
export function lettering() {
  const map = canvasMap(1024, 1024, c => {
    const b = brush(c, 5531)
    c.clearRect(0, 0, 1024, 1024)
    c.textBaseline = 'middle'; c.textAlign = 'center'
    const text = (words: string, x: number, y: number, size: number, color: string, face = BRUSH, weight = 700, fit?: number) => {
      c.fillStyle = color; c.font = weight + ' ' + size + 'px ' + face; c.fillText(words, x, y, fit)
    }
    // Side advert A, invented: Golden Phoenix peanut oil. Painted on a board 4.6 m by 0.6 m, so the drawing is
    // stretched along its length here.
    c.save(); c.scale(1024 / 1536, 1)
    b.fill('#e8c33c', 0, 0, 1536, 200); b.fill('#b3261c', 0, 0, 1536, 12); b.fill('#b3261c', 0, 188, 1536, 12)
    c.fillStyle = '#b3261c'; c.beginPath(); c.arc(120, 100, 70, 0, 7); c.fill()
    text('\u91d1', 120, 104, 96, '#f4dc7a')
    text('\u91d1\u9cf3\u724c\u7d14\u6b63\u82b1\u751f\u6cb9', 640, 86, 118, '#a51f17')
    text('GOLDEN PHOENIX  PURE PEANUT OIL', 640, 164, 34, '#3a2a14', GROTESQUE, 700)
    // A bottle of oil at the far end.
    b.fill('#7a5a12', 1260, 60, 70, 122); b.fill('#c9962a', 1266, 66, 58, 110); b.fill('#7a5a12', 1282, 28, 26, 36); b.fill('#b3261c', 1278, 18, 34, 14)
    b.fill('#f1e6c0', 1270, 100, 50, 50); text('\u91d1\u9cf3', 1295, 126, 22, '#a51f17')
    text('\u9999\u6ed1\u53ef\u53e3', 1440, 100, 44, '#a51f17')
    c.restore()
    // Side advert B, invented: Sea Swallow electric fans.
    c.save(); c.translate(0, 200); c.scale(1024 / 1536, 1)
    b.fill('#1f4f86', 0, 0, 1536, 200); b.fill('#e9e4d2', 0, 150, 1536, 4)
    c.strokeStyle = '#e9e4d2'; c.lineWidth = 5
    c.beginPath(); c.arc(130, 92, 66, 0, 7); c.stroke(); c.beginPath(); c.arc(130, 92, 12, 0, 7); c.stroke()
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(130 + Math.cos(i * 2.1) * 34, 92 + Math.sin(i * 2.1) * 34, 30, 15, i * 2.1 + .6, 0, 7); c.stroke() }
    text('\u6d77\u71d5\u724c\u96fb\u98a8\u6247', 620, 78, 112, '#f1ecda')
    text('SEA SWALLOW ELECTRIC FANS', 620, 176, 30, '#f1ecda', GROTESQUE, 700)
    text('\u6dbc\u98a8\u9001\u723d', 1180, 62, 54, '#f2c94a'); text('\u5bb6\u5bb6\u6b61\u8fce', 1180, 122, 54, '#f2c94a')
    c.beginPath(); c.ellipse(1410, 80, 80, 44, 0, 0, 7); c.stroke(); text('\u4fdd\u7528\u4e00\u5e74', 1410, 82, 32, '#f1ecda')
    c.restore()
    // Both boards have faded and taken dirt from their frames.
    b.flecks('rgba(240,234,214,.16)', 2400, 0, 0, 1024, 400, 6, 2)
    for (const y of [0, 200]) b.streaks('70,58,40', 150, 0, y, 1024, 60, .26)
    // The front blind: route number, then the destination in both languages. White on black linen.
    b.fill('#0d0d0c', 0, 400, 640, 180)
    b.fill('#3a3936', 158, 400, 4, 180)
    text('1', 80, 494, 150, '#ece8d8', GROTESQUE, 700)
    text('\u5c16\u6c99\u5480\u78bc\u982d', 400, 462, 92, '#ece8d8', BRUSH, 700, 450)
    text('STAR FERRY', 400, 544, 50, '#ece8d8', GROTESQUE, 700)
    b.flecks('rgba(0,0,0,.14)', 300, 0, 400, 640, 180, 9, 1)
    // Fleet number, in the gold transfer letters of the time, and the two plates: white in front, yellow behind.
    text('D386', 736, 434, 54, '#e9c768', GROTESQUE, 700)
    for (const [y, ground] of [[400, '#e9e7dd'], [452, '#dcae2a']] as const) {
      b.fill(ground, 832, y, 192, 52); c.strokeStyle = '#16130f'; c.lineWidth = 3; c.strokeRect(835, y + 3, 186, 46)
      text('BV 4192', 928, y + 28, 40, '#16130f', GROTESQUE, 700)
      b.flecks('rgba(70,56,36,.3)', 160, 832, y + 26, 192, 26, 4, 2)
    }
    // The maker's badge.
    b.fill('#1a1b1c', 640, 470, 192, 60); c.strokeStyle = '#c9c9c2'; c.lineWidth = 3; c.strokeRect(644, 474, 184, 52)
    text('LEYLAND', 736, 502, 34, '#d6d6cf', GROTESQUE, 700)
    // The owner's name as the law required it on the side.
    text('\u4e5d\u9f8d\u5df4\u58eb\uff08\u4e00\u4e5d\u4e09\u4e09\uff09\u6709\u9650\u516c\u53f8', 250, 608, 38, '#efe6c8', BRUSH, 700, 480)
    text('THE KOWLOON MOTOR BUS CO. (1933) LTD.', 760, 610, 25, '#efe6c8', GROTESQUE, 700, 500)
    // Door notices.
    const notice = (x: number, w: number, ground: string, top: string, foot: string, ink: string) => {
      b.fill(ground, x + 4, 644, w - 8, 120); c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(x + 9, 649, w - 18, 110)
      text(top, x + w / 2, 690, 54, ink, BRUSH, 700, w - 30); text(foot, x + w / 2, 740, 24, ink, GROTESQUE, 700, w - 30)
    }
    notice(0, 192, '#e9e4d0', '\u4e0a\u8eca', 'ENTRANCE', '#a2281d')
    notice(192, 192, '#e9e4d0', '\u843d\u8eca', 'EXIT', '#1f5a34')
    notice(384, 256, '#a2281d', '\u4e0d\u51c6\u5438\u7159', 'NO SMOKING', '#f1ead2')
    notice(640, 384, '#e9e4d0', '\u8acb\u5099\u8f14\u5e63\u3000\u4e0d\u8a2d\u627e\u8d16', 'EXACT FARE PLEASE  NO CHANGE GIVEN', '#16130f')
    // Seating figures (invented), the emergency exit and the licence disc.
    text('\u4e0a\u5c64\u5ea7\u4f4d 45\u3000\u4e0b\u5c64\u5ea7\u4f4d 31\u3000\u4f01\u4f4d 24', 256, 812, 34, '#efe6c8', BRUSH, 700, 490)
    text('UPPER DECK 45   LOWER DECK 31   STANDING 24', 256, 860, 20, '#efe6c8', GROTESQUE, 700, 490)
    b.fill('#e9e4d0', 516, 772, 312, 120); text('\u7dca\u6025\u51fa\u53e3', 672, 812, 56, '#a2281d', BRUSH, 700, 290); text('EMERGENCY EXIT', 672, 864, 28, '#a2281d', GROTESQUE, 700)
    c.fillStyle = '#d7d2bc'; c.beginPath(); c.arc(896, 832, 56, 0, 7); c.fill(); c.fillStyle = '#3f7a56'; c.beginPath(); c.arc(896, 832, 46, 0, 7); c.fill()
    text('1989', 896, 824, 30, '#f1ead2', GROTESQUE, 700); text('LICENCE', 896, 852, 14, '#f1ead2', GROTESQUE, 700)
    // The board across the back, invented: Tai Fong tea house.
    b.fill('#7c1f18', 0, 896, 640, 128); b.fill('#e8c33c', 0, 900, 640, 4); b.fill('#e8c33c', 0, 1016, 640, 4)
    text('\u5927\u65b9\u8336\u6a13', 210, 952, 84, '#f2d77c'); text('\u65e9\u8336\u3000\u665a\u98ef\u3000\u7b75\u5e2d', 500, 938, 30, '#f2d77c')
    text('TAI FONG TEA HOUSE', 500, 990, 22, '#f2d77c', GROTESQUE, 700)
    b.streaks('40,30,20', 90, 0, 896, 640, 50, .3)
    // A headlamp lens seen square on: bright reflector behind, the bulb shield, upright flutes and road film.
    const lamp = c.createRadialGradient(704, 952, 4, 704, 960, 64)
    lamp.addColorStop(0, '#fbf8ea'); lamp.addColorStop(.35, '#e2dfcd'); lamp.addColorStop(.8, '#b9b6a5'); lamp.addColorStop(1, '#85837a')
    c.fillStyle = lamp; c.fillRect(640, 896, 128, 128)
    for (let i = 0; i < 21; i++) { b.fill('rgba(255,255,250,.3)', 644 + i * 6, 896, 2, 128); b.fill('rgba(70,68,58,.22)', 647 + i * 6, 896, 1.5, 128) }
    for (const y of [936, 984]) { b.fill('rgba(70,68,58,.2)', 640, y, 128, 1.5); b.fill('rgba(255,255,250,.22)', 640, y + 2, 128, 1.5) }
    c.fillStyle = '#77756b'; c.beginPath(); c.arc(704, 960, 11, 0, 7); c.fill()
    c.fillStyle = '#d9d7ca'; c.beginPath(); c.arc(701, 957, 5, 0, 7); c.fill()
    b.flecks('rgba(96,84,60,.2)', 260, 640, 960, 128, 64, 3, 2); b.streaks('96,84,60', 14, 640, 900, 128, 80, .2)
    // A mirror glass: sky over a dull street, as it would show from the pavement, with dust in from the edges.
    const seen = c.createLinearGradient(0, 896, 0, 1024)
    seen.addColorStop(0, '#c9d2d2'); seen.addColorStop(.38, '#aab0ab'); seen.addColorStop(.45, '#85837a'); seen.addColorStop(.8, '#6b685f'); seen.addColorStop(1, '#55524b')
    c.fillStyle = seen; c.fillRect(768, 896, 96, 128)
    for (let i = 0; i < 7; i++) b.fill('rgba(' + (b.r() < .5 ? '52,48,42' : '150,140,120') + ',.3)', 770 + b.r() * 80, 934 + b.r() * 24, 6 + b.r() * 16, 20 + b.r() * 40)
    c.strokeStyle = 'rgba(120,112,92,.5)'; c.lineWidth = 7; c.strokeRect(772, 900, 88, 120)
    b.flecks('rgba(170,160,136,.22)', 500, 768, 896, 96, 128, 1, 1)
  })
  // Cut out, not blended: the transfers sit on the paint and the blinds sit behind glass.
  return new T.MeshStandardMaterial({ map, alphaTest: .45, roughness: .6 })
}

// Window glass: clear in the middle, a film of dust thickening toward the sill, dried runs and wiped smears.
export function glazing() {
  const map = canvasMap(256, 256, c => {
    const b = brush(c, 911)
    c.clearRect(0, 0, 256, 256)
    b.fill('rgba(118,132,126,.3)', 0, 0, 256, 256)
    const dust = c.createLinearGradient(0, 120, 0, 256)
    dust.addColorStop(0, 'rgba(150,140,115,0)'); dust.addColorStop(1, 'rgba(150,140,115,.5)')
    c.fillStyle = dust; c.fillRect(0, 120, 256, 136)
    b.streaks('170,162,140', 60, 0, 0, 256, 200, .22)
    b.flecks('rgba(180,172,150,.22)', 500, 0, 0, 256, 256, 3, 3)
    for (let i = 0; i < 9; i++) b.blot('190,186,170', b.r() * 256, b.r() * 256, 30 + b.r() * 40, 8 + b.r() * 14, .1)
  })
  const m = new T.MeshStandardMaterial({ map, color: '#8fa39b', transparent: true, depthWrite: false, roughness: .06, metalness: .3,
    envMap: streetReflection(), envMapIntensity: 1.6, side: T.DoubleSide })
  m.userData.order = 2
  return m
}
