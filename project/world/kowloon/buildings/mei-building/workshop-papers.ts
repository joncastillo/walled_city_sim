// The things fixed to the sewing workshop's walls: a porcelain fuse board, a tear-off calendar, the order slips on
// their nail, the two lavatory switches and a notice about water. Positions are in the shell's 2/F frame, as
// workshop-wear.ts uses it. The shop's name, orders and notice are invented.
import * as T from 'three'
import { age, cloth, flat, material, Parts, texture, write, type XYZ } from '../../../../components/props/parts'

const serif = '"Noto Serif CJK TC", "Songti TC", serif'
const printed = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void) =>
  material('sh3-paper-' + key, () => new T.MeshStandardMaterial({ roughness: .85, side: T.DoubleSide, map: texture(w, h, key.length * 53 + key.charCodeAt(0), (c, r) => { draw(c, r); age(c, r, w, h, .6) }) }))

const calendar = () => printed('calendar', 360, 520, (c, r) => {
  c.fillStyle = '#e8dfc4'; c.fillRect(0, 0, 360, 520)
  c.fillStyle = '#a32a20'; c.fillRect(10, 10, 340, 130)
  write(c, '永安布行', 62, 62, 66, 79, false, '#f2d890')
  c.fillStyle = '#f2d890'; c.textAlign = 'center'; c.font = `26px ${serif}`; c.fillText('各款布疋　價廉物美', 180, 126)
  // The thick pad of daily leaves below the backing card.
  for (let i = 7; i >= 0; i--) { c.fillStyle = i % 2 ? '#cfc6aa' : '#f1ead4'; c.fillRect(30 + i, 166 + i * 2, 300, 324) }
  c.fillStyle = '#1f5a37'; c.textAlign = 'center'
  c.font = `bold 34px ${serif}`; c.fillText('一九八九年 十二月', 180, 214)
  c.font = 'bold 170px "Times New Roman", serif'; c.fillText('18', 180, 370)
  c.font = `bold 32px ${serif}`; c.fillText('星期一', 180, 428)
  c.fillStyle = '#2b2620'; c.font = `22px ${serif}`; c.fillText('農曆十一月廿一　宜裁衣', 180, 470)
  for (let x = 40; x < 320; x += 9) { c.fillStyle = 'rgba(60,40,20,.5)'; c.fillRect(x, 170, 5, 2) }
})

const slip = (n: number) => printed('slip' + n, 180, 250, (c, r) => {
  c.fillStyle = ['#ddd2b0', '#cdbc90', '#e0dac8', '#cfae92'][n]; c.fillRect(0, 0, 180, 250)
  c.strokeStyle = 'rgba(60,90,150,.4)'
  for (let y = 60; y < 240; y += 30) { c.beginPath(); c.moveTo(12, y); c.lineTo(168, y); c.stroke() }
  c.fillStyle = '#232a4a'; c.textAlign = 'left'
  c.font = `bold 30px ${serif}`; c.fillText(['訂單', '收據', '尺寸', '欠數'][n], 16, 40)
  c.font = `22px ${serif}`
  const lines = [['恤衫 三打', '西褲 廿條', '交貨：週五', '訂金 $200'], ['白扣布 五碼', '拉鍊 四打', '共 $86.5', '陳記'], ['胸 36　腰 29', '袖長 23', '裙長 25', '李太'], ['福記 $140', '明記 $65', '房租 廿號', '電費']][n]
  lines.forEach((line, i) => { c.save(); c.translate(18 + r() * 8, 86 + i * 34); c.rotate((r() - .5) * .04); c.fillText(line, 0, 0); c.restore() })
  if (n === 1) { c.strokeStyle = 'rgba(160,30,20,.7)'; c.lineWidth = 4; c.beginPath(); c.arc(130, 205, 26, 0, 7); c.stroke(); c.fillStyle = 'rgba(160,30,20,.7)'; c.fillText('付訖', 108, 213) }
})

const notice = () => printed('notice', 240, 340, c => {
  c.fillStyle = '#ddd4b4'; c.fillRect(0, 0, 240, 340)
  c.strokeStyle = '#8d2f28'; c.lineWidth = 6; c.strokeRect(10, 10, 220, 320)
  write(c, '節約用水', 165, 74, 54, 66, true, '#8d2f28')
  write(c, '用後關掣', 80, 74, 54, 66, true, '#1f1a14')
  c.fillStyle = '#1f1a14'; c.font = `18px ${serif}`; c.textAlign = 'center'; c.fillText('業主啟', 34, 300)
})

export function workshopPapers(shell: T.Object3D) {
  const p = new Parts()
  const porcelain = flat('#dcd8c6', .2), bakelite = flat('#231a14', .35), brass = flat('#9a7a3a', .35, .7), timber = flat('#4a2f1c', .6), wire = flat('#1f1d1a', .6)
  const screw = (at: XYZ) => p.ball(brass, [.008, .008, .005], at, 8)

  // Fuse board: three porcelain rewireable fuses with their pull-out carriers, on a varnished board.
  const n = -2.03, board: XYZ = [-3.5, 7.2, n + .012]
  p.box(timber, [.27, .21, .022], board, .006)
  for (const x of [-3.565, -3.5, -3.435]) {
    p.box(porcelain, [.05, .1, .022], [x, 7.21, n + .034], .008)
    p.box(porcelain, [.036, .052, .022], [x, 7.21, n + .054], .009)
    p.box(porcelain, [.02, .014, .016], [x, 7.21, n + .07], .004)
    for (const y of [7.173, 7.247]) screw([x, y, n + .047])
  }
  for (const x of [-3.62, -3.38]) for (const y of [7.11, 7.29]) screw([x, y, n + .025])
  p.add(brass, new T.BoxGeometry(.2, .01, .004), [-3.5, 7.128, n + .025])
  // Both runs end in round boxes on the conduit under the slab (tools-project/blender/b1/shell2f.py), short of the
  // stair doorway.
  p.cord(wire, [[-3.565, 7.26, n + .03], [-3.58, 7.42, n + .012], [-3.56, 7.75, n + .008], [-3.65, 7.9, n + .01], [-3.66, 7.975, n + .018]], .006)
  p.cord(wire, [[-3.435, 7.26, n + .03], [-3.41, 7.36, n + .01], [-3.2, 7.38, n + .008], [-2.93, 7.37, n + .008], [-2.84, 7.44, n + .008], [-2.83, 7.7, n + .008], [-2.832, 7.975, n + .018]], .005)
  for (const x of [-3.66, -2.832]) {
    p.add(bakelite, new T.CylinderGeometry(.036, .04, .034, 20).rotateX(Math.PI / 2), [x, 7.98, n + .021])
    for (const dx of [-.018, .018]) screw([x + dx, 7.98, n + .038])
  }
  // Tin clips holding the long run down.
  for (const [x, y, turn] of [[-3.2, 7.38, 0], [-2.83, 7.6, Math.PI / 2], [-3.565, 7.64, Math.PI / 2]])
    p.add(brass, new T.BoxGeometry(.008, .026, .006).rotateZ(turn), [x, y, n + .013])

  p.add(calendar(), new T.PlaneGeometry(.19, .275), [-3.93, 6.93, n + .008])
  p.box(brass, [.195, .01, .008], [-3.93, 7.07, n + .011], .002)
  screw([-3.93, 7.085, n + .012])
  // The slips, each curling off the one behind.
  for (let i = 0; i < 4; i++) p.add(slip(i), cloth(.082, .114, .5, .004).rotateZ((i - 1.5) * .09), [-4.14 - i * .014, 7.045 - i * .022, n + .006 + i * .004])
  p.bar(flat('#5e4434', .5, .6), [-4.158, 7.025, n], [-4.158, 7.03, n + .03], .0025)

  // South wall: two round tumbler switches on their block, the notice above them.
  const f = 1.8
  p.box(timber, [.09, .155, .018], [-5, 6.87, f - .01], .006)
  for (const [y, tip] of [[6.905, .5], [6.835, -.45]]) {
    p.add(bakelite, new T.CylinderGeometry(.028, .031, .014, 24).rotateX(Math.PI / 2), [-5, y, f - .025])
    p.ball(bakelite, [.04, .04, .024], [-5, y, f - .032])
    p.bar(brass, [-5, y, f - .04], [-5, y + tip * .045, f - .062], .0042, .0032, 8)
    p.ball(brass, [.011, .011, .011], [-5, y + tip * .045, f - .062], 8)
  }
  p.cord(wire, [[-5, 6.945, f - .012], [-5.004, 7.3, f - .007], [-4.996, 7.7, f - .007], [-5, 8.05, f - .01]], .006)
  for (const y of [7.1, 7.45, 7.8]) p.box(flat('#3a332b', .5, .5), [.028, .012, .008], [-5, y, f - .01], .002)
  p.add(notice(), new T.PlaneGeometry(.12, .17).rotateY(Math.PI).rotateZ(.03), [-5.085, 7.19, f - .006])

  const made = p.group()
  made.traverse(o => { o.userData.excludeFromBake = true })
  shell.add(made)
}
