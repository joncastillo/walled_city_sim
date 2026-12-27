import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { streetReflection } from '../../../../../../materials/shop-reflection'
import { BRUSH, GROTESQUE, brush, cellOf, type UVOf } from './double-decker-bus-kit'
import { SIDE_V, SPAN } from './red-taxi-shell'

// The taxi's painted surfaces. The urban taxi colours are the real ones: red below the windows, silver above.
const RED = '#b4211a', SILVER = '#a4a8aa'
// The picture has three parts: the lower five eighths is the side as it is seen from the pavement, laid along the
// outline of the car (7.2 m to the width, 1.6 m to the height); above it are two patches seen from overhead, red
// for the bonnet and boot and silver for the roof.
export const sideUV: UVOf = p => [p.x / SPAN + .5, p.y * SIDE_V]
export const silverTop: UVOf = p => [.52 + (p.z + .7) / 1.4 * .46, .64 + (p.x + .5) / 1.6 * .34]

export function coachwork() {
  return new T.MeshPhysicalMaterial({ roughness: .36, metalness: .1, clearcoat: .6, clearcoatRoughness: .25,
    envMap: streetReflection(), envMapIntensity: .5, map: canvasMap(1024, 512, c => {
      const b = brush(c, 6417), X = (x: number) => (x / SPAN + .5) * 1024, Y = (y: number) => 512 - y / 1.6 * 320
      b.fill(SILVER, 0, 0, 1024, 512)
      b.fill(RED, 0, Y(.95), 1024, 512)
      b.fill(RED, 0, 0, 512, 192)
      // Sun-chalked paint on the flat lids and the roof, water marks, and dust the rain has pooled.
      for (let i = 0; i < 26; i++) b.blot('226,150,130', b.r() * 512, b.r() * 192, 30 + b.r() * 70, 20 + b.r() * 50, .09)
      for (let i = 0; i < 20; i++) b.blot('236,238,236', 512 + b.r() * 512, b.r() * 192, 30 + b.r() * 60, 20 + b.r() * 40, .12)
      for (let i = 0; i < 90; i++) { const x = b.r() * 1024, y = b.r() * 186, w = 3 + b.r() * 7; c.strokeStyle = 'rgba(70,62,50,.16)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, w, w * .7, 0, 0, 7); c.stroke() }
      b.flecks('rgba(80,70,56,.1)', 1800, 0, 0, 1024, 192, 2, 2)
      b.flecks('rgba(255,244,230,.07)', 1500, 0, 192, 1024, 320, 3, 2)
      // Rain runs from the waist moulding and the door handles.
      b.streaks('60,30,22', 110, 0, Y(.93), 1024, 50, .05)
      b.streaks('70,62,50', 120, 0, Y(1.36), 1024, 40, .2)
      // Road film: heaviest along the sills and behind each wheel, and scrapes at the four corners where taxis touch.
      const film = c.createLinearGradient(0, Y(.72), 0, Y(.22))
      film.addColorStop(0, 'rgba(98,84,62,0)'); film.addColorStop(.6, 'rgba(98,84,62,.28)'); film.addColorStop(1, 'rgba(86,72,52,.8)')
      c.fillStyle = film; c.fillRect(0, Y(.72), 1024, Y(.22) - Y(.72))
      for (const x of [-1.36, 1.38]) b.blot('86,72,52', X(x + .52), Y(.42), 60, 42, .6)
      b.flecks('rgba(78,64,46,.3)', 700, 0, Y(.6), 1024, Y(.22) - Y(.6), 2, 2)
      for (const x of [-2.6, -2.45, 2.5, 2.62]) for (let i = 0; i < 9; i++)
        b.fill('rgba(' + (b.r() < .5 ? '226,216,200' : '40,30,26') + ',' + (.2 + b.r() * .3) + ')', X(x) - 20 + b.r() * 40, Y(.42 + b.r() * .34), 10 + b.r() * 36, 1 + b.r())
      for (let i = 0; i < 30; i++) b.fill('rgba(236,214,196,' + (.06 + b.r() * .12) + ')', b.r() * 1024, Y(.35 + b.r() * .5), 14 + b.r() * 80, 1)
      b.flecks('rgba(92,42,20,.6)', 90, 0, Y(.3), 1024, 8, 3, 2)
    }) })
}

// The taxi's own glass. From the pavement a car's windows read dark, because the cabin is far dimmer than the street:
// the glass is tinted enough to put the seats and the driver in shade, clearer in a band through the middle, with
// the sky's glare along the top, wiper-swept dust and a dirty foot.
export function carGlass() {
  const map = canvasMap(256, 256, c => {
    const b = brush(c, 2713)
    c.clearRect(0, 0, 256, 256)
    const tint = c.createLinearGradient(0, 0, 0, 256)
    tint.addColorStop(0, 'rgba(168,186,190,.62)'); tint.addColorStop(.22, 'rgba(70,84,84,.5)'); tint.addColorStop(.7, 'rgba(48,58,56,.46)'); tint.addColorStop(1, 'rgba(96,90,72,.66)')
    c.fillStyle = tint; c.fillRect(0, 0, 256, 256)
    // Fine dust only: the picture is stretched over a whole pane, so anything coarse would read as blobs.
    c.fillStyle = 'rgba(190,184,164,.16)'
    for (let i = 0; i < 1500; i++) c.fillRect(b.r() * 256, b.r() * 256, 1, 1)
    c.fillStyle = 'rgba(150,138,110,.22)'
    for (let i = 0; i < 700; i++) c.fillRect(b.r() * 256, 256 - b.r() ** 2 * 60, 1, 1)
  })
  const m = new T.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: .05, metalness: .2, clearcoat: 1, clearcoatRoughness: .04,
    envMap: streetReflection(), envMapIntensity: 1.9, side: T.DoubleSide })
  m.userData.order = 2
  return m
}

export const cells = {
  sign: cellOf(0, 0, 256, 100, 512), plateFront: cellOf(256, 0, 192, 52, 512), plateRear: cellOf(256, 52, 192, 52, 512),
  toyota: cellOf(0, 104, 160, 40, 512), crown: cellOf(160, 104, 150, 40, 512), diesel: cellOf(310, 104, 150, 40, 512),
  flag: cellOf(0, 150, 150, 150, 512), meter: cellOf(150, 150, 150, 110, 512), dials: cellOf(300, 150, 212, 80, 512),
  tissues: cellOf(300, 232, 140, 70, 512), card: cellOf(150, 262, 110, 80, 512), sticker: cellOf(0, 304, 150, 80, 512),
  disc: cellOf(448, 0, 64, 64, 512), emblem: cellOf(448, 64, 64, 64, 512), lens: cellOf(0, 390, 256, 60, 512), cover: cellOf(0, 452, 256, 60, 512),
}

// Signs, plates, badges and the small things inside. The plate number, the meter reading, the driver's card and the
// window sticker are invented. The maker's names are those of the car the brief asks for.
export function lettering() {
  const map = canvasMap(512, 512, c => {
    const b = brush(c, 3391)
    c.clearRect(0, 0, 512, 512)
    c.textBaseline = 'middle'; c.textAlign = 'center'
    const text = (words: string, x: number, y: number, size: number, color: string, face = GROTESQUE, fit?: number) => {
      c.fillStyle = color; c.font = '700 ' + size + 'px ' + face; c.fillText(words, x, y, fit)
    }
    // The roof sign: red letters on a cream lens, yellowed by the lamp inside.
    b.fill('#eee6c4', 0, 0, 256, 100); c.strokeStyle = '#b4211a'; c.lineWidth = 5; c.strokeRect(6, 6, 244, 88)
    text('TAXI', 128, 54, 70, '#b4211a')
    b.blot('200,150,60', 128, 50, 120, 50, .16); b.flecks('rgba(90,70,40,.2)', 200, 0, 0, 256, 100, 3, 2)
    for (const [y, ground] of [[0, '#e9e7dd'], [52, '#dcae2a']] as const) {
      b.fill(ground, 256, y, 192, 52); c.strokeStyle = '#16130f'; c.lineWidth = 3; c.strokeRect(259, y + 3, 186, 46)
      text('CK 5127', 352, y + 28, 40, '#16130f')
      b.flecks('rgba(70,56,36,.3)', 140, 256, y + 28, 192, 24, 4, 2)
    }
    text('TOYOTA', 80, 125, 30, '#d9dad6'); text('CROWN', 235, 125, 30, '#d9dad6'); text('DIESEL', 385, 125, 28, '#d9dad6')
    // The meter flag, up for hire.
    c.fillStyle = '#c3241c'; c.beginPath(); c.arc(75, 225, 70, 0, 7); c.fill(); c.strokeStyle = '#f1ead6'; c.lineWidth = 4; c.beginPath(); c.arc(75, 225, 62, 0, 7); c.stroke()
    text('\u7a7a\u8eca', 75, 206, 46, '#f1ead6', BRUSH); text('FOR HIRE', 75, 252, 21, '#f1ead6')
    // The meter: a black case, a fare window and two small ones for extras.
    b.fill('#1b1b1c', 150, 150, 150, 110); b.fill('#0c0c0c', 162, 164, 126, 44); text('FARE $', 196, 172, 11, '#c9c7bd'); text('5.50', 240, 190, 30, '#e2dfd0')
    b.fill('#0c0c0c', 162, 218, 56, 28); b.fill('#0c0c0c', 232, 218, 56, 28); text('EXTRAS', 190, 250, 8, '#c9c7bd'); text('0.0', 190, 232, 16, '#e2dfd0'); text('1.0', 260, 232, 16, '#e2dfd0')
    // Dials, the tissue box of the back shelf, the driver's card and a window sticker.
    b.fill('#121212', 300, 150, 212, 80)
    for (const x of [352, 458]) { c.strokeStyle = '#cfcdc2'; c.lineWidth = 2; c.beginPath(); c.arc(x, 192, 32, 2.4, 7.0); c.stroke(); for (let i = 0; i < 9; i++) { const a = 2.5 + i * .55; b.fill('#cfcdc2', x + Math.cos(a) * 26, 192 + Math.sin(a) * 26, 2, 2) } c.strokeStyle = '#d24a2a'; c.beginPath(); c.moveTo(x, 192); c.lineTo(x - 18, 176); c.stroke() }
    b.fill('#e7d9e0', 300, 232, 140, 70); b.fill('#c66a8a', 300, 232, 140, 14); b.fill('#c66a8a', 300, 288, 140, 14); b.fill('#f6f3ee', 345, 256, 50, 16); text('\u7d19\u5dfe', 370, 276, 14, '#a04868', BRUSH)
    b.fill('#efe9d6', 150, 262, 110, 80); b.fill('#8c9aa6', 158, 270, 34, 44); text('\u7684\u58eb\u53f8\u6a5f\u8b49', 222, 280, 12, '#1d1b17', BRUSH); for (let i = 0; i < 4; i++) b.fill('#6c685c', 198, 294 + i * 9, 54, 2)
    b.fill('#f3efe0', 0, 304, 150, 80); c.strokeStyle = '#1f5a34'; c.lineWidth = 3; c.strokeRect(4, 308, 142, 72); text('\u591a\u8b1d\u60e0\u9867', 75, 332, 28, '#1f5a34', BRUSH); text('THANK YOU', 75, 364, 15, '#1f5a34')
    c.fillStyle = '#3f7a56'; c.beginPath(); c.arc(480, 32, 30, 0, 7); c.fill(); text('1989', 480, 32, 18, '#f1ead2')
    // The grille emblem: a plain crown shape.
    c.fillStyle = '#d6d6cf'; c.beginPath(); c.moveTo(456, 116); c.lineTo(452, 84); c.lineTo(466, 100); c.lineTo(480, 76); c.lineTo(494, 100); c.lineTo(508, 84); c.lineTo(504, 116); c.fill()
    // Lamp lens ribs, and the white cotton of the seat covers with its lace edge.
    b.fill('#c3cccc', 0, 390, 256, 60)
    b.blot('250,250,244', 128, 420, 90, 34, .8)
    for (let x = 0; x < 256; x += 8) { b.fill('rgba(255,255,255,.4)', x, 390, 2, 60); b.fill('rgba(70,80,84,.35)', x + 2, 390, 2, 60) }
    for (let y = 396; y < 450; y += 12) b.fill('rgba(70,80,84,.2)', 0, y, 256, 1)
    b.fill('#e8e6dc', 0, 452, 256, 60)
    for (let x = 0; x < 256; x += 4) for (let y = 452; y < 512; y += 4) b.fill((x + y) % 8 ? 'rgba(255,255,255,.35)' : 'rgba(150,146,130,.3)', x, y, 2, 2)
    for (let x = 4; x < 256; x += 12) { c.fillStyle = 'rgba(120,116,100,.5)'; c.beginPath(); c.arc(x, 506, 4, 0, 7); c.fill() }
  })
  // Vertex colours let the parts inside the cabin be dimmed; outside parts are white and unchanged.
  return new T.MeshStandardMaterial({ map, alphaTest: .45, roughness: .55, vertexColors: true })
}
