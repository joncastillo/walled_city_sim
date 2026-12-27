import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let grain: T.Texture | undefined
function wood() {
  return grain ??= canvasMap(256, 256, c => {
    const r = random(2203)
    c.fillStyle = '#d9d2c6'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = r() < .65 ? '#4a2c1450' : '#fff4dc48'
      c.lineWidth = .6 + r() * 2.4
      const y = r() * 256, sway = r() * 10
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(80, y + sway, 170, y - sway, 256, y + (r() - .5) * 6)
      c.stroke()
    }
    // Handling has rubbed the varnish pale in places.
    for (let i = 0; i < 40; i++) {
      c.fillStyle = '#fff0d018'
      c.beginPath()
      c.ellipse(r() * 256, r() * 256, 5 + r() * 20, 2 + r() * 7, 0, 0, 7)
      c.fill()
    }
  })
}

const roman = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
function dialMap(seed: number) {
  return canvasMap(384, 384, c => {
    const r = random(seed * 53 + 5)
    const card = c.createRadialGradient(180, 170, 20, 192, 192, 200)
    card.addColorStop(0, '#ebe3cc')
    card.addColorStop(1, '#bfa975')
    c.fillStyle = card
    c.fillRect(0, 0, 384, 384)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = '#5a3f1c40'
      c.beginPath()
      c.arc(r() * 384, r() * 384, .6 + r() * r() * 3, 0, 7)
      c.fill()
    }
    c.translate(192, 192)
    c.strokeStyle = c.fillStyle = '#241a12'
    c.lineWidth = 2
    for (const ring of [178, 164]) {
      c.beginPath()
      c.arc(0, 0, ring, 0, 7)
      c.stroke()
    }
    for (let i = 0; i < 60; i++) {
      c.save()
      c.rotate(i * Math.PI / 30)
      c.fillRect(i % 5 ? -1 : -3, -178, i % 5 ? 2 : 6, 14)
      c.restore()
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 36px "Times New Roman", serif'
    for (let h = 0; h < 12; h++) {
      c.save()
      c.rotate(h * Math.PI / 6)
      c.fillText(roman[h], 0, -140)
      c.restore()
    }
    c.fillStyle = '#7a2018'
    c.font = 'bold 30px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(seed % 2 ? '\u91d1\u8f2a\u724c' : '\u5bf6\u5854\u724c', 0, -60)
    c.fillStyle = '#241a12'
    c.font = '18px Georgia, serif'
    c.fillText('31 DAY', 0, 62)
    for (const x of [-52, 52]) {
      c.beginPath()
      c.arc(x, 26, 9, 0, 7)
      c.fillStyle = '#6a5430'
      c.fill()
      c.fillStyle = '#1c140c'
      c.fillRect(x - 3, 23, 6, 6)
    }
  })
}

// A wind-up drop clock in varnished wood: eight-sided head, glazed trunk and brass pendulum.
// Origin on the wall behind the centre of the dial, front faces +Z. It has stopped, so it may be batched.
export function pendulumClock(seed = 1, stopped: [number, number] = [4, 37], tone = '#7a4522') {
  const g = new T.Group(), depth = .05
  const timber = new T.MeshStandardMaterial({ color: tone, map: wood(), roughness: .4 })
  const dark = new T.MeshStandardMaterial({ color: '#24140a', roughness: .7 })
  const brass = new T.MeshStandardMaterial({ color: '#c4a05a', metalness: .85, roughness: .32 })
  // Texture coordinates from extrusion are in metres; scale them up so the grain shows.
  const map = timber.map!.clone()
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(5, 5)
  timber.map = map
  const eight = new T.Shape(Array.from({ length: 8 }, (_, i) => {
    const a = (i + .5) * Math.PI / 4
    return new T.Vector2(Math.cos(a) * .136, Math.sin(a) * .136)
  }))
  eight.holes.push(new T.Path().absarc(0, 0, .091, 0, Math.PI * 2, true))
  const head = new T.Mesh(new T.ExtrudeGeometry(eight, { depth: depth - .012, bevelThickness: .006, bevelSize: .006, bevelOffset: -.006, bevelSegments: 2, curveSegments: 40 }), timber)
  head.position.z = .006
  g.add(head)
  const face = new T.Mesh(new T.CircleGeometry(.092, 48), new T.MeshStandardMaterial({ map: dialMap(seed), roughness: .7 }))
  face.position.z = depth - .016
  g.add(face)
  for (const [radius, thick] of [[.092, .0055], [.113, .0018]]) {
    const hoop = new T.Mesh(new T.TorusGeometry(radius, thick, 8, 56), brass)
    hoop.position.z = depth
    g.add(hoop)
  }
  const [h, m] = stopped
  for (const [angle, long, wide, z] of [[(h % 12 + m / 60) / 12, .046, .007, .003], [m / 60, .07, .0045, .0055]]) {
    const s = new T.Shape()
    s.moveTo(-wide / 2, -.014)
    s.lineTo(wide / 2, -.014)
    s.lineTo(wide / 2, long * .62)
    s.lineTo(wide, long * .76)
    s.lineTo(0, long)
    s.lineTo(-wide, long * .76)
    s.lineTo(-wide / 2, long * .62)
    const hand = new T.Mesh(new T.ShapeGeometry(s), dark)
    hand.rotation.z = -angle * Math.PI * 2
    hand.position.z = depth - .016 + z
    g.add(hand)
  }
  rod(g, [0, 0, depth - .016], [0, 0, depth - .007], .0055, brass, 14)
  const glaze = new T.MeshStandardMaterial({ color: '#cfd8d6', roughness: .08, metalness: .6, transparent: true, opacity: .12, depthWrite: false })
  const pane = new T.Mesh(new T.CircleGeometry(.09, 40), glaze)
  pane.position.z = depth - .004
  g.add(pane)
  // The trunk hangs below the head: back board, two cheeks and a sill round a small window.
  box(g, [0, -.232, .004], [.132, .212, .008], dark)
  for (const side of [-1, 1]) box(g, [side * .058, -.232, .025], [.022, .212, .038], timber)
  box(g, [0, -.139, .025], [.094, .026, .038], timber)
  box(g, [0, -.325, .025], [.096, .026, .038], timber)
  box(g, [0, -.345, .028], [.156, .016, .05], timber)
  const foot = new T.Shape([new T.Vector2(-.064, 0), new T.Vector2(.064, 0), new T.Vector2(.018, -.036), new T.Vector2(0, -.048), new T.Vector2(-.018, -.036)])
  const drop = new T.Mesh(new T.ExtrudeGeometry(foot, { depth: .024, bevelThickness: .004, bevelSize: .004, bevelOffset: -.004, bevelSegments: 2 }), timber)
  drop.position.set(0, -.352, .012)
  g.add(drop)
  const swing = seed % 2 ? .006 : -.009
  rod(g, [0, -.13, .018], [swing, -.268, .018], .0022, brass, 8)
  rod(g, [swing, -.268, .014], [swing, -.268, .022], .025, brass, 28)
  rod(g, [swing, -.268, .022], [swing, -.268, .0245], .012, brass, 20)
  const window = new T.Mesh(new T.PlaneGeometry(.096, .166), glaze)
  window.position.set(0, -.232, .042)
  g.add(window)
  // Beading round the window and a turned knob to open it.
  for (const y of [-.154, -.31]) box(g, [0, y, .045], [.098, .005, .006], brass)
  for (const x of [-.0475, .0475]) box(g, [x, -.232, .045], [.004, .16, .006], brass)
  rod(g, [.058, -.232, .044], [.058, -.232, .056], .0055, brass, 12)
  // The nail it hangs on.
  rod(g, [0, .122, 0], [0, .131, .03], .0028, '#6f6a5e', 8)
  return g
}
