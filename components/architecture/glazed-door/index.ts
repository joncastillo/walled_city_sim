import { signFixings } from '../../signs/fixings'
import * as T from 'three'
import { box, rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { shopFascia } from '../../signs/shop-fascia'

// A narrow clinic front: half glazed, half tiled door, a painted couplet on the far jamb,
// a folded scissor gate on the near side and a painted board above. The door is centred
// near x = 0, the wall face is z = 0 and the floor is y = 0.
export function glazedDoor(o: T.Object3D, { sign = '育光齒科', couplet = '全年無休診症時間', seed = 4, compact = false, trade = '芳華齒藝' } = {}) {
  const r = random(seed)
  const flat = (color: string, roughness = .9, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const speckle = (c: CanvasRenderingContext2D, w: number, h: number, base: string, n: number) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    for (let i = 0; i < n / 60; i++) { const x = r() * w, y = r() * h, R = 8 + r() * w * .22, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(18,18,18,.3)'); g.addColorStop(1, 'rgba(18,18,18,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgba(20,20,20,.22)' : 'rgba(235,235,235,.14)'; c.fillRect(r() * w, r() * h, 1 + r() * r() * 7, 1 + r() * r() * 12) }
  }
  const painted = (w: number, h: number, base: string, draw?: (c: CanvasRenderingContext2D) => void) =>
    new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(w, h, c => { speckle(c, w, h, base, w * h / 90); draw?.(c) }) })
  const down = (c: CanvasRenderingContext2D, text: string, x: number, y: number, step: number, size: number) => {
    c.font = 'bold ' + size + 'px "DFKai-SB", "KaiTi", "BiauKai", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(22,22,22,.85)'
    for (const [i, ch] of [...text].entries()) c.fillText(ch, x, y + i * step)
  }
  const frame = flat('#343434', .6, .4), lintel = flat('#8e8e8e')
  // Far jamb with its couplet strip, and the near wall.
  box(o, [-.63, 1.19, -.02], [.3, 2.38, .1], painted(128, 1024, '#767676', c => down(c, trade, 38, 200, 105, 62)))
  box(o, [-.56, 1.3, .036], [.13, 1.7, .008], painted(64, 832, '#8e8e8e', c => down(c, couplet, 32, 60, 92, 46)))
  if (!compact) box(o, [.86, 1.55, .0], [.66, 3.1, .18], painted(256, 1024, '#6e6e6e', c => down(c, '鑲牙補牙', 92, 180, 120, 76)))
  // Door leaf: glazing over a small square tile dado, with a tube seen through the glass.
  box(o, [-.13, 1.19, -.2], [.7, 2.38, .02], flat('#2a2a2a'))
  box(o, [-.13, 1.64, -.09], [.52, 1.32, .01], new T.MeshStandardMaterial({ map: canvasMap(256, 640, c => {
    speckle(c, 256, 640, '#6e6e6e', 500)
    for (let i = 0; i < 46; i++) { const y = 330 + r() * 300; c.fillStyle = 'rgba(30,30,30,' + (.12 + r() * .25) + ')'; c.fillRect(r() * 230, y, 6 + r() * 40, 8 + r() * 46) }
    c.fillStyle = 'rgba(30,30,30,.55)'; c.fillRect(0, 420, 256, 8); c.fillRect(0, 530, 256, 8)
    if (compact) return
    c.save(); c.translate(130, 110); c.rotate(-.5); c.shadowColor = '#fff'; c.shadowBlur = 30; c.fillStyle = '#f6f6f6'; c.fillRect(-130, -16, 260, 32); c.restore()
  }), emissive: '#ffffff', emissiveIntensity: compact ? .025 : .12, roughness: .2, color: compact ? '#9aa096' : '#ffffff' }))
  if (!compact) box(o, [-.13, 2.1, -.082], [.44, .07, .006], new T.MeshBasicMaterial({ color: '#e8e8e8' })).rotation.z = .5
  box(o, [-.13, .5, -.085], [.52, .94, .02], painted(256, 448, '#a2a2a2', c => {
    c.strokeStyle = 'rgba(50,50,50,.55)'; c.lineWidth = 2
    for (let x = 0; x <= 256; x += 21) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 448); c.stroke() }
    for (let y = 0; y <= 448; y += 21) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke() }
  }))
  for (const x of [-.41, .15]) box(o, [x, 1.17, -.07], [.055, 2.34, .05], frame)
  for (const y of [.02, .98, 2.32]) box(o, [-.13, y, -.07], [.56, .06, .05], frame)
  box(o, [-.36, 1.02, -.02], [.035, .22, .04], flat('#b4b4b4', .4, .7))
  // Folded scissor gate: tall flat bars stacked close together.
  const bar = flat('#242424', .55, .55), edge = flat('#6a6a6a', .5, .6)
  for (let i = 0; i < 11; i++) {
    const x = .14 + i * .033, top = 2.34 + (i % 3) * .012
    box(o, [x, top / 2, .07], [.019, top, .022], bar)
    box(o, [x - .008, top / 2, .083], [.004, top, .004], edge)
  }
  box(o, [.51, 1.2, .06], [.04, 2.42, .08], bar)
  // Lintel, signboard and the old tube fitting over it.
  const wide = compact ? 1.02 : 1.34, mid = compact ? .02 : -.12, from = o.children.length
  box(o, [mid, 2.45, .06], [wide, .12, .24], lintel)
  if (!compact) box(o, [mid, 2.82, .14], [wide, .62, .08], painted(1024, 480, '#b4b4b4', c => {
    c.fillStyle = 'rgba(22,22,22,.9)'; c.textAlign = 'center'; c.textBaseline = 'middle'
    const step = Math.min(200, 780 / sign.length), size = Math.round(step * .98)
    c.font = 'bold ' + size + 'px "DFKai-SB", "KaiTi", serif'; c.lineWidth = 11; c.strokeStyle = c.fillStyle
    for (const [i, ch] of [...sign].entries()) { c.fillText(ch, 190 + (i + .5) * step, 215); c.strokeText(ch, 190 + (i + .5) * step, 215) }
    c.fillStyle = 'rgba(30,30,30,.75)'; c.fillRect(40, 130, 110, 260)
    down(c, '註冊牙醫', 95, 165, 62, 46)
    c.font = 'bold 38px sans-serif'; c.fillStyle = 'rgba(30,30,30,.7)'; c.fillText('DENTAL', 330, 395)
  }))
  // The compact board is taller, leans out over the lane on two iron stays and has a torn lower lip.
  if (compact) {
    const board = shopFascia({ name: sign, side: '即影即有', latin: 'LEE MAN  PHOTO', width: 1.12, height: .73, seed: seed + 9 })
    board.position.set(mid - .06, 2.87, .2); board.rotation.x = .2; o.add(board)
    signFixings(board, { w: 1.06, h: .67, z: .0242, frame: 0, seed: seed + 3, screws: [[-.88, 1], [0, 1], [.88, 1], [-.88, -1], [0, -1], [.88, -1]] })
    // The tube's lead comes down the wall and loops into a junction box beside the board.
    box(o, [.56, 2.98, .03], [.085, .11, .045], flat('#4a3a2a', .5))
    for (const points of [[[-.13, 3.3, .25], [.1, 3.36, .2], [.38, 3.2, .12], [.55, 3.04, .05]], [[.56, 2.93, .04], [.62, 2.76, .06], [.54, 2.6, .045], [.6, 2.47, .13]]]) {
      for (let i = 1; i < points.length; i++) rod(o, points[i - 1] as [number, number, number], points[i] as [number, number, number], .006, flat('#181818', .6), 6)
    }
    for (const x of [-.52, .42]) rod(o, [x, 3.22, -.02], [x, 3.18, .24], .008, flat('#2c2c2c'), 6)
    for (let i = 0; i < 9; i++) box(o, [-.56 + i * .13 + r() * .04, 2.52 - r() * .04, .14], [.03 + r() * .07, .02 + r() * .05, .004], lintel).rotation.z = (r() - .5)
  }
  if (compact) {
    // The gate is bunched proud of the frame, its bar tops standing at odd heights; an old tube fitting caps the board.
    for (let i = 0; i < 11; i += 2) rod(o, [.14 + i * .033, .04, .125], [.14 + i * .033 + (r() - .5) * .012, 2.3 + r() * .14, .125], .007, i % 4 ? bar : edge, 6)
    // Shelves, frames and a counter show dimly through the glass.
    const inside = canvasMap(128, 320, c => {
      c.fillStyle = 'rgba(20,20,20,.55)'
      for (const y of [120, 172, 224]) { c.fillRect(6, y, 116, 5); for (let x = 10; x < 112; x += 9 + r() * 16) c.fillRect(x, y - 8 - r() * 26, 6 + r() * 12, 8 + r() * 24) }
      c.fillRect(0, 262, 128, 58); c.fillStyle = 'rgba(230,230,225,.5)'; for (let i = 0; i < 9; i++) c.fillRect(14 + r() * 90, 130 + r() * 110, 6 + r() * 16, 3 + r() * 10)
    })
    box(o, [-.13, 1.64, -.083], [.52, 1.32, .001], new T.MeshStandardMaterial({ map: inside, transparent: true, depthWrite: false, roughness: .3 }))
    joinery(o)
    box(o, [-.5, 1.12, .05], [.06, .22, .05], flat('#bdbdbd', .35, .7))
    for (const y of [1.2, 1.04]) rod(o, [-.5, y, .08], [-.5, y - .09, .11], .008, flat('#202020'), 6)
    for (const [y, sag] of [[3.34, .1], [3.45, .18]]) { rod(o, [-.8, y, .08], [-.2, y - sag, .1], .006, bar, 5); rod(o, [-.2, y - sag, .1], [.55, y - .02, .08], .006, bar, 5) }
    box(o, [-.34, 3.3, .2], [.46, .07, .09], flat('#3a3a3a', .6, .3))
    rod(o, [-.56, 3.3, .25], [-.13, 3.3, .25], .016, flat('#c8c8c8', .4), 8)
  }
  for (const part of o.children.slice(from)) part.name = 'sign'
  // Faded writing runs down the post by the door, over an old brass pull and hasp.
  box(o, [-.56, .34, .045], [.11, .2, .008], painted(96, 160, '#5c5c5c', c => down(c, '晨早七時', 48, 26, 36, 30)))
  // A drain hose and two loose leads hang by the post, and the step is wet and worn.
  for (const [x, top, sag] of [[-.79, 2.5, .03], [-.75, 2.2, -.02]]) { rod(o, [x, top, .06], [x + sag, 1.3, .08], .011, flat('#1c1c1c'), 6); rod(o, [x + sag, 1.3, .08], [x - .01, .05, .07], .011, flat('#1c1c1c'), 6) }
  box(o, [-.2, .025, .15], [1.1, .05, .2], painted(256, 64, '#4a4a4a'))
  rod(o, [-.45, .92, .05], [-.45, 1.16, .05], .012, flat('#c0c0c0', .35, .8), 8)
  box(o, [-.45, 1.2, .045], [.04, .05, .02], flat('#1c1c1c', .5, .6))
  if (!compact) rod(o, [-.8, 3.17, .2], [.3, 3.17, .2], .028, flat('#cfcfcf', .5), 8)
  for (let i = 0; i < (compact ? 0 : 9); i++) rod(o, [-.8 - r() * .1, 2.1 + r() * 1.1, .05 + r() * .2], [-1.2 - r() * .2, 2.0 + r() * 1.2, .02], .006, flat('#b0b0b0'), 5)
  // Sill and wet step.
  box(o, [-.13, .02, .05], [.66, .04, .18], flat('#4a4a4a', .5))
}

// Beads round the pane, a mid rail, butt hinges, a brass knob and kick plate, and the dead tube seen inside.
function joinery(o: T.Object3D) {
  const r = random(17)
  const timber = new T.MeshStandardMaterial({ color: '#4c4a44', roughness: .55 })
  const brass = new T.MeshStandardMaterial({ color: '#8e7440', roughness: .35, metalness: .85 })
  const glass = new T.MeshStandardMaterial({ color: '#cfd2c6', roughness: .25 })
  for (const x of [-.375, .115]) rod(o, [x, 1.0, -.066], [x, 2.29, -.066], .014, timber, 8)
  for (const y of [1.01, 1.68, 2.28]) rod(o, [-.385, y, -.064], [.125, y, -.064], y === 1.68 ? .012 : .014, timber, 8)
  for (const y of [.3, 1.2, 2.05]) rod(o, [.14, y - .06, -.035], [.14, y + .06, -.035], .014, brass, 10)
  const knob = new T.Mesh(new T.SphereGeometry(.034, 16, 12), brass)
  knob.position.set(-.34, .9, .012)
  o.add(knob)
  rod(o, [-.34, .9, -.05], [-.34, .9, .006], .012, brass, 10)
  box(o, [-.13, .16, -.056], [.48, .2, .012], brass)
  for (const x of [-.34, .08]) for (const y of [.09, .23]) rod(o, [x, y, -.052], [x, y, -.042], .008, brass, 8)
  rod(o, [-.32, 2.0, -.06], [.06, 2.2, -.06], .016, glass, 12)
  for (const [x, y] of [[-.34, 1.99], [.08, 2.21]]) rod(o, [x, y - .011, -.06], [x + .03, y + .005, -.06], .024, timber, 10)
  // Cloth on a hanger rail behind the glass: the shop takes pictures of garments.
  const hems = ['#54413c', '#3f4a52', '#6a6250', '#4a3f4c', '#5a5a56']
  rod(o, [-.36, 1.55, -.073], [.1, 1.55, -.073], .006, brass, 6)
  hems.forEach((tone, i) => {
    const x = -.31 + i * .09, drop = .34 + r() * .14
    const shape = new T.Shape([[-.012, 0], [.012, 0], [.042, -.05], [.033, -drop], [-.033, -drop], [-.042, -.05]].map(([a, b]) => new T.Vector2(a, b)))
    const coat = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .006, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 }),
      new T.MeshStandardMaterial({ color: tone, roughness: .95 }))
    coat.position.set(x, 1.52, -.078)
    o.add(coat)
  })
}
