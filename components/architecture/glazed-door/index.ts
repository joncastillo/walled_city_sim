import * as T from 'three'
import { box, rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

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
    c.save(); c.translate(130, 110); c.rotate(-.5); c.shadowColor = '#fff'; c.shadowBlur = 30; c.fillStyle = '#f6f6f6'; c.fillRect(-130, -16, 260, 32); c.restore()
  }), emissive: '#ffffff', emissiveIntensity: compact ? .025 : .12, roughness: .2, color: compact ? '#9aa096' : '#ffffff' }))
  box(o, [-.13, 2.1, -.082], [.44, .07, .006], new T.MeshBasicMaterial({ color: compact ? '#8f948a' : '#e8e8e8' })).rotation.z = .5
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
  box(o, [mid, 2.82, .14], [wide, .62, .08], painted(1024, 480, '#b4b4b4', c => {
    c.fillStyle = 'rgba(22,22,22,.9)'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 200px "KaiTi", "DFKai-SB", serif'
    for (const [i, ch] of [...sign].entries()) c.fillText(ch, 270 + i * Math.min(200, 700 / sign.length), 220)
    c.fillStyle = 'rgba(30,30,30,.75)'; c.fillRect(40, 130, 110, 260)
    down(c, '註冊牙醫', 95, 165, 62, 46)
    c.font = 'bold 38px sans-serif'; c.fillStyle = 'rgba(30,30,30,.7)'; c.fillText('DENTAL', 330, 395)
  }))
  for (const part of o.children.slice(from)) part.name = 'sign'
  if (!compact) rod(o, [-.8, 3.17, .2], [.3, 3.17, .2], .028, flat('#cfcfcf', .5), 8)
  for (let i = 0; i < (compact ? 0 : 9); i++) rod(o, [-.8 - r() * .1, 2.1 + r() * 1.1, .05 + r() * .2], [-1.2 - r() * .2, 2.0 + r() * 1.2, .02], .006, flat('#b0b0b0'), 5)
  // Sill and wet step.
  box(o, [-.13, .02, .05], [.66, .04, .18], flat('#4a4a4a', .5))
}
