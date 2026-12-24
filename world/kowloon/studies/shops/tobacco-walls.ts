import { canvasMap } from '../../../../materials/canvas-map'
import { T, box, rod, wire, place, random } from './kit'

// Limewash over a painted green dado, as a small shop's walls wear: soot above, chips where crates knock,
// damp and splashed dirt at the foot. Drawn upright, 1 pixel to about 5 mm.
function paint(seed: number) {
  const map = canvasMap(512, 480, c => {
    const r = random(seed), W = 512, H = 480, dado = H * (1 - 1.02 / 2.45)
    const blot = (x: number, y: number, reach: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, reach)
      g.addColorStop(0, `rgba(${tone})`)
      g.addColorStop(1, `rgba(${tone.slice(0, tone.lastIndexOf(','))},0)`)
      c.fillStyle = g
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    c.fillStyle = '#a2957b'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 130; i++) blot(r() * W, r() * H, 10 + r() ** 2 * 80, i % 3 ? '92,70,40,.2' : '214,204,176,.2')
    // Cooking and incense smoke gathers under the ceiling and weeps down in thin runs.
    const soot = c.createLinearGradient(0, 0, 0, H * .35)
    soot.addColorStop(0, 'rgba(38,28,16,.62)')
    soot.addColorStop(1, 'rgba(38,28,16,0)')
    c.fillStyle = soot
    c.fillRect(0, 0, W, H * .35)
    for (let i = 0; i < 22; i++) {
      const x = r() * W, long = 40 + r() * r() * 230
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(66,46,22,.3)')
      run.addColorStop(1, 'rgba(66,46,22,0)')
      c.fillStyle = run
      c.fillRect(x, 0, 1 + r() * 4, long)
    }
    c.fillStyle = '#52665a'
    c.fillRect(0, dado, W, H - dado)
    for (let i = 0; i < 90; i++) blot(r() * W, dado + r() * (H - dado), 8 + r() * 36, i % 2 ? '24,30,22,.3' : '130,146,124,.18')
    c.fillStyle = '#6e2e22'
    c.fillRect(0, dado - 4, W, 6)
    // Chips down to the grey render, each with a pale lifted lip along its lower side.
    for (let i = 0; i < 34; i++) {
      const x = r() * W, y = i < 22 ? dado + r() * (H - dado) : r() * dado, size = 2 + r() ** 3 * 15
      const shape = Array.from({ length: 11 }, (_, k) => [Math.cos(k * .57) * size * (.4 + r() * .8), Math.sin(k * .57) * size * (.3 + r() * .6)])
      for (const [dy, tone] of [[1.5, '#b4ab94'], [0, '#6a6356']] as const) {
        c.fillStyle = tone
        c.beginPath()
        for (const [dx, up] of shape) c.lineTo(x + dx, y + up + dy)
        c.fill()
      }
    }
    for (let i = 0; i < 5; i++) {
      let x = r() * W, y = r() * H * .5
      c.strokeStyle = 'rgba(50,38,22,.5)'
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 14; k++) c.lineTo(x += (r() - .45) * 18, y += 4 + r() * 12)
      c.stroke()
    }
    // The damp foot: a brown tide with a hard upper edge, and dirt splashed off the floor.
    c.fillStyle = 'rgba(46,34,18,.4)'
    c.beginPath()
    c.moveTo(0, H)
    for (let x = 0; x <= W; x += 16) c.lineTo(x, H - 40 - Math.sin(x / 47 + seed) * 14 - r() * 9)
    c.lineTo(W, H)
    c.fill()
    for (let i = 0; i < 700; i++) {
      c.fillStyle = 'rgba(28,20,10,.45)'
      c.fillRect(r() * W, H - r() * r() * 75, 1 + r() * 3, 1 + r() * 4)
    }
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = i % 2 ? '#fff6dc14' : '#1c120a1c'
      c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .92 })
}

export const backWall = () => paint(41)

function card(w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) {
  const W = Math.round(w * 800), H = Math.round(h * 800)
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: canvasMap(W, H, c => draw(c, W, H)), roughness: .85 }))
}

// The two side walls of a shop `width` wide and `depth` deep, and what a shopkeeper keeps on them.
export function sideWalls(g: T.Group, width: number, depth: number, height: number) {
  for (const side of [-1, 1]) {
    const face = place(g, new T.Group(), side * (width / 2 - .002), 0, -depth / 2, -side * Math.PI / 2)
    place(face, new T.Mesh(new T.PlaneGeometry(depth, height), paint(42 + side)), 0, height / 2, 0)
  }
  // Right wall: a red luck paper gone pale, and the fuse board with its conduit up to the ceiling.
  const right = place(g, new T.Group(), width / 2 - .006, 0, 0, -Math.PI / 2)
  const luck = card(.13, .56, (c, W, H) => {
    c.fillStyle = '#8e2a1c'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#d6b25c'
    c.font = 'bold ' + W * .76 + 'px "KaiTi",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    ;[...'\u751f\u610f\u8208\u9686'].forEach((ch, i) => c.fillText(ch, W / 2, H * (.13 + i * .245)))
    const fade = c.createLinearGradient(0, 0, 0, H)
    fade.addColorStop(0, 'rgba(222,196,150,.45)')
    fade.addColorStop(.6, 'rgba(222,196,150,.05)')
    fade.addColorStop(1, 'rgba(50,32,14,.5)')
    c.fillStyle = fade
    c.fillRect(0, 0, W, H)
  })
  // The group's x runs from the back of the shop towards its front.
  place(right, luck, -.55, 1.55, .002).rotation.z = .025
  box(right, [-1.12, 1.78, .03], [.2, .26, .06], '#2c2822')
  for (const x of [-1.165, -1.12, -1.075]) {
    box(right, [x, 1.8, .065], [.034, .07, .014], '#d8d2c0')
    box(right, [x, 1.8, .074], [.012, .022, .008], '#1c1a16')
  }
  rod(right, [-1.12, 1.91, .012], [-1.12, height, .012], .011, '#5a564c', 8)
  for (const y of [2.02, 2.3]) box(right, [-1.12, y, .012], [.04, .012, .022], '#3a362e')
  wire(right, [[-1.08, 1.65, .03], [-1.04, 1.45, .02], [-.98, 1.3, .016], [-.86, 1.1, .012]], .0045, '#1a1712')
  // Left wall: the trading licence in its frame, and the apron on its nail.
  const left = place(g, new T.Group(), -width / 2 + .006, 0, 0, Math.PI / 2)
  box(left, [.58, 1.66, .008], [.25, .19, .016], '#3a2614')
  place(left, card(.215, .155, (c, W, H) => {
    c.fillStyle = '#d4cab0'
    c.fillRect(0, 0, W, H)
    c.fillStyle = c.strokeStyle = '#3a342a'
    c.textAlign = 'center'
    c.font = 'bold 22px "KaiTi",serif'
    c.fillText('\u5546\u696d\u767b\u8a18\u8b49', W / 2, 30)
    c.font = '11px "Times New Roman",serif'
    c.fillText('BUSINESS REGISTRATION', W / 2, 45)
    for (let y = 62; y < H - 14; y += 11) c.fillRect(16, y, W - 32 - (y % 33), 2)
    c.strokeStyle = '#8a2c1e'
    c.lineWidth = 3
    c.beginPath()
    c.arc(W - 36, H - 30, 17, 0, 7)
    c.stroke()
  }), .58, 1.66, .017)
  wire(left, [[.5, 1.755, .006], [.58, 1.82, .006], [.66, 1.755, .006]], .0015, '#8a8270')
  // The apron hangs in folds that open towards its hem.
  const cloth = new T.PlaneGeometry(.3, .62, 24, 16), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / .3, v = at.getY(i) / .62, low = .5 - v
    at.setXYZ(i, u * .3 * (.35 + .65 * Math.min(1, low * 1.7)), at.getY(i) - Math.abs(u) * .03 * low, .022 + .018 * low * Math.sin(u * 21))
  }
  cloth.computeVertexNormals()
  place(left, new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#2e3848', roughness: 1, side: T.DoubleSide })), 1.12, 1.24, 0)
  rod(left, [1.12, 1.56, 0], [1.12, 1.562, .05], .006, '#4a3a2a', 6)
}
