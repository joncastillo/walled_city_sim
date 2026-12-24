import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { loosen, pasteSmear } from '../pasted-paper'

const face = '"KaiTi","Kaiti TC","BiauKai","Noto Serif CJK TC",serif'
const W = 512, H = 882

// A lunar New Year sheet a year on: red dyed paper flecked with gold, gilt brush characters rubbed and flaking,
// the dye bleached and water marked, and the foot torn. 0.36 m wide by 0.62 m high, front toward +Z, its back at
// z = 0 with the older paste and scraps just behind it.
export function newYearPrint(seed = 19, text = '\u{606d}\u{8cc0}\u{65b0}\u{79a7}') {
  const r = random(seed * 31)
  // Red carries the gilt's roughness in green and metalness in blue.
  const gilt = document.createElement('canvas')
  gilt.width = W; gilt.height = H
  const g = gilt.getContext('2d')!
  const map = canvasMap(W, H, c => {
    const blot = (x: number, y: number, size: number, rgb: string, strength: number) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')')
      fade.addColorStop(1, 'rgba(' + rgb + ',0)')
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    c.fillStyle = '#a92319'
    c.fillRect(0, 0, W, H)
    // The dye never took evenly.
    for (let i = 0; i < 130; i++) blot(r() * W, r() * H, 20 + r() * 80, r() < .5 ? '108,10,8' : '214,66,34', .1 + r() * .14)

    // Gilt is drawn twice: once in colour and once into the shine map.
    g.fillStyle = 'rgb(0,225,0)'
    g.fillRect(0, 0, W, H)
    const gold = c.createLinearGradient(0, 0, W, H)
    for (const [at, colour] of [[0, '#d7a23c'], [.3, '#f2d27a'], [.55, '#b9852c'], [.8, '#e8c062'], [1, '#a87826']] as const) gold.addColorStop(at, colour)
    for (const [ink, paint] of [[c, gold], [g, 'rgb(0,100,170)']] as const) {
      ink.strokeStyle = ink.fillStyle = paint
      ink.lineWidth = 9
      ink.strokeRect(27, 27, W - 54, H - 54)
      ink.lineWidth = 3
      ink.strokeRect(44, 44, W - 88, H - 88)
      ink.textAlign = 'center'
      ink.textBaseline = 'middle'
      ink.font = 'bold 178px ' + face
      ink.lineWidth = 5
      ink.lineJoin = 'round'
      ;[...text].forEach((letter, i) => {
        const y = 150 + i * (H - 300) / Math.max(1, text.length - 1)
        ink.fillText(letter, W / 2, y)
        ink.strokeText(letter, W / 2, y)
      })
    }
    // Flecks of leaf in the paper.
    for (let i = 0; i < 300; i++) {
      const x = r() * W, y = r() * H, size = 1 + r() ** 3 * 6
      c.fillStyle = 'rgba(232,188,88,' + (.35 + r() * .5) + ')'
      c.fillRect(x, y, size, size * (.4 + r()))
    }
    // The gilt has flaked, most where the folds and the rain are.
    for (let i = 0; i < 2400; i++) {
      const x = r() * W, y = i % 3 ? r() * H : [H * .26, H * .5, H * .74][i % 9 / 3] + (r() - .5) * 14
      const wide = 1 + r() * 3.5, tall = 1 + r() * 2.5
      c.fillStyle = 'rgba(150,34,20,' + (.35 + r() * .5) + ')'
      c.fillRect(x, y, wide, tall)
      g.fillStyle = 'rgb(0,225,0)'
      g.fillRect(x, y, wide, tall)
    }
    // Sun and damp: bleached to a chalky rose low down and along the outer edge.
    const bleach = c.createLinearGradient(0, H * .4, 0, H)
    bleach.addColorStop(0, 'rgba(224,160,130,0)')
    bleach.addColorStop(1, 'rgba(224,170,140,.55)')
    c.fillStyle = bleach
    c.fillRect(0, H * .4, W, H * .6)
    for (let i = 0; i < 34; i++) blot(r() < .7 ? W - r() * 90 : r() * W, r() * H, 26 + r() * 62, '232,168,138', .12 + r() * .2)
    // Paste soaked through at the corners and dried dark.
    for (const [x, y] of [[46, 46], [W - 46, 46], [46, H - 50], [W - 46, H - 50], [46, H / 2]])
      for (let i = 0; i < 6; i++) blot(x + (r() - .5) * 70, y + (r() - .5) * 70, 14 + r() * 30, '62,14,6', .3)
    // Dirty water from above has wandered down in soft tracks, and left a tide line at the foot.
    for (let i = 0; i < 11; i++) {
      let x = r() * W, y = r() * H * .2
      const end = y + H * (.15 + r() * .5), wide = 3 + r() * 8
      while (y < end) {
        blot(x, y, wide * (.7 + r() * .7), '56,20,8', .09)
        x += (r() - .5) * 3
        y += 4
      }
      blot(x, y, wide * 1.6, '48,16,6', .25)
    }
    c.beginPath()
    c.moveTo(0, H)
    for (let x = 0; x <= W; x += 16) c.lineTo(x, H * (.9 - .03 * Math.sin(x / 80 + 1)) + r() * 10)
    c.lineTo(W, H)
    c.fillStyle = 'rgba(78,40,20,.24)'
    c.fill()
    c.strokeStyle = 'rgba(232,200,170,.4)'
    c.lineWidth = 3
    c.stroke()
    // Fold creases, worn pale in broken stretches.
    for (const fold of [H * .26, H * .5, H * .74]) {
      let y = fold + (r() - .5) * 6
      for (let x = 0; x < W; x += 14) {
        const next = y + (r() - .5) * 3 + (fold - y) * .15, worn = r()
        for (const [shift, rgb] of [[0, '246,206,180'], [3, '60,8,4']] as const) {
          c.strokeStyle = 'rgba(' + rgb + ',' + worn * (shift ? .3 : .5) + ')'
          c.lineWidth = 1.2 + r() * 1.8
          c.beginPath(); c.moveTo(x, y + shift); c.lineTo(x + 14, next + shift); c.stroke()
        }
        y = next
      }
    }
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = r() < .5 ? 'rgba(52,8,4,.24)' : 'rgba(250,190,160,.16)'
      c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * (i % 5 ? 2 : 9))
    }
    // Pale fibres along the tears, then cut them out: the foot corner, a bite in one side, nibbled edges.
    const corner: [number, number][] = [[W, H - 148], [W - 30, H - 118], [W - 38, H - 76], [W - 80, H - 62], [W - 92, H - 26], [W - 122, H]]
    const bite: [number, number][] = [[0, H * .42], [20, H * .435], [13, H * .46], [31, H * .485], [0, H * .51]]
    c.strokeStyle = '#e3b7a0'
    c.lineWidth = 7
    for (const shape of [corner, bite]) { c.beginPath(); for (const p of shape) c.lineTo(...p); c.stroke() }
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    c.beginPath(); c.moveTo(W, H); for (const p of corner) c.lineTo(...p); c.fill()
    c.beginPath(); for (const p of bite) c.lineTo(...p); c.fill()
    for (let x = 0; x < W; x += 8) { c.fillRect(x, H - r() * r() * 16, 8, 18); c.fillRect(x, -2, 8, 2 + r() * r() * 6) }
    for (let y = 0; y < H; y += 8) { c.fillRect(-2, y, 2 + r() * r() * 6, 8); c.fillRect(W - r() * r() * 6, y, 8, 8) }
  })
  const shine = new T.CanvasTexture(gilt)
  shine.userData.staticCanvas = true
  // The sheet takes a little of its own colour so the four characters read in a dim passage.
  const sheet = new T.Mesh(new T.PlaneGeometry(.36, .62), new T.MeshStandardMaterial({ map, roughnessMap: shine, metalnessMap: shine,
    roughness: 1, metalness: .6, emissive: '#2a2421', emissiveMap: map, alphaTest: .5, side: T.DoubleSide }))
  loosen(sheet, seed, .022)
  pasteSmear(sheet, .36, .62, seed)
  // What is left of last year's and the year before's, showing round the edges.
  const scraps = random(seed * 5 + 2)
  for (const [x, y, colour] of [[-.19, .24, '#7c2a1e'], [.188, .11, '#a5705c'], [-.186, -.2, '#98604e'], [.1, -.318, '#7c2a1e'], [-.11, .318, '#c2a48a']] as const) {
    const points = Array.from({ length: 9 }, (_, i) => {
      const size = .012 + scraps() * .024
      return new T.Vector2(Math.cos(i * .7) * size * .8, Math.sin(i * .7) * size)
    })
    const scrap = new T.Mesh(new T.ShapeGeometry(new T.Shape(points)), new T.MeshLambertMaterial({ color: colour }))
    scrap.position.set(x, y, -.0012)
    scrap.raycast = () => {}
    sheet.add(scrap)
  }
  return sheet
}
