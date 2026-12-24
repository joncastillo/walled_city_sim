import { canvasMap } from '../../../../materials/canvas-map'
import { artMaterial } from './art'
import { T, box, rod, place, random } from './kit'

// White enamel gone ivory: tobacco stain, knocks down to the rust and grey finger dirt.
export function cabinetEnamel() {
  const map = canvasMap(256, 256, c => {
    const r = random(331)
    c.fillStyle = '#d6cfb8'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? 'rgba(128,96,44,.13)' : 'rgba(70,66,56,.16)'
      c.beginPath()
      c.ellipse(r() * 256, r() * 256, 3 + r() * 30, 3 + r() * 18, r() * 3, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 130; i++) {
      c.fillStyle = i % 4 ? '#6e4a2c' : '#2e261c'
      c.fillRect(r() * 256, r() * 256, 1 + r() ** 3 * 9, 1 + r() ** 3 * 5)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .42, metalness: .2, emissive: '#14120e' })
}

// What years at the counter add to the cigarette case. Its base is at y = 0 and it faces +z.
export function cabinetWear(g: T.Group, width: number, height: number, depth: number) {
  // Soft reflections on the sliding panes, feathered so they do not read as stripes of paint.
  const sheen = canvasMap(128, 128, c => {
    for (const [x, w, a] of [[28, 30, .5], [70, 10, .32]]) {
      const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, w * .3)
      g.addColorStop(0, 'rgba(232,238,230,0)')
      g.addColorStop(.5, `rgba(232,238,230,${a})`)
      g.addColorStop(1, 'rgba(232,238,230,0)')
      c.fillStyle = g
      c.transform(1, 0, -.3, 1, 0, 0)
      c.fillRect(x - w, 0, w * 3, 128)
      c.setTransform(1, 0, 0, 1, 0, 0)
    }
    // Finger smears by the pulls.
    c.fillStyle = 'rgba(200,196,180,.1)'
    const r = random(12)
    for (let i = 0; i < 26; i++) {
      c.beginPath()
      c.ellipse(52 + r() * 30, 70 + r() * 34, 2 + r() * 5, 1 + r() * 2, r() * 3, 0, 7)
      c.fill()
    }
  })
  const glint = new T.MeshBasicMaterial({ map: sheen, transparent: true, opacity: .09, depthWrite: false })
  place(g, new T.Mesh(new T.PlaneGeometry(width - .05, height - .24), glint), 0, (height - .2) / 2, depth)
  // Nicotine and dust over the printed header.
  const tar = canvasMap(256, 80, c => {
    const r = random(47)
    const fall = c.createLinearGradient(0, 0, 0, 80)
    fall.addColorStop(0, 'rgba(70,52,22,.55)')
    fall.addColorStop(.4, 'rgba(150,112,42,.18)')
    fall.addColorStop(1, 'rgba(110,78,30,.34)')
    c.fillStyle = fall
    c.fillRect(0, 0, 256, 80)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = 'rgba(52,34,12,.45)'
      c.fillRect(r() * 256, r() * 80, 1 + r() * 2, 1 + r() * 2)
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(width - .05, .17), new T.MeshStandardMaterial({ map: tar, transparent: true, depthWrite: false })), 0, height - .092, depth + .0026)
  // The case stands on its own ledge, with a strut at each end.
  const wood = '#4a3422'
  box(g, [0, -.012, .09], [width + .06, .024, .2], wood)
  for (const x of [-width / 2 - .015, width / 2 + .015]) rod(g, [x, -.026, .17], [x, -.13, .005], .008, '#2a2018', 6)
  // Cigarettes sold one at a time, the price on a card taped to the frame.
  const loose = canvasMap(96, 192, c => {
    c.fillStyle = '#d8cba6'
    c.fillRect(0, 0, 96, 192)
    c.fillStyle = '#8a2418'
    c.font = 'bold 50px "KaiTi",serif'
    c.textAlign = 'center'
    ;[...'\u6563\u652f\u4e94\u6beb'].forEach((ch, i) => c.fillText(ch, 48, 52 + i * 42))
    c.fillStyle = 'rgba(120,90,40,.4)'
    c.fillRect(20, 0, 56, 16)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.045, .09), new T.MeshStandardMaterial({ map: loose, roughness: .9 })), width / 2 - .02, .3, depth + .0075).rotation.z = -.05
  // Two cartons left lying on top.
  for (const [i, name] of ['pack-marlboro', 'pack-kent'].entries()) {
    const face = artMaterial(name), card = new T.MeshStandardMaterial({ color: '#c9c2ae', roughness: .7 })
    place(g, new T.Mesh(new T.BoxGeometry(.23, .045, .09), [card, card, card, card, face, face] as T.Material[]), -.14 + i * .02, height + .0225 + i * .046, .08, .12 - i * .2)
  }
}
