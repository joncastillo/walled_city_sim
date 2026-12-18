import * as T from 'three'
import { box, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

const brands = [['\u{91d1}\u{7345}', '#b3271e', '#f4e3ae'], ['\u{6d77}\u{71d5}', '#e9e2d0', '#1d4c86'], ['\u{7d05}\u{68c9}', '#e8dfc9', '#b02a22'], ['\u{7fe0}\u{7389}', '#2c6a4b', '#eddcaa'], ['\u{96d9}\u{9db4}', '#c9a03a', '#5f1d16']]

// A glazed counter cabinet of cigarettes with invented brands. Base at the origin, front faces +Z.
export function cigaretteCase(width = .64, height = .92, seed = 88) {
  const g = new T.Group(), r = random(seed), frame = aged('#a9aaa3'), depth = .19
  box(g, [0, height / 2, .008], [width, height, .016], '#d8d4c4')
  for (const s of [-1, 1]) box(g, [s * (width / 2 - .012), height / 2, depth / 2], [.024, height, depth], frame)
  for (const y of [.014, height - .205, height - .012]) box(g, [0, y, depth / 2], [width, .026, depth], frame)
  const sign = new T.Mesh(new T.PlaneGeometry(width - .05, .168), new T.MeshLambertMaterial({ map: canvasMap(512, 160, c => {
    c.fillStyle = '#e9e1cc'
    c.fillRect(0, 0, 512, 160)
    c.fillStyle = '#b3271e'
    c.fillRect(0, 0, 150, 160)
    c.fillStyle = '#f4e3ae'
    c.textAlign = 'center'
    c.font = 'bold 60px "KaiTi",serif'
    c.fillText('\u{91d1}\u{7345}', 75, 100)
    c.fillStyle = '#1f2f55'
    c.font = 'italic bold 52px Georgia,serif'
    c.fillText('Golden Lion', 332, 82)
    c.font = '24px Georgia,serif'
    c.fillText('FILTER TIPPED', 332, 122)
  }) }))
  sign.position.set(0, height - .108, depth - .004)
  g.add(sign)
  const packs = brands.map(([name, ground, ink]) => new T.MeshLambertMaterial({ map: canvasMap(96, 144, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, 96, 144)
    c.fillStyle = ink
    c.fillRect(0, 36, 96, 5)
    c.beginPath()
    c.arc(48, 72, 20, 0, 7)
    c.fill()
    c.textAlign = 'center'
    c.font = 'bold 32px "KaiTi",serif'
    c.fillText(name, 48, 126)
  }) }))
  const rows = 6, gap = (height - .24) / rows
  for (let row = 0; row < rows; row++) {
    const y = .03 + row * gap
    box(g, [0, y, depth / 2], [width - .05, .006, depth - .03], '#bfc0b8')
    let brand = Math.floor(r() * brands.length)
    const missing = Math.floor(r() * 9)
    const opened = (missing + 2 + Math.floor(r() * 6)) % 9
    for (let i = 0; i < 9; i++) {
      if (r() < .3) brand = (brand + 1) % brands.length
      const x = (i - 4) * .063 + (r() - .5) * .003
      if (i === missing && row % 3 !== 0) continue
      if (i === opened && row % 2 === 0) {
        // A short pile on its back. Each pack rests on the one beneath.
        const count = 1 + Math.floor(r() * 3)
        for (let j = 0; j < count; j++) {
          const pack = box(g, [x, y + .014 + j * .022, .108 + .018 * (r() - .5)], [.055,.088,.022], packs[brand])
          pack.rotation.set(-Math.PI/2, (r() - .5) * .10, 0, 'YXZ')
        }
        continue
      }
      const retreat = i === missing || r() < .21 ? .055 : 0
      const lean = r() ** 3 * .22
      const lift = .044 * Math.cos(lean) + .011 * Math.sin(lean)
      const pack = box(g, [x, y + .003 + lift, .135 - retreat + .028 * (r() - .5)], [.055, .088, .022], packs[brand])
      pack.rotation.set(-lean, (r() - .5) * .24, 0, 'YXZ')
    }
  }
  const pane = new T.MeshPhongMaterial({ color: '#cfe0dc', transparent: true, opacity: .1, depthWrite: false, shininess: 90 })
  box(g, [0, (height - .21) / 2, depth - .004], [width - .05, height - .23, .004], pane)
  return g
}
