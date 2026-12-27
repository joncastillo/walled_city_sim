// The shrine against the back wall: lacquered posts with couplets, a name board, an embroidered valance and looped
// curtains over a tiled tabernacle and two altar steps. Its back is on z 0, the floor at y 0, about 1.8 m wide.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { age, bothSides, brass, cloth, flat, gilt, lacquer, material, Parts, red, rosewood, tassel, texture, write, type XYZ } from './kit'
import { candle, censer, cups, flowers, oranges, peaches } from './offerings'
import { general, tinHau } from './deity'

// Gold thread on red silk: a border of key pattern, round medallions with characters, clouds between.
export function embroidery(key: string, w: number, h: number, words: string) {
  return material('brocade' + key, () => bothSides(texture(w, h, 17, (c, r) => {
    c.fillStyle = '#9c1d15'; c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(40,0,0,${.06 + r() * .12})`; c.fillRect(x, 0, 1, h) }
    const gold = '#d9ae4a'
    c.strokeStyle = gold; c.lineWidth = 4
    c.strokeRect(10, 10, w - 20, h - 20)
    c.lineWidth = 2
    c.strokeRect(17, 17, w - 34, h - 34)
    for (let x = 30; x < w - 36; x += 26) for (const y of [h - 30]) c.strokeRect(x, y, 12, 8)
    const chars = [...words], step = (w - 80) / chars.length, size = Math.min(step * .62, h * .42)
    chars.forEach((word, i) => {
      const x = 40 + step * (i + .5), y = h * .47
      c.lineWidth = 4; c.beginPath(); c.arc(x, y, size * .72, 0, 7); c.stroke()
      c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, size * .84, 0, 7); c.stroke()
      write(c, word, x, y, size, 0, true, '#f0ca66')
      // Cloud curls between the medallions.
      if (i) for (const s of [-1, 1]) {
        c.lineWidth = 3
        c.beginPath(); c.arc(x - step / 2 + s * 8, y + s * size * .32, 9, 0, 5); c.stroke()
        c.beginPath(); c.arc(x - step / 2 + s * 8, y + s * size * .32, 4, 2, 7); c.stroke()
      }
    })
    age(c, r, w, h, .8)
  })))
}

// One curtain of the pair, hung from a rail and caught back to the post. u runs from the middle of the shrine out.
function curtain(side: number) {
  const top = 2.07, tie = 1.47, foot = .93, outer = .755
  const shape = new T.PlaneGeometry(1, 1, 48, 36), at = shape.attributes.position, uv = shape.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + .5, v = .5 - at.getY(i), y = top - v * (top - foot)
    const above = Math.min(1, (top - y) / (top - tie)), below = Math.max(0, (tie - y) / (tie - foot))
    const inner = y >= tie ? .05 + .59 * above ** 1.9 : .64 - .1 * Math.sin(below * Math.PI / 2)
    const gathered = y >= tie ? above : 1 - below * .7
    const x = inner + (outer - inner) * u
    // The leading edge sags in a swag as the cloth is pulled aside.
    const sag = Math.sin(above * Math.PI) * (1 - u) * .07 * (y >= tie ? 1 : 0)
    at.setXYZ(i, side * x, y - sag, .255 + Math.sin(u * Math.PI * 13 + v * 2.2) * (.016 + .012 * gathered) + (1 - u) * .025)
    uv.setXY(i, u, 1 - v)
  }
  shape.computeVertexNormals()
  return shape
}

const silk = () => material('altar-silk', () => bothSides(texture(512, 512, 31, (c, r, w, h) => {
  c.fillStyle = '#93170f'; c.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 2) { c.fillStyle = r() < .5 ? 'rgba(255,120,90,.07)' : 'rgba(30,0,0,.14)'; c.fillRect(x, 0, 1, h) }
  c.strokeStyle = 'rgba(224,170,80,.34)'; c.lineWidth = 2
  for (let y = 36; y < h; y += 72) for (let x = 36 + (y % 144 ? 36 : 0); x < w; x += 72) {
    c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke()
    for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + Math.cos(k) * 8, y + Math.sin(k) * 8, 4, 0, 7); c.stroke() }
  }
  c.fillStyle = '#c8982f'; c.fillRect(0, h - 22, w, 8)
  age(c, r, w, h, .7)
}), .55))

function board(p: Parts, key: string, words: string, [w, h]: [number, number], at: XYZ, down: boolean) {
  const px = 1000, map = () => texture(Math.round(w * px), Math.round(h * px), 41, (c, r, cw, ch) => {
    c.fillStyle = down ? '#1d0f0a' : '#8f1c14'; c.fillRect(0, 0, cw, ch)
    c.strokeStyle = '#c99c3c'; c.lineWidth = 5; c.strokeRect(7, 7, cw - 14, ch - 14)
    const n = [...words].length, step = ((down ? ch : cw) - 30) / n, size = Math.min(step * .9, (down ? cw : ch) * .68)
    write(c, words, down ? cw / 2 : 15 + step / 2, down ? 15 + step / 2 : ch / 2, size, step, down)
    age(c, r, cw, ch)
  })
  p.box(gilt(), [w + .02, h + .02, .018], at)
  p.add(material('board' + key, () => new T.MeshStandardMaterial({ map: map(), roughness: .35 })), new T.PlaneGeometry(w, h), [at[0], at[1], at[2] + .0105])
}

export function shrine() {
  const p = new Parts(), rand = random(1989)
  // Back cloth, so the images stand against red and not bare plaster.
  p.add(embroidery('back', 768, 640, '福'), cloth(1.3, 1.2, 7, .006), [0, 2.1, .035])

  for (const s of [-1, 1]) {
    p.turned(flat('#77746c', .9), [[0, 0], [.07, 0], [.066, .03], [.048, .05], [0, .05]], [s * .83, 0, .1])
    p.bar(lacquer(), [s * .83, .04, .1], [s * .83, 2.2, .1], .042, .038, 16)
    for (const y of [.09, .62, 2.05]) p.add(brass(), new T.TorusGeometry(.043, .008, 8, 24).rotateX(Math.PI / 2), [s * .83, y, .1])
  }
  // Right hand reads first: the upper line of the pair.
  board(p, 'right', '寶鼎呈祥香結彩', [.1, .98], [.83, 1.39, .157], true)
  board(p, 'left', '銀台報喜燭生花', [.1, .98], [-.83, 1.39, .157], true)

  // Head beam, cornice, a row of glazed tile ends and the name board.
  p.box(lacquer(), [1.78, .16, .26], [0, 2.26, .14], .012)
  p.box(rosewood(), [1.86, .035, .34], [0, 2.355, .17], .01)
  for (let i = 0; i < 25; i++) {
    const x = -.888 + i * .074
    p.bar(flat('#2f6a4c', .25), [x, 2.39, .02], [x, 2.385, .34], .022, .026, 10)
    p.add(flat('#c29a3c', .35, .5), new T.CircleGeometry(.022, 12), [x, 2.385, .3405])
  }
  board(p, 'name', '有求必應', [.74, .13], [0, 2.262, .28], false)
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const x = s * (.5 + k * .22)
    p.add(gilt(), new T.TorusGeometry(.042, .007, 8, 20), [x, 2.262, .275])
    p.ball(red(), [.05, .05, .02], [x, 2.262, .272])
  }

  // Valance, scalloped, with a fringe and tassels at its points.
  const hem = (u: number) => Math.abs(Math.sin(u * Math.PI * 7)) * .035
  p.add(embroidery('valance', 1280, 160, '風調雨順合境平安'), cloth(1.6, .17, 9, .009, hem), [0, 2.18, .33])
  for (let i = 0; i < 180; i++) {
    const u = i / 179, y = 2.01 - hem(u) * 1
    p.bar(gilt(), [-.8 + u * 1.6, y + .004, .33 + Math.sin(u * Math.PI * 18) * .0113], [-.8 + u * 1.6, y - .024, .333 + Math.sin(u * Math.PI * 18) * .0113], .0018, .0012, 4)
  }
  for (let i = 0; i <= 7; i++) tassel(p, [-.79 + i * .2257, 2.0, .345], .13)
  p.bar(brass(), [-.8, 2.19, .31], [.8, 2.19, .31], .012)

  for (const s of [-1, 1]) {
    p.add(silk(), curtain(s))
    p.bar(brass(), [s * .03, 2.08, .25], [s * .8, 2.08, .25], .007)
    p.cord(gilt(), [[s * .79, 1.53, .2], [s * .7, 1.46, .31], [s * .62, 1.47, .285], [s * .68, 1.5, .22], [s * .79, 1.55, .15]], .011)
    tassel(p, [s * .7, 1.455, .31], .2, gilt())
  }

  // Tabernacle: carved columns, a gable of tile rolls and a ridge with upturned ends.
  for (const s of [-1, 1]) {
    p.bar(gilt(), [s * .285, 1.155, .22], [s * .285, 1.71, .22], .018)
    for (const y of [1.17, 1.3, 1.42, 1.54, 1.69]) p.ball(gilt(), [.052, .03, .052], [s * .285, y, .22], 10)
    p.cord(gilt(), Array.from({ length: 33 }, (_, i): XYZ => [s * .285 + Math.cos(i * .9) * .025, 1.18 + i * .016, .22 + Math.sin(i * .9) * .025]), .006)
    // The roof slope from ridge to eave.
    const ridge = [0, 2.0], eave = [s * .39, 1.76], angle = Math.atan2(ridge[1] - eave[1], -eave[0])
    const long = Math.hypot(eave[0], ridge[1] - eave[1])
    p.add(rosewood(), new T.BoxGeometry(long, .018, .24).rotateZ(angle), [eave[0] / 2, (ridge[1] + eave[1]) / 2, .14])
    for (let i = 0; i < 9; i++) {
      const t = (i + .5) / 9, x = eave[0] * t, y = ridge[1] + (eave[1] - ridge[1]) * t + .018
      p.bar(flat('#2f6a4c', .25), [x, y, .02], [x, y, .27], .017, .017, 10)
      p.ball(gilt(), [.026, .026, .012], [x, y, .274], 8)
    }
    p.cord(gilt(), [[0, 1.995, .275], [s * .2, 1.87, .275], [s * .38, 1.765, .275], [s * .45, 1.775, .275]], .011)
  }
  // Pierced gilt carving filling the gable.
  const carving = material('altar-carving', () => bothSides(texture(512, 192, 5, (c, r, w, h) => {
    c.fillStyle = '#5a130c'; c.beginPath(); c.moveTo(0, h); c.lineTo(w / 2, 0); c.lineTo(w, h); c.fill()
    c.strokeStyle = '#d4a842'; c.lineWidth = 6
    for (let i = 0; i < 70; i++) { const x = r() * w, y = 30 + r() * (h - 40); if (Math.abs(x - w / 2) > y * w / h / 2 - 16) continue; c.beginPath(); c.arc(x, y, 7 + r() * 12, r() * 6, r() * 6 + 4.2); c.stroke() }
    c.fillStyle = '#d4a842'; c.beginPath(); c.arc(w / 2, h * .62, 30, 0, 7); c.fill()
    write(c, '福', w / 2, h * .63, 40, 0, true, '#7a170f')
    c.lineWidth = 10; c.beginPath(); c.moveTo(14, h - 6); c.lineTo(w / 2, 12); c.lineTo(w - 14, h - 6); c.closePath(); c.stroke()
  }), .4))
  const gable = new T.BufferGeometry()
  gable.setAttribute('position', new T.Float32BufferAttribute([-.35, 1.745, .235, .35, 1.745, .235, 0, 1.975, .235], 3))
  gable.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2))
  gable.computeVertexNormals()
  p.add(carving, gable)
  p.box(lacquer(), [.66, .045, .25], [0, 1.728, .135])
  p.ball(gilt(), [.05, .06, .05], [0, 2.035, .14])
  p.ball(flat('#c8342a', .2), [.028, .028, .028], [0, 2.078, .14])
  p.box(flat('#3a0d08', .5), [.56, .57, .014], [0, 1.44, .05])

  tinHau(p, [0, 1.19, .17])
  p.box(lacquer(), [.29, .035, .17], [0, 1.172, .17])
  general(p, [-.19, 1.155, .22], '#4f7a54', '#2e4f78', -1)
  general(p, [.19, 1.155, .22], '#a8422e', '#2f6a4c', 1)

  // Upper step, with cups, small lamps and a lesser censer.
  p.box(lacquer(), [1.04, .05, .4], [0, 1.13, .2], .012)
  p.box(gilt(), [1.0, .012, .006], [0, 1.108, .4])
  p.box(lacquer(), [.92, .24, .03], [0, .99, .34])
  for (const s of [-1, 1]) {
    candle(p, [s * .41, 1.155, .3], .1)
    cups(p, [s * .19, 1.155, .36], .048)
  }
  censer(p, [0, 1.155, .34], .036, 5, rand)

  // The altar table: thick top, square legs on carved feet, a brocade frontal.
  p.box(rosewood(), [1.46, .05, .56], [0, .85, .3], .014)
  for (const x of [-.66, .66]) for (const z of [.08, .52]) {
    p.box(rosewood(), [.07, .8, .07], [x, .425, z], .014)
    p.box(rosewood(), [.09, .05, .09], [x, .025, z], .018)
  }
  for (const x of [-.66, .66]) p.box(rosewood(), [.035, .05, .4], [x, .18, .3])
  p.box(rosewood(), [1.3, .07, .03], [0, .795, .525])
  p.add(embroidery('frontal', 1040, 400, '合堂吉慶'), cloth(1.24, .5, 8, .008), [0, .826, .575])
  p.add(embroidery('frontlet', 1040, 96, '福祿壽全喜'), cloth(1.26, .11, 11, .006, u => Math.abs(Math.sin(u * Math.PI * 11)) * .022), [0, .868, .592])
  for (let i = 0; i < 100; i++) {
    const u = i / 99, x = -.62 + u * 1.24, z = .575 + Math.sin(u * Math.PI * 16) * .01
    p.bar(gilt(), [x, .33, z], [x, .285, z], .0026, .0016, 4)
  }

  const top = .875
  censer(p, [0, top, .43], .095, 46, rand)
  for (const s of [-1, 1]) {
    candle(p, [s * .26, top, .47], .19)
    oranges(p, [s * .43, top, .4])
    flowers(p, [s * .62, top, .24], rand)
  }
  peaches(p, [-.52, top, .5])
  peaches(p, [.52, top, .5])
  cups(p, [0, top, .54], .055)
  // Spilt ash and burnt stick ends round the censer.
  for (let i = 0; i < 60; i++) {
    const x = (rand() - .5) * .36, z = .3 + rand() * .24
    if (i % 5) p.ball(flat('#bab3a6', 1), [.008 + rand() * .008, .002, .006], [x, top + .001, z], 6)
    else p.bar(flat('#a3262c'), [x, top + .002, z], [x + (rand() - .5) * .06, top + .002, z + (rand() - .5) * .04], .0018)
  }

  return p.group()
}
