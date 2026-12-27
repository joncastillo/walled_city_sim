import * as T from 'three'
import { about } from '../../../../../../engine/tag'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/surfaces'

const chrome = '#a9aaa2'

// A flat canvas piece facing the street, which lies toward -z.
function card(g: T.Object3D, w: number, h: number, at: [number, number, number], draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, tilt = 0) {
  const W = Math.round(w * 640), H = Math.round(h * 640)
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: canvasMap(W, H, c => { draw(c, W, H) }), transparent: true, depthWrite: false }))
  mesh.rotation.set(0, Math.PI, tilt)
  mesh.position.set(...at)
  g.add(mesh)
}

// Dust, drips and rubbed paint: transparent film laid over an enamelled face.
const grime = (seed: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  const r = random(seed)
  const low = c.createLinearGradient(0, H * .6, 0, H)
  low.addColorStop(0, '#3a301c00')
  low.addColorStop(1, '#3a301c70')
  c.fillStyle = low
  c.fillRect(0, H * .6, W, H * .4)
  for (let i = 0; i < 260; i++) {
    c.fillStyle = r() < .7 ? '#4a3a2038' : '#8a4a1c58'
    c.beginPath()
    c.ellipse(r() * W, H - r() * r() * H, .6 + r() * 2.6, .6 + r() * 2, 0, 0, Math.PI * 2)
    c.fill()
  }
}

const serif = 'px "Noto Serif CJK TC", "Microsoft JhengHei", serif'

export function dentalDetails(g: T.Group, x: number, z: number) {
  about(g, 'road-dentist-cabinet', () => {
    const front = z - .005
    card(g, 1.6, .84, [x + .48, .5, front - .03], grime(311))
    // A hand towel folded over the left pull and a key left in the right leaf.
    box(g, [x + .075, .68, front - .045], [.15, .2, .012], '#c9c4b0')
    for (const y of [.605, .625]) box(g, [x + .075, y, front - .052], [.15, .008, .002], '#8a3a30')
    rod(g, [x + .6, .53, front - .02], [x + .6, .53, front - .05], .005, '#b59a58', 8)
    wire(g, [[x + .6, .53, front - .048], [x + .615, .49, front - .05], [x + .6, .47, front - .05], [x + .59, .5, front - .048], [x + .6, .53, front - .048]], .0025, '#8a7a4a')
  })
  about(g, 'road-dentist-door', () => {
    const face = z + .075
    card(g, .9, 2.2, [x - .82, 1.15, face - .008], grime(317))
    // Opening hours on a card hung from a cord behind the glass.
    wire(g, [[x - .94, .99, face + .018], [x - .82, 1.07, face + .016], [x - .7, .99, face + .018]], .002, '#3a2a1c')
    card(g, .27, .16, [x - .82, .915, face - .012], (c, W, H) => {
      c.fillStyle = '#e8dfc2'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#8f1d16'
      c.textAlign = 'center'
      c.font = 'bold 30' + serif
      c.fillText('\u61c9 \u8a3a \u6642 \u9593', W / 2, 36)
      c.fillStyle = '#20180f'
      c.font = '18' + serif
      c.fillText('\u4e0a\u5348\u4e5d\u6642 - \u4e0b\u5348\u4e00\u6642', W / 2, 68)
      c.fillText('\u4e0b\u5348\u4e09\u6642 - \u665a\u4e0a\u516b\u6642', W / 2, 94)
    }, .03)
  })
  about(g, 'road-dentist-backroom', () => {
    // An enamel tray of hand instruments on the bottle shelf's neighbour, under the certificate.
    const face = z + .77
    box(g, [x + .9, 1.0, face - .08], [.5, .016, .16], '#e4e6dc')
    for (const s of [-1, 1]) box(g, [x + .9, 1.012, face - .08 + s * .08], [.496, .022, .006], '#c6c9bd')
    for (let i = 0; i < 6; i++) rod(g, [x + .7 + i * .07, 1.014, face - .14], [x + .73 + i * .066, 1.014, face - .03], .005, chrome, 6)
    for (const s of [-.2, .2]) box(g, [x + .9 + s, .96, face - .04], [.02, .07, .08], '#5a4634')
  })
  about(g, 'road-dentist-window', () => {
    // Settled dust in the corners of each pane and a strip of brown tape over a crack.
    for (const [i, dx] of [.075, .885].entries()) card(g, .76, 1.5, [x + dx, 1.64, z + .02], (c, W, H) => {
      for (const [cx, cy] of [[0, H], [W, H], [i ? W : 0, 0]]) {
        const dust = c.createRadialGradient(cx, cy, 0, cx, cy, W * .55)
        dust.addColorStop(0, '#6a5c3c66')
        dust.addColorStop(1, '#6a5c3c00')
        c.fillStyle = dust
        c.fillRect(0, 0, W, H)
      }
      if (!i) return
      c.strokeStyle = '#eef6f4a0'
      c.lineWidth = 1.5
      c.beginPath()
      c.moveTo(W, H * .22)
      c.lineTo(W * .72, H * .14)
      c.lineTo(W * .66, H * .07)
      c.lineTo(W * .48, 0)
      c.stroke()
      c.fillStyle = '#a5823ea8'
      c.translate(W * .76, H * .12)
      c.rotate(-.9)
      c.fillRect(-55, -9, 110, 18)
    })
  })
  about(g, 'road-dentist-tube', () => {
    // Flex clips, sooty tube ends and a moth stuck by the lamp.
    for (const s of [-1, 1]) {
      rod(g, [x + .48 + s * .692, 2.326, z + .31], [x + .48 + s * .64, 2.326, z + .31], .0176, '#4a3f30', 14)
      box(g, [x + .48 + s * .4, 2.352, z + .256], [.022, .012, .006], chrome)
    }
    wire(g, [[x - .24, 2.35, z + .254], [x + .2, 2.343, z + .253], [x + .6, 2.352, z + .254], [x + 1.23, 2.348, z + .258]], .0035, '#d8d2bc')
    for (const s of [-1, 1]) box(g, [x + .7 + s * .012, 2.353, z + .253], [.02, .014, .003], '#7a6a52')
  })
  about(g, 'road-dentures', () => {
    // A glass of water with a plate soaking in it, and a hand mirror for the customer.
    const water = new T.MeshPhongMaterial({ color: '#cfe8ea', transparent: true, opacity: .42, shininess: 120, depthWrite: false })
    for (const [i, dx] of [.34, .61].entries()) {
      const tumbler = new T.Mesh(new T.CylinderGeometry(.038, .032, .1, 18, 1, true), water)
      tumbler.position.set(x + dx, i ? 1.569 : 1.239, z + .16)
      g.add(tumbler)
      const plate = new T.Mesh(new T.TorusGeometry(.022, .008, 6, 14, Math.PI * 1.2), new T.MeshPhongMaterial({ color: '#b9605c', shininess: 60 }))
      plate.rotation.set(1.2, 0, -.3)
      plate.position.set(x + dx, i ? 1.545 : 1.215, z + .16)
      g.add(plate)
    }
    rod(g, [x + .34, .874, z + .14], [x + .42, .874, z + .1], .008, '#6a4630', 8)
    rod(g, [x + .32, .872, z + .15], [x + .32, .88, z + .15], .034, chrome, 20)
  })
}
