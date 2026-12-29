import { studioFrame } from './studio-frame'
import { signFixings } from '../../signs/fixings'
import * as T from 'three'
import { box, rod, random } from '../../../../engine/objects'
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
  box(o, [-.13, compact ? .503 : .5, -.085], [.52, compact ? .884 : .94, .02], painted(256, 448, '#8e8e86', c => {
    // Small glazed tiles laid one by one: no two the same white, a few cracked, two gone to the bare bedding.
    const step = 25.6
    for (let j = 0; j < 18; j++) for (let i = 0; i < 10; i++) {
      const x = i * step + 1.5, y = j * step + 1.5, side = step - 3, v = 168 + r() * 52 - j * 1.6
      if ((i === 7 && j === 14) || (i === 1 && j === 9)) { c.fillStyle = '#55504a'; c.fillRect(x - 1, y - 1, side + 2, side + 2); continue }
      c.fillStyle = `rgb(${v | 0},${v | 0},${v * .94 | 0})`; c.fillRect(x, y, side, side)
      c.fillStyle = 'rgba(255,255,252,.45)'; c.fillRect(x, y, side, 2); c.fillRect(x, y, 2, side)
      c.fillStyle = 'rgba(30,26,20,.4)'; c.fillRect(x, y + side - 2, side, 2); c.fillRect(x + side - 2, y, 2, side)
      if (r() < .08) { c.strokeStyle = 'rgba(40,32,24,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r() * side, y); c.lineTo(x + r() * side, y + side * .5); c.lineTo(x + r() * side, y + side); c.stroke() }
    }
    const foot = c.createLinearGradient(0, 250, 0, 448); foot.addColorStop(0, 'rgba(60,46,28,0)'); foot.addColorStop(1, 'rgba(52,38,22,.72)')
    c.fillStyle = foot; c.fillRect(0, 250, 256, 198)
  }))
  const bar = flat('#242424', .55, .55)
  if (compact) {
    studioFrame(o, seed)
  } else {
    for (const x of [-.41, .15]) box(o, [x, 1.17, -.07], [.055, 2.34, .05], frame)
    for (const y of [.02, .98, 2.32]) box(o, [-.13, y, -.07], [.56, .06, .05], frame)
    // Folded scissor gate: tall flat bars stacked close together.
    const edge = flat('#6a6a6a', .5, .6)
    for (let i = 0; i < 11; i++) {
      const x = .14 + i * .033, top = 2.34 + (i % 3) * .012
      box(o, [x, top / 2, .07], [.019, top, .022], bar)
      box(o, [x - .008, top / 2, .083], [.004, top, .004], edge)
    }
    box(o, [.51, 1.2, .06], [.04, 2.42, .08], bar)
    // Pivot links bunched between the bars, rusted where water lies on them.
    const rusty = flat('#6a4028', .7, .4)
    for (const y of [.22, .86, 1.52, 2.14]) for (let i = 0; i < 10; i++) {
      const link = box(o, [.156 + i * .033, y + (i % 2 ? .014 : -.014), .0845], [.034, .012, .006], i % 3 ? bar : rusty)
      link.rotation.z = i % 2 ? .9 : -.9
      rod(o, [.14 + i * .033, y + (i % 2 ? .028 : -.028), .082], [.14 + i * .033, y + (i % 2 ? .028 : -.028), .092], .0065, i % 4 ? edge : rusty, 8)
    }
  }
  box(o, [-.36, 1.02, -.02], [.035, .22, .04], flat('#b4b4b4', .4, .7))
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
    // The studio behind the glass: a shelf of framed portraits, a lamp and the counter, warm and dim.
    const inside = canvasMap(512, 1280, c => {
      c.scale(2, 2)
      const wall = c.createRadialGradient(176, 130, 10, 150, 220, 430)
      wall.addColorStop(0, '#d9bd86'); wall.addColorStop(.35, '#8a7250'); wall.addColorStop(1, '#2a241c')
      c.fillStyle = wall; c.fillRect(0, 0, 256, 640)
      const portrait = (x: number, y: number, w: number, h: number) => {
        c.fillStyle = ['#3a2416', '#8a6a30', '#1c1a18'][Math.floor(r() * 3)]; c.fillRect(x, y, w, h)
        c.fillStyle = '#d6cfbc'; c.fillRect(x + 4, y + 4, w - 8, h - 8)
        c.save()
        c.beginPath()
        c.rect(x + 8, y + 8, w - 16, h - 16)
        c.clip()
        const backdrop = c.createRadialGradient(x + w * .4, y + h * .38, 0, x + w / 2, y + h / 2, h * .55)
        backdrop.addColorStop(0, '#c2b6a0')
        backdrop.addColorStop(1, '#4a4540')
        c.fillStyle = backdrop
        c.fillRect(x, y, w, h)
        // One sitter, a couple or a family, at different heights, under different hair.
        const sitters = w > 52 ? 3 : w > 46 ? 2 : 1
        for (let k = 0; k < sitters; k++) {
          const px = x + w * (k + 1) / (sitters + 1) + (r() - .5) * 5, py = y + h * (.36 + r() * .18), R = Math.min(w / (sitters * 3 + 2), h * .15)
          c.fillStyle = ['#2c2620', '#4a3a30', '#1a1614', '#5c5248'][Math.floor(r() * 4)]
          c.beginPath(); c.moveTo(px - R * 2, y + h - 8); c.quadraticCurveTo(px - R * 1.7, py + R, px, py + R * .8); c.quadraticCurveTo(px + R * 1.7, py + R, px + R * 2, y + h - 8); c.fill()
          const face = c.createRadialGradient(px - R * .27, py - R * .17, 0, px, py, R)
          face.addColorStop(0, '#efdbbc')
          face.addColorStop(.6, '#b69679')
          face.addColorStop(1, '#624636')
          c.fillStyle = face
          c.beginPath()
          c.ellipse(px, py, R * .72, R * .9, (r() - .5) * .3, 0, 7)
          c.fill()
          c.fillStyle = '#1c1612'; c.beginPath(); c.ellipse(px, py - R * .45, R * (.8 + r() * .3), R * (.55 + r() * .35), (r() - .5) * .4, Math.PI * .92, Math.PI * 2.08); c.fill()
          c.fillStyle = 'rgba(49,30,19,.75)'
          for (const dx of [-.37, .15]) c.fillRect(px + dx * R, py, .22 * R, .11 * R)
          c.fillRect(px - .18 * R, py + .46 * R, .36 * R, .08 * R)
        }
        c.restore()
      }
      // Keep a full mount around every print, even at the end of a row.
      for (const [y, tall] of [[88, 74], [196, 62]]) {
        for (let x = 14; x <= 200;) {
          const wide = Math.min(40 + r() * 20, 240 - x)
          portrait(x, y + (y < 100 ? r() * 14 : 0), wide, tall)
          x += wide + 9 + r() * 8
        }
      }
      c.fillStyle = '#3c2a18'; c.fillRect(0, 258, 256, 9); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 267, 256, 12)
      // The counter with its glass top, and boxes of film on it.
      c.fillStyle = '#4a3420'; c.fillRect(0, 470, 256, 170); c.fillStyle = '#b8a47c'; c.fillRect(0, 466, 256, 6)
      for (let x = 20; x < 240; x += 58) { c.strokeStyle = 'rgba(16,10,4,.7)'; c.lineWidth = 4; c.strokeRect(x, 492, 46, 120) }
      for (const [x, w, h, tone] of [[30, 34, 22, '#b8942c'], [64, 30, 32, '#8c3426'], [170, 46, 18, '#3c5a4a']] as const) { c.fillStyle = tone; c.fillRect(x, 466 - h, w, h) }
    })
    box(o, [-.13, 1.64, -.0835], [.52, 1.32, .001], new T.MeshStandardMaterial({ map: inside, emissive: '#ffffff', emissiveMap: inside, emissiveIntensity: .2, roughness: .25 }))
    // Glare, wiped arcs and finger grease lie on the glass itself.
    const pane = canvasMap(256, 640, c => {
      for (const [x, wide, a] of [[20, 46, .16], [96, 16, .1], [190, 70, .07]]) { c.fillStyle = `rgba(214,224,230,${a})`; c.beginPath(); c.moveTo(x + 90, 0); c.lineTo(x + 90 + wide, 0); c.lineTo(x + wide - 60, 640); c.lineTo(x - 60, 640); c.fill() }
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(190,180,156,${r() * .3})`; c.beginPath(); c.arc(r() * 256, 640 - r() * r() * 640, r() * r() * 3, 0, 7); c.fill() }
      for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(200,190,170,.07)'; c.beginPath(); c.ellipse(40 + r() * 60, 420 + r() * 90, 5 + r() * 9, 7 + r() * 12, r(), 0, 7); c.fill() }
      // A card in the window: open for business.
      c.fillStyle = '#d8ceb0'; c.fillRect(150, 300, 74, 96); c.fillStyle = '#9a2418'; c.font = 'bold 34px "KaiTi", "DFKai-SB", serif'; c.textAlign = 'center'; c.fillText('\u71df\u696d', 187, 342); c.fillText('\u4e2d', 187, 382)
    })
    box(o, [-.13, 1.64, -.062], [.52, 1.32, .0004], new T.MeshStandardMaterial({ map: pane, transparent: true, depthWrite: false, roughness: .12 }))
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
  box(o, [compact ? -.126 : -.2, .025, .15], [compact ? 1.228 : 1.1, .05, .2], painted(256, 64, '#4a4a4a'))
  rod(o, [-.45, .92, .05], [-.45, 1.16, .05], .012, flat('#c0c0c0', .35, .8), 8)
  box(o, [-.45, 1.2, .045], [.04, .05, .02], flat('#1c1c1c', .5, .6))
  if (!compact) rod(o, [-.8, 3.17, .2], [.3, 3.17, .2], .028, flat('#cfcfcf', .5), 8)
  for (let i = 0; i < (compact ? 0 : 9); i++) rod(o, [-.8 - r() * .1, 2.1 + r() * 1.1, .05 + r() * .2], [-1.2 - r() * .2, 2.0 + r() * 1.2, .02], .006, flat('#b0b0b0'), 5)
  // Sill and wet step.
  box(o, [-.13, .02, compact ? .003 : .05], [.66, .04, compact ? .092 : .18], flat('#4a4a4a', .5))
}

// Beads round the pane, a mid rail, butt hinges, a brass knob and kick plate, and the dead tube seen inside.
function joinery(o: T.Object3D) {
  const r = random(17)
  const timber = new T.MeshStandardMaterial({ color: '#4c4a44', roughness: .55 })
  const brass = new T.MeshStandardMaterial({ color: '#8e7440', roughness: .35, metalness: .85 })
  const glass = new T.MeshStandardMaterial({ color: '#cfd2c6', roughness: .25 })
  for (const x of [-.375, .115]) rod(o, [x, 1.0, -.066], [x, 2.29, -.066], .014, timber, 8)
  for (const y of [1.01, 1.68, 2.28]) rod(o, [-.385, y, -.064], [.125, y, -.064], y === 1.68 ? .012 : .014, timber, 8)
  for (const y of [.3, 1.2, 2.05]) rod(o, [.16, y - .06, -.030], [.16, y + .06, -.030], .014, brass, 10)
  const knob = new T.Mesh(new T.SphereGeometry(.034, 16, 12), brass)
  knob.position.set(-.34, .9, .012)
  o.add(knob)
  rod(o, [-.34, .9, -.05], [-.34, .9, .006], .012, brass, 10)
  box(o, [-.13, .16, -.056], [.48, .2, .012], brass)
  for (const x of [-.34, .08]) for (const y of [.09, .23]) rod(o, [x, y, -.052], [x, y, -.042], .008, brass, 8)
  rod(o, [-.32, 2.225, -.06], [.06, 2.245, -.06], .016, glass, 12)
  for (const [x, y] of [[-.34, 2.224], [.05, 2.245]]) rod(o, [x, y, -.06], [x + .03, y + .0016, -.06], .022, timber, 10)
  // Cloth on a hanger rail behind the glass: the studio lends garments to be photographed in.
  const hems = ['#6a2c26', '#3f4a5a', '#8a7a58', '#46384a', '#5a5a52']
  rod(o, [-.36, 1.55, -.073], [.1, 1.55, -.073], .006, brass, 6)
  hems.forEach((tone, i) => {
    const x = -.31 + i * .09, drop = .34 + r() * .14, wide = .045
    const shape = new T.Shape([[-.009, -.012], [.009, -.012], [wide, -.045], [wide + .016, -drop * .62], [wide - .001, -drop * .64], [.033, -.11], [.039, -drop], [.012, -drop - .012], [-.015, -drop + .004], [-.039, -drop], [-.033, -.11], [-wide + .001, -drop * .64], [-wide - .016, -drop * .62], [-wide, -.045]].map(([a, b]) => new T.Vector2(a, b)))
    // Folds fall from the shoulders; the collar and the front opening are darker.
    const map = canvasMap(128, 128, c => {
      c.fillStyle = tone; c.fillRect(0, 0, 128, 128)
      for (let k = 0; k < 14; k++) { const at = r() * 128; c.fillStyle = k % 2 ? 'rgba(0,0,0,.3)' : 'rgba(255,240,215,.16)'; c.fillRect(at, 20 + r() * 40, 3 + r() * 9, 128) }
      for (let k = 0; k < 700; k++) { c.fillStyle = `rgba(0,0,0,${r() * .25})`; c.fillRect(r() * 128, r() * 128, 1.5, 1.5) }
    })
    // Extruded uv is in metres: one picture spans the coat.
    map.repeat.set(7, 2.2); map.offset.set(.5, 1)
    const coat = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .004, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2 }),
      new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .95, emissive: tone, emissiveIntensity: .06 }))
    coat.position.set(x, 1.535, -.0745)
    o.add(coat)
    for (const [a, b] of [[[0, .016], [0, -.012]], [[0, -.012], [-.028, -.034]], [[0, -.012], [.028, -.034]], [[0, -.04], [0, -drop + .02]]] as const)
      rod(o, [x + a[0], 1.535 + a[1], -.0665], [x + b[0], 1.535 + b[1], -.0665], .0018, brass, 5)
  })
}
