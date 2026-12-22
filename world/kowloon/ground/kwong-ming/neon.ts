import * as T from 'three'
import { box, glow, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { salonTubes, strokeGlow } from '../../shops/barber/salon-tubes'
import { trunkX, trunkY } from './end-runs'

function lettering(text: string, jade: boolean) {
  const r = random(jade ? 271 : 938)
  const salon = !jade && text === '\u6c38\u5b89\u7406\u9aee'
  const map = canvasMap(384, 1152, c => {
    c.fillStyle = jade ? '#24453b' : salon ? '#252e2b' : '#321311'
    c.fillRect(0, 0, 384, 1152)
    if (salon) {
      const reflected = c.createLinearGradient(0, 0, 384, 0)
      reflected.addColorStop(0, '#121817')
      reflected.addColorStop(.20, '#683328')
      reflected.addColorStop(.48, '#472622')
      reflected.addColorStop(.82, '#92503a')
      reflected.addColorStop(1, '#241c1b')
      c.fillStyle = reflected
      c.fillRect(0, 0, 384, 1152)
      const recess = c.createLinearGradient(0, 0, 0, 1152)
      recess.addColorStop(0, '#121716ef')
      recess.addColorStop(.10, '#12171600')
      recess.addColorStop(.88, '#12171600')
      recess.addColorStop(1, '#121716e0')
      c.fillStyle = recess
      c.fillRect(0, 0, 384, 1152)
    }
    if (jade) {
      for (const x of [103, 277]) {
        c.save()
        c.translate(x, x === 103 ? 543 : 607)
        c.scale(1, 3.8)
        const wash = c.createRadialGradient(0, 0, 10, 0, 0, 195)
        wash.addColorStop(0, '#66d5ad')
        wash.addColorStop(0.73, '#47b68e9a')
        wash.addColorStop(1, '#267e6100')
        c.fillStyle = wash
        c.fillRect(-195, -195, 390, 390)
        c.restore()
      }
      c.strokeStyle = '#123c31'
      c.lineWidth = 6
      c.strokeRect(19, 22, 346, 1108)
    }
    c.font = (jade ? 'bold ' : '') + '226px "Microsoft JhengHei", "PingFang TC", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    for (const [i, letter] of Array.from(text).entries()) {
      const y = 65 + (i + .5) * 1022 / text.length
      if (jade) {
        c.fillStyle = '#10322e'
        c.fillText(letter, 192, y)
      } else if (salon) {
        c.globalAlpha = .85
        strokeGlow(c, i)
        c.globalAlpha = 1
      } else {
        c.fillStyle = '#ffad76'
        c.fillText(letter, 192, y)
      }
    }
    c.shadowBlur = 0
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = i % 4 ? '#251b1636' : '#ffc4841a'
      c.fillRect(384 * r(), 1152 * r(), 1 + r() * 2, r() * 9)
    }
  })
  return new T.MeshBasicMaterial({ map, color: new T.Color().setScalar(jade ? 1.85 : salon ? 1.15 : 2.4) })
}

export function neon(text: string, width: number, height: number, jade: boolean) {
  const sign = new T.Group()
  const wall = jade ? 1 : -1
  const steel = aged('#574e43')
  const salon = !jade && text === '\u6c38\u5b89\u7406\u9aee'
  const frame = aged(jade ? '#486359' : salon ? '#4c4940' : '#792e23')
  const w = width / 2, h = height / 2
  const edge = wall * (w + .015)
  const feedX = wall * .36
  const feedY = h + (jade ? 2.395 : trunkY) - 2.525
  const socket = h - .27
  box(sign, [edge, socket, 0], [.052, .106, .082], steel)
  wire(sign, [[edge, socket, 0], [feedX, socket - .036, .033],
    [feedX, socket + .035, .076], [feedX, feedY, .09]], .011, '#28221d')
  if(!jade) rod(sign,[feedX,feedY,.09],[-trunkX+.55,feedY,.09],.011,steel)
  rod(sign, [feedX, feedY, .067], [feedX, feedY, .113], .041, steel)
  rod(sign, [edge, h - .42, 0], [wall * .414, h - .09, 0], .019, steel)
  box(sign, [wall * .405, h - .11, 0], [.032, .19, .105], steel)

  const material = lettering(text, jade)
  if (salon) {
    const letters = new T.Group()
    salonTubes(letters, width, height)
    const glass = new T.MeshPhongMaterial({
      color: '#ad3926', emissive: '#ff783e', emissiveIntensity: 1.65, userData: { lamp: true },
      specular: '#ffceaa', shininess: 55,
    })
    for (const stroke of letters.children) {
      if (stroke instanceof T.Mesh && stroke.material instanceof T.MeshBasicMaterial)
        stroke.material = glass
    }
    sign.add(letters)
  }
  const tube = glow('#ff4324', salon ? .72 : 4)
  for (const side of [-1, 1]) {
    const panel = new T.Mesh(new T.PlaneGeometry(width, height), material)
    panel.rotation.y = side < 0 ? Math.PI : 0
    panel.position.z = side * .064
    sign.add(panel)
    const z = side * .098
    for (const end of [-1, 1]) {
      const rimDepth = salon ? .064 : .016
      const rimZ = side * (salon ? .084 : .068)
      box(sign, [end * (w + .008), 0, rimZ], [.02, height + .018, rimDepth], frame)
      box(sign, [0, end * (h + .004), rimZ], [width - .011, .02, rimDepth], frame)
      for (const y of [-h + .047, 0, h - .047])
        rod(sign, [end * (w + .008), y, rimZ + side * rimDepth / 2],
          [end * (w + .008), y, rimZ + side * (rimDepth / 2 + .005)], .006, steel, 6)
      if (jade) continue
      const x = end * (w - .025)
      const top = h - .029
      for (const y of [-top + .075, 0, top - .075])
        rod(sign, [x, y, side * .064], [x, y, z], .009, '#46342e')
      for (const dir of [-1, 1]) {
        const y = dir * top
        wire(sign, [[end * .015, y, side * .064], [end * .024, y, z],
          [x - end * .043, y, z], [x - end * .016, y - dir * .009, z],
          [x - end * .004, y - dir * .024, z],
          [x, y - dir * .045, z]], .007, tube)
      }
      rod(sign, [x, -top + .045, z], [x, top - .045, z], .007, tube)
    }
  }
  return sign
}
