import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/surfaces'
import { worn } from '../../../materials/surfaces'

function noticePaper(title: string, chinese: string, seed: number) {
  const map = canvasMap(512, 640, (c) => {
    c.fillStyle = '#d8cfb5'
    c.fillRect(0, 0, 512, 640)
    c.fillStyle = '#e5dfc9'
    c.fillRect(12, 9, 488, 620)
    c.fillStyle = '#252720'
    c.textAlign = 'center'
    c.font = 'bold 25px Arial'
    c.fillText('URBAN SERVICES DEPARTMENT', 256, 72)
    c.fillStyle = '#8d2922'
    c.font = 'bold 54px Arial'
    c.fillText(title, 256, 144)
    c.fillStyle = '#282820'
    c.font = 'bold 24px Arial'
    c.fillText('PLEASE READ THIS NOTICE', 256, 194)
    c.font = 'bold 40px sans-serif'
    Array.from(chinese).forEach((ch, i) => c.fillText(ch, 256, 280 + i * 48))
    c.font = '19px Arial'
    c.fillText('Residents are requested to observe', 256, 493)
    c.fillText('the regulations in this area.', 256, 523)
    c.strokeStyle = '#817966'
    c.lineWidth = 3
    c.strokeRect(18, 16, 476, 606)
    let n = seed
    const rand = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = rand() > 0.5 ? '#68593b20' : '#fff8df30'
      c.fillRect(rand() * 512, rand() * 640, 1 + rand() * 4, 1 + rand() * 6)
    }
  })
  return new T.Mesh(new T.PlaneGeometry(0.37, 0.49), new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
}

export function notice() {
  const g = new T.Group()
  const metal = worn('shutter', 412)
  box(g, [0, 0, -0.025], [0.64, 0.94, 0.07], metal)
  box(g, [0, 0, 0.016], [0.59, 0.89, 0.018], '#444641')
  const upper = noticePaper('WARNING', '\u6bd2\u9f20\u51fa\u6c92\u6ce8\u610f', 82)
  upper.scale.set(1.25, 1.08, 1)
  upper.position.set(0, 0.22, 0.03)
  g.add(upper)
  const lower = noticePaper('NO TRESPASSING', '\u4e0d\u5f97\u9032\u5165', 193)
  lower.scale.set(0.94, 0.78, 1)
  lower.position.set(0, -0.29, 0.031)
  g.add(lower)
  for (const y of [-0.43, 0.43]) for (const x of [-0.27, 0.27]) {
    rod(g, [x, y, 0.034], [x, y, 0.045], 0.012, '#a89a79', 8)
    box(g, [x, y, 0.046], [0.009, 0.009, 0.003], '#403d35')
  }
  for (const x of [-0.19, 0.03, 0.22]) box(g, [x, 0.02, 0.031], [0.018, 0.06, 0.002], '#827a65')
  return g
}
