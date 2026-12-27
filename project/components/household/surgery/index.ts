// What a back-street practitioner keeps round the walls of a consulting room: stock shelves, a film viewer, a beam
// scale, an eye chart and the printed and framed papers. No photograph shows such a room in Mei's building: all of
// it is inferred. Each piece has its back on z 0, faces +Z and stands on y 0.
import * as T from 'three'
import anatomy from '../../signs/surgery/anatomy.webp'
import banner from '../../signs/surgery/banner.webp'
import diploma from '../../signs/surgery/diploma.webp'
import health from '../../signs/surgery/health.webp'
import { flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { dull, enamel, glass, label, rubber, rust, steel } from '../theatre/finishes'
import { bottle, gauze, kidneyDish, swabJar } from '../theatre/instruments'
import { wallCalendar } from '../wall-calendar'

const printed = (url: string, roughness = .8) => material('surgery' + url, () => {
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness, side: T.DoubleSide })
})

// A printed sheet taped up: it bellies a little and its foot curls off the wall.
function paper(url: string, wide: number, tall: number, at: number, tilt = 0) {
  const g = new T.Group()
  const shape = new T.PlaneGeometry(wide, tall, 10, 14), spot = shape.attributes.position
  for (let i = 0; i < spot.count; i++) {
    const u = spot.getX(i) / wide, v = .5 - spot.getY(i) / tall
    spot.setZ(i, .009 + Math.sin(u * 7 + v * 5) * .0015 + .022 * v ** 6 * (1 + 1.6 * u))
  }
  shape.computeVertexNormals()
  const sheet = new T.Mesh(shape, printed(url))
  sheet.position.y = at
  sheet.rotation.z = tilt
  sheet.castShadow = sheet.receiveShadow = true
  g.add(sheet)
  const tape = material('surgery-tape', () => new T.MeshStandardMaterial({ color: '#b99a5c', roughness: .35, transparent: true, opacity: .75, depthWrite: false }))
  for (const [x, y, turn] of [[-1, 1, .75], [1, 1, -.75], [-1, -1, -.75]]) {
    const strip = new T.Mesh(new T.PlaneGeometry(.07, .024), tape)
    strip.position.set(x * (wide / 2 - .012) - y * Math.sin(tilt) * tall / 2, at + y * (tall / 2 - .012), .0135)
    strip.rotation.z = turn + tilt
    g.add(strip)
  }
  return g
}

// The mercury pressure gauge in its open case, with the cuff and bulb beside it, standing on a board at height y.
export function pressureGauge(p: Parts, x: number, y: number) {
  p.box(enamel('#bfc2b4'), [.2, .045, .1], [x, y + .023, .1])
  p.box(enamel('#bfc2b4'), [.075, .3, .016], [x - .055, y + .19, .062])
  p.add(label('mmHg', '#22201c', '#e8e4d4'), new T.PlaneGeometry(.05, .026), [x - .055, y + .31, .0712])
  p.add(glass('#cfe0e4', .5), new T.CylinderGeometry(.005, .005, .25, 8), [x - .055, y + .17, .076])
  p.bar(flat('#8b9095', .2, .9), [x - .055, y + .05, .076], [x - .055, y + .09, .076], .0035)
  for (let i = 0; i <= 14; i++) p.box(rubber(), [i % 5 ? .012 : .022, .0018, .001], [x - .036, y + .07 + i * .016, .0712], .0005)
  p.add(flat('#3c4038', .9), new T.CylinderGeometry(.032, .032, .11, 18).rotateZ(Math.PI / 2), [x + .035, y + .08, .1])
  p.ball(rubber(), [.038, .038, .062], [x + .08, y + .064, .165])
  p.cord(rubber(), [[x + .08, y + .06, .14], [x + .04, y + .05, .2], [x - .03, y + .052, .19], [x - .06, y + .04, .15]], .0045)
}

// Two boards on iron brackets: boxed ampoules and brown bottles below, dressings and the pressure gauge above.
function shelf() {
  const p = new Parts(), wood = flat('#6b4a30', .55), wide = .78
  for (const y of [1.22, 1.62]) {
    p.box(wood, [wide, .024, .2], [0, y, .1], .004)
    for (const x of [-.31, .31]) {
      p.box(dull(), [.02, .15, .006], [x, y - .085, .003])
      p.box(dull(), [.02, .006, .17], [x, y - .015, .088])
      p.bar(dull(), [x, y - .155, .006], [x, y - .018, .16], .006)
    }
  }
  const card = (words: string, at: XYZ, size: XYZ, colour: string, ink: string) => {
    p.box(flat(colour, .85), size, at, .004)
    p.add(label(words, ink, colour), new T.PlaneGeometry(size[0] * .86, size[1] * .76), [at[0], at[1], at[2] + size[2] / 2 + .0008])
  }
  // Lower board.
  for (const [i, words] of ['藥水', '酒精', '紅汞', '碘酒', '藥丸', '甘油'].entries())
    bottle(p, [-.35 + i * .068, 1.232, .09 + (i % 2) * .03], words, .024 + (i % 3) * .003, .11 + (i % 4) * .016, i % 3 === 2 ? '#35502c' : '#5a2e0c')
  card('盤尼西林', [.1, 1.262, .1], [.12, .06, .085], '#d9d2ba', '#8e2a20')
  card('葡萄糖', [.1, 1.321, .1], [.11, .056, .08], '#c3cbb6', '#24486a')
  card('維他命', [.23, 1.277, .1], [.1, .09, .08], '#d7b77c', '#6a2016')
  swabJar(p, [.335, 1.232, .11])
  pressureGauge(p, -.24, 1.632)
  gauze(p, [-.02, 1.632, .1], 7, .1)
  for (let i = 0; i < 3; i++) p.add(flat(i % 2 ? '#e3dfd0' : '#d5d0bd', 1), new T.CylinderGeometry(.028, .028, .07, 18), [.09 + i * .058, 1.667, .09 + (i % 2) * .035])
  kidneyDish(p, [.29, 1.632, .105], .075)
  return p.group()
}

// A chest film clipped on a lit box.
function viewer() {
  const p = new Parts(), y = 1.64, wide = .42, tall = .5
  p.box(enamel('#b9bbae'), [wide, tall, .055], [0, y, .028], .012)
  const film = material('surgery-film', () => {
    const map = texture(512, 600, 131, (c, r, w, h) => {
      c.fillStyle = '#10171a'; c.fillRect(0, 0, w, h)
      const haze = (x: number, ay: number, rx: number, ry: number, a: number) => {
        c.save(); c.translate(x, ay); c.scale(rx, ry)
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
        g.addColorStop(0, `rgba(170,196,200,${a})`); g.addColorStop(.7, `rgba(170,196,200,${a * .6})`); g.addColorStop(1, 'rgba(170,196,200,0)')
        c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
      }
      haze(w / 2, h * .55, w * .46, h * .48, .42)
      for (const s of [-1, 1]) { c.fillStyle = 'rgba(8,12,16,.55)'; c.beginPath(); c.ellipse(w / 2 + s * w * .19, h * .48, w * .14, h * .27, s * .1, 0, 7); c.fill() }
      haze(w * .56, h * .62, w * .17, h * .13, .5)
      c.lineCap = 'round'
      for (let i = 0; i < 17; i++) { c.fillStyle = 'rgba(200,216,218,.4)'; c.fillRect(w / 2 - 15 + r() * 4, h * .13 + i * h * .046, 28, h * .034) }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const top = h * (.2 + i * .062)
          c.strokeStyle = `rgba(196,212,214,${.34 - i * .012})`; c.lineWidth = 9
          c.beginPath(); c.moveTo(w / 2 + s * 20, top); c.bezierCurveTo(w / 2 + s * w * .24, top - 24, w / 2 + s * w * .42, top + 20, w / 2 + s * w * (.32 - i * .006), top + 66); c.stroke()
        }
        c.strokeStyle = 'rgba(220,232,232,.55)'; c.lineWidth = 13
        c.beginPath(); c.moveTo(w / 2 + s * 14, h * .19); c.quadraticCurveTo(w / 2 + s * w * .2, h * .13, w / 2 + s * w * .38, h * .17); c.stroke()
      }
      c.fillStyle = 'rgba(220,232,232,.7)'; c.font = '20px sans-serif'; c.fillText('R  12-7-89', 26, 36)
    })
    return new T.MeshStandardMaterial({ color: '#000000', emissive: '#c4d4d4', emissiveMap: map, emissiveIntensity: .75, roughness: .2 })
  })
  p.add(film, new T.PlaneGeometry(wide - .06, tall - .07), [0, y - .005, .057])
  for (const x of [-.11, .11]) p.box(steel(), [.05, .032, .014], [x, y + tall / 2 - .035, .062])
  p.box(rubber(), [.024, .034, .012], [.17, y - tall / 2 + .02, .06])
  p.cord(rubber(), [[.16, y - tall / 2, .02], [.21, 1.05, .012], [.19, .6, .01], [.24, .32, .01]], .005)
  p.box(enamel('#d8d0b8'), [.075, .09, .022], [.24, .31, .011])
  return p.group()
}

// The diploma that stands in for a licence, and a grateful family's banner beside it.
function papers() {
  const p = new Parts(), x = -.24, y = 1.78
  p.box(flat('#3c2213', .4), [.38, .29, .022], [x, y, .012])
  p.add(printed(diploma, .45), new T.PlaneGeometry(.34, .25), [x, y, .0245])
  p.add(glass('#dfe8e4', .1), new T.PlaneGeometry(.34, .25), [x, y, .027])
  const nail = (ax: number, ay: number, half: number) => {
    p.cord(flat('#2a2620'), [[ax - half, ay, .016], [ax, ay + .07, .008], [ax + half, ay, .016]], .0016)
    p.ball(rust(), [.014, .014, .02], [ax, ay + .072, .008], 8)
  }
  nail(x, y + .145, .12)
  // The banner: cloth on a rod, pointed at the foot, a yellow fringe along the point.
  const bx = .2, top = 1.98, wide = .28, straight = .52, point = .09
  const shape = new T.Shape([[-wide / 2, 0], [wide / 2, 0], [wide / 2, -straight], [0, -straight - point], [-wide / 2, -straight]].map(([a, b]) => new T.Vector2(a, b)))
  const face = new T.ShapeGeometry(shape), at = face.attributes.position, uv = face.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / wide + .5, 1 + at.getY(i) / (straight + point))
  p.add(printed(banner, .9), face, [bx, top, .014])
  p.bar(flat('#b08d42', .4, .6), [bx - wide / 2 - .025, top, .016], [bx + wide / 2 + .025, top, .016], .008)
  for (const s of [-1, 1]) p.ball(flat('#b08d42', .4, .6), [.024, .024, .024], [bx + s * (wide / 2 + .03), top, .016], 10)
  for (let i = 0; i <= 36; i++) {
    const u = i / 36 - .5, low = top - straight - point * (1 - Math.abs(u) * 2)
    p.bar(flat('#c9982c', .8), [bx + u * wide, low + .004, .014], [bx + u * wide + Math.sin(i * 5) * .004, low - .045, .016], .0018, .0012, 5)
  }
  nail(bx, top, wide / 2)
  return p.group()
}

// A column scale with its two sliding weights, for weighing patients.
function scale() {
  const p = new Parts(), paint = enamel('#b8bcb0'), iron = flat('#2a2a27', .5, .6)
  p.box(paint, [.34, .08, .46], [0, .055, .3], .02)
  p.box(rubber(), [.28, .008, .34], [0, .099, .33], .002)
  for (let i = 0; i < 9; i++) p.box(dull(), [.26, .003, .012], [0, .104, .19 + i * .035], .001)
  for (const x of [-.14, .14]) for (const z of [.11, .49]) p.turned(iron, [[0, 0], [.022, 0], [.018, .016], [0, .016]], [x, 0, z], 12)
  p.bar(paint, [0, .08, .09], [0, 1.3, .09], .03, .024, 14)
  p.box(paint, [.09, .1, .08], [0, 1.32, .09], .012)
  // The beam and its second bar, the weights and the pointer's loop.
  p.box(flat('#c9c4ae', .35, .4), [.4, .03, .014], [.03, 1.36, .135], .003)
  p.box(flat('#c9c4ae', .35, .4), [.34, .022, .012], [.02, 1.315, .135], .003)
  for (let i = 0; i <= 30; i++) p.box(iron, [.0016, i % 5 ? .01 : .02, .001], [-.14 + i * .011, 1.36, .1425], .0004)
  p.box(iron, [.04, .055, .034], [-.03, 1.358, .137], .006)
  p.box(iron, [.026, .038, .03], [.09, 1.315, .137], .005)
  p.add(iron, new T.TorusGeometry(.026, .005, 6, 16), [.25, 1.36, .135])
  // Height rod with its folding paddle.
  p.bar(steel(), [-.055, .7, .075], [-.055, 1.82, .075], .007)
  p.box(steel(), [.022, .008, .17], [-.055, 1.82, .15], .002)
  for (const y of [.8, 1.22]) p.box(dull(), [.07, .022, .022], [-.028, y, .08])
  p.add(label('磅', '#22201c', '#d8d4c0'), new T.PlaneGeometry(.05, .03), [0, 1.265, .122])
  return p.group()
}

// A tumbling-E eye chart, lettered in black on browned card.
function eyeChart() {
  const g = new T.Group(), wide = .25, tall = .66
  const card = material('surgery-eyes', () => new T.MeshStandardMaterial({ roughness: .7, map: texture(256, 676, 137, (c, r, w, h) => {
    c.fillStyle = '#e8e2cc'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#1d1a14'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 34px "Noto Serif CJK TC", serif'; c.fillText('視力表', w / 2, 34)
    const e = (x: number, y: number, size: number, turn: number) => {
      c.save(); c.translate(x, y); c.rotate(turn * Math.PI / 2)
      const s = size / 5
      c.fillRect(-size / 2, -size / 2, s, size)
      for (const k of [0, 2, 4]) c.fillRect(-size / 2, -size / 2 + k * s, size, s)
      c.restore()
    }
    let y = 74
    for (const [row, size] of [84, 58, 42, 31, 23, 17, 13, 10].entries()) {
      y += size / 2
      const count = Math.min(row + 1, 6), step = Math.min(size * 1.9, (w - 56) / count)
      for (let i = 0; i < count; i++) e(w / 2 + (i - (count - 1) / 2) * step, y, size, Math.floor(r() * 4))
      c.font = '11px sans-serif'; c.fillText((.1 * (row + 1)).toFixed(1), w - 16, y)
      y += size / 2 + 22
    }
    const stain = c.createLinearGradient(0, h, 0, h * .7)
    stain.addColorStop(0, 'rgba(110,80,36,.4)'); stain.addColorStop(1, 'rgba(110,80,36,0)')
    c.fillStyle = stain; c.fillRect(0, h * .7, w, h * .3)
  }) }))
  const sheet = new T.Mesh(new T.PlaneGeometry(wide, tall), card)
  sheet.position.set(0, 1.5, .01)
  g.add(sheet)
  const p = new Parts()
  for (const y of [1.5 - tall / 2, 1.5 + tall / 2]) p.bar(flat('#2a2620', .4, .3), [-wide / 2 - .012, y, .008], [wide / 2 + .012, y, .008], .007)
  p.cord(flat('#2a2620'), [[-.09, 1.83, .008], [0, 1.9, .006], [.09, 1.83, .008]], .0018)
  p.ball(rust(), [.014, .014, .02], [0, 1.9, .008], 8)
  g.add(...p.group().children)
  return g
}

function calendar() {
  const g = new T.Group(), sheet = wallCalendar(7)
  sheet.position.y = 1.52
  g.add(sheet)
  return g
}

export const surgeryProps: Record<string, () => T.Object3D> = {
  surgeryShelf: shelf, surgeryViewer: viewer, surgeryPapers: papers, surgeryScale: scale, surgeryEyeChart: eyeChart,
  surgeryCalendar: calendar,
  surgeryAnatomy: () => paper(anatomy, .5, .75, 1.55, .012),
  surgeryHealth: () => paper(health, .38, .54, 1.56, -.025),
}
