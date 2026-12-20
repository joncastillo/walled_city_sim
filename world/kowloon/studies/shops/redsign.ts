import { T, box, rod, plaster, tube, place, label, glassCase, random, canvasMap, light, glow, wire, type Shop } from './kit'
import { wares, tinStack, cartons, jar, bottle, board, snackStrip } from './wares'
import { concreteFloor } from '../../../../materials/concrete'

// Painted sign wall between a stair and a narrow lit store, after P28 and P39.
// The lettering is our own: the shop name, its goods and a house number are invented.
function painted(w: number, h: number) {
  const map = canvasMap(Math.round(w * 420), Math.round(h * 420), c => {
    const W = c.canvas.width, H = c.canvas.height, r = random(281)
    c.fillStyle = '#d9c49a'
    c.fillRect(0, 0, W, H)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#a21f16'
    const column = (text: string, x: number, y: number, size: number) => {
      c.font = 'bold ' + size + 'px "KaiTi","DFKai-SB",serif'
      for (const [i, ch] of [...text].entries()) c.fillText(ch, x * W, y * H + i * size * 1.04)
    }
    column('\u{798f}\u{5b89}\u{58eb}\u{591a}', .16, .11, W * .22)
    column('\u{6c7d}\u{6c34}\u{5564}\u{9152}\u{9999}\u{7159}\u{96dc}\u{8ca8}', .395, .06, W * .11)
    column('\u{9f8d}\u{6d25}\u{8def}', .61, .48, W * .14)
    column('\u{5341}\u{4e8c}\u{865f}', .79, .38, W * .14)
    c.strokeStyle = '#a21f16'
    c.lineWidth = W * .035
    c.beginPath()
    c.moveTo(W * .7, H * .86)
    c.lineTo(W * .93, H * .72)
    c.stroke()
    c.beginPath()
    c.moveTo(W * .98, H * .69)
    c.lineTo(W * .86, H * .715)
    c.lineTo(W * .92, H * .77)
    c.fill()
    // Flaked paint, soot along the foot and rain runs from the top.
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? '#d9c49a99' : '#5a40221f'
      c.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 4)
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * W, run = c.createLinearGradient(0, 0, 0, H * .7)
      run.addColorStop(0, '#3a2a1a55')
      run.addColorStop(1, '#3a2a1a00')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 9, H * (.2 + r() * .5))
    }
    // Patches where the plaster has lifted.
    for (let i = 0; i < 14; i++) {
      let x = r() < .5 ? r() * W * .12 : r() * W, y = r() * H
      c.fillStyle = i % 3 ? '#8a7858cc' : '#4a3f30bb'
      for (let j = 0; j < 40; j++) {
        c.fillRect(x, y, 3 + r() * 12, 3 + r() * 9)
        x += (r() - .5) * 16
        y += (r() - .5) * 16
      }
    }
    const foot = c.createLinearGradient(0, H * .75, 0, H)
    foot.addColorStop(0, '#2a201400')
    foot.addColorStop(1, '#2a201488')
    c.fillStyle = foot
    c.fillRect(0, H * .75, W, H * .25)
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .85 }))
}

export function redSign(): Shop {
  const g = new T.Group(), r = random(77), dark = plaster('#4d4a42', 11, 1.3), pale = plaster('#8f9a96', 12, 1.2)
  const floor = concreteFloor()
  floor.color.set('#5e574c')
  box(g, [.15, -.04, -.7], [4.9, .08, 1.4], floor)

  // Stair recess: six steps up to a landing under a lamp.
  for (let i = 0; i < 6; i++) box(g, [-1.48, (i + 1) * .11, -.2 - i * .22], [1.5, (i + 1) * .22, .22], plaster('#6b5a48', 13 + i))
  box(g, [-1.48, 2.0, -1.66], [1.5, 1.34, .08], pale)
  box(g, [-1.48, .66, -1.66], [1.5, 1.32, .08], dark)
  box(g, [-2.29, 1.35, -.82], [.12, 2.7, 1.76], dark)
  box(g, [-.62, 1.35, -.74], [.14, 2.7, 1.5], dark)
  const lamp = new T.Group()
  place(g, lamp, 0, 0, 0)
  box(lamp, [-1.32, 2.57, -1.56], [.34, .1, .08], glow('#dff4ee', 1.7))
  light(lamp, [-1.35, 2.4, -1.3], '#9cc4d0', 1.5, 3.4)
  light(lamp, [-.95, .75, -.25], '#ff8a2a', .8, 1.8)

  // The painted panel on its pier, with a meter and a drain pipe over it.
  box(g, [.23, 1.35, -.18], [1.56, 2.7, .32], dark)
  place(g, painted(1.22, 1.82), .23, 1.22, -.012)
  box(g, [-.02, 1.86, .03], [.19, .27, .07], '#34322a')
  place(g, label('\u{96fb}\u{9336} 3128', .13, .08, '#cfc6a8', '#201a12', 322), -.02, 1.83, .067)
  box(g, [.56, 1.86, .005], [.15, .42, .03], '#2b241a')
  rod(g, [.27, .0, .05], [.27, 2.1, .05], .014, '#3a372e')
  for (let i = 0; i < 7; i++) wire(g, [[-2.3, 2.62 - i * .02, .04 + i * .02], [-.6 + i * .12, 2.14 + r() * .24, .08], [.9, 2.42 - r() * .2, .06], [2.6, 2.56 - i * .03, .1]], .006 + (i % 3) * .004, '#14120f')
  light(g, [-.7, 1.45, .65], '#ff7a18', 3.4, 2.6)

  // Door post with the shop name cut into black lacquer.
  box(g, [1.15, 1.08, -.1], [.3, 2.16, .2], '#1e2224')
  const post = label('\u{798f}\u{5b89}\u{58eb}\u{591a}', .17, 1.62, '#1e2224', '#b3ad94', 283)
  place(g, post, 1.15, 1.12, .006)

  // The store: white shelving lit by a tube, a glass counter and hanging snacks.
  const x0 = 1.3, x1 = 2.55, back = -1.05
  box(g, [(x0 + x1) / 2, 1.05, back - .05], [x1 - x0, 2.1, .1], '#c9cfbd')
  box(g, [x1 + .05, 1.05, back / 2], [.1, 2.1, -back], '#b9bfae')
  // The store's other side wall runs from behind the door post to the back.
  box(g, [x0 - .05, 1.08, (back - .2) / 2], [.1, 2.16, -back - .2], '#a9af9e')
  box(g, [1.01 + (x1 + .1 - 1.01) / 2, 2.43, -.5], [x1 + .1 - 1.01, .54, 1.2], dark)
  const stock = [wares.dace, wares.tomato, wares.beans, wares.milk, wares.pork, wares.lychee, wares.soap, wares.candy]
  for (const [row, y] of [.16, .46, .76, 1.06, 1.34, 1.6, 1.86].entries()) {
    board(g, x0, x1, y, back + .1, .2, '#d6dac8')
    let x = x0 + .04
    for (let i = 0; x < x1 - .14; i++) {
      const ware = stock[(row * 3 + i) % stock.length], kind = (row + i) % 4
      if (kind === 0) { tinStack(g, ware, x, y, back + .12, 3, 2, .024, .05, row * 10 + i); x += .17 }
      else if (kind === 1) { cartons(g, ware, x, y, back + .12, 3, 2, [.045, .085, .1], row * 10 + i); x += .17 }
      else if (kind === 2) { for (let j = 0; j < 3; j++) bottle(g, x + .03 + j * .052, y, back + .12, .2, ['#c8d4c0', '#5a2a10', '#d99a2a'][j], ware); x += .18 }
      else { cartons(g, ware, x, y, back + .12, 2, 3, [.07, .055, .1], row * 10 + i); x += .17 }
    }
  }
  for (const x of [x0 + .02, 1.92, x1 - .02]) box(g, [x, 1.02, back + .2], [.022, 2.04, .016], '#dfe2d2')
  // Glass counter at the front right.
  box(g, [2.13, .09, -.2], [.82, .18, .36], '#2a241c')
  place(g, glassCase(.82, .62, .36, '#d2d4c8'), 2.13, .18, -.2)
  for (const [i, y] of [.19, .49].entries()) for (let k = 0; k < 7; k++) cartons(g, stock[(k * 3 + i) % stock.length], 1.76 + k * .105, y, -.22, 1, 2 + (k % 2), [.095, .065, .2], 300 + i * 10 + k)
  for (let i = 0; i < 4; i++) jar(g, 1.5 + i * .14, .82 + (i % 2) * .02, -.55, .055, .11, ['#a8522a', '#b9942c', '#7a3a20', '#b0602c'][i], i % 2 ? '#a92a1e' : '#c6a53c', 30 + i)
  box(g, [1.72, .4, -.55], [.62, .84, .22], '#4a3a28')
  // Faded lettering left on the stair wall and a blue mat at the counter.
  place(g, label('\u{8acb}\u{52ff}\u{62cb}\u{68c4}', .9, .2, '#8f9a96', '#4a3830', 330), -1.55, 1.86, -1.615)
  box(g, [1.95, .006, .16], [1.1, .012, .34], '#1f4a78')
  for (let j = 0; j < 4; j++) tinStack(g, wares.milk, 1.93 + j * .012, .8 + j * .065, -.25, 3 - Math.floor(j / 2), 1, .028, .06, 40 + j)
  // Snacks clipped to a hanging frame.
  const brass = '#d09a2c'
  rod(g, [1.62, 1.48, -.18], [2.12, 1.48, -.18], .006, brass, 6)
  rod(g, [1.86, 1.48, -.18], [1.86, 2.14, -.18], .003, brass, 4)
  for (let i = 0; i < 9; i++) snackStrip(g, 1.62 + i * .062, 1.47, -.18 + (i % 2) * .03, 2 + (i % 3 === 0 ? 1 : 0), [wares.snack, wares.tissue, wares.candy, wares.tomato][i % 4], 310 + i)
  tube(g, 1.92, 2.08, -.3, 1.0, 2.6)
  place(g, label('\u{798f}\u{5b89}', .42, .14, '#e8e0c8', '#b3241c', 320), 1.95, 2.18, .11)
  // A striped plastic tarp slung over the front.
  const tarp = new T.PlaneGeometry(2.9, 1.1, 60, 8), at = tarp.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), t = y / 1.1 + .5
    // Slung from the wall, sagging towards the store side.
    at.setXYZ(i, x, -(1 - t) * (.2 + .22 * (x / 2.9 + .5)) - .07 * Math.sin((x / 2.9 + .5) * Math.PI * 3) ** 2 * (1 - t), (1 - t) * .72 + Math.sin(x * 23 + t * 5) * .015)
  }
  tarp.computeVertexNormals()
  const stripes = canvasMap(256, 64, c => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? '#1b2638' : '#2e3234'
      c.fillRect(i * 16, 0, 16, 64)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = '#0d0c0a33'
      c.fillRect(r() * 256, r() * 64, 2 + r() * 8, 1 + r() * 3)
    }
  })
  place(g, new T.Mesh(tarp, new T.MeshStandardMaterial({ map: stripes, side: T.DoubleSide, roughness: .6 })), 1.0, 2.5, -.02)
  return { group: g, footprint: { width: 4.9, depth: 1.75 }, solids: [[-2.35, -.55, -1.75, -.1], [-.55, 1.32, -1.75, 0], [1.3, 2.6, -1.05, 0]] }
}
