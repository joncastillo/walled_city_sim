import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { tag } from '../../../engine/tag'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { infill } from './infill'
import { lots } from './lots'
import { fromPlan, type Plan } from './plan'
import { shops } from './shops'

// Where each road front meets the pavement: a damp-stained plinth up to the doorway, a party-wall pier where one
// building ends and the next begins, and a street number beside the opening. The fronts and their widths come from
// the traced lots and the inferred infill. Plinths, piers and numbering are inferred.
function fronts() {
  const all = [...lots.map(l => ({ id: l.id, poly: l.poly.map(fromPlan) })), ...infill()]
  return all.flatMap(({ id, poly }) => {
    let area = 0
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1] })
    return poly.flatMap((a, i) => {
      const b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1])
      // The outward side follows from the winding; only faces that look at the road count.
      const s = area < 0 ? -1 : 1, n: Plan = [(b[1] - a[1]) / L * s, -(b[0] - a[0]) / L * s]
      if (L < 1.4 || n[1] > -.9 || Math.max(a[1], b[1]) > 3) return []
      const shop = shops.some(sh => sh.lot === id && Math.abs((a[0] + b[0]) / 2 - sh.x) < L / 2 + .3 && Math.abs((a[1] + b[1]) / 2 - sh.z) < .6)
      return [{ a, b, n, L, shop }]
    })
  }).sort((p, q) => p.a[0] + p.b[0] - q.a[0] - q.b[0])
}

function numberPlate(n: number) {
  return new T.MeshStandardMaterial({ roughness: .35, metalness: .25, map: canvasMap(128, 96, c => {
    const r = random(n * 31)
    c.fillStyle = '#1f3f6e'; c.fillRect(0, 0, 128, 96)
    c.strokeStyle = '#e8e4d4'; c.lineWidth = 5; c.strokeRect(7, 7, 114, 82)
    c.fillStyle = '#efebdc'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 56px Arial'
    c.fillText(String(n), 64, 51)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 5 ? 'rgba(46,36,20,.3)' : 'rgba(120,58,24,.8)'
      const edge = i % 5 ? r() * 96 : (r() < .5 ? r() * 9 : 87 + r() * 9)
      c.fillRect(r() * 128, edge, 1 + r() * 4, 1 + r() * 3)
    }
  }) })
}

export function buildingLine(low: boolean) {
  const g = new T.Group(), r = random(5107)
  const plinth = [wallFinish('cement', 23, '#6f6b60'), wallFinish('bare', 29, '#7b7265')]
  const pier = [wallFinish('cement', 37, '#8b8373'), wallFinish('exterior', 41, '#77705f'), wallFinish('cement', 43, '#9a8f7a')]
  const iron = new T.MeshStandardMaterial({ color: '#46423a', roughness: .65, metalness: .5 })
  const ground = .09
  fronts().forEach((f, i) => {
    if (f.shop) return // The modelled shops build their own feet.
    const part = new T.Group()
    const mid = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], yaw = Math.atan2(f.n[0], f.n[1]) + Math.PI
    part.position.set(mid[0], 0, mid[1])
    part.rotation.y = yaw
    // Local -z looks at the road and x runs along the front.
    const half = f.L / 2, open = Math.min(f.L - .8, 3.4) / 2 + .14, h = .24 + r() * .22, skin = plinth[i % 2]
    for (const s of [-1, 1]) {
      const long = half - open - .1
      if (long > .12) {
        const x = s * (open + long / 2)
        box(part, [x, ground + h / 2, -.035], [long, h, .07], skin)
        box(part, [x, ground + h + .018, -.04], [long, .036, .09], skin)
        // A weep pipe through the plinth of the wider fronts.
        if (long > .9) rod(part, [x, ground + .08, -.02], [x, ground + .07, -.13], .028, iron, 8)
      }
    }
    // The pier at the west end of each front stands for the party wall with its neighbour.
    const at = -half + .09, tone = pier[(i * 2 + 1) % 3]
    box(part, [at, ground + 1.45, -.05], [.17, 2.9, .1], tone)
    box(part, [at, ground + .2, -.07], [.22, .4, .14], plinth[(i + 1) % 2])
    box(part, [at, ground + 2.93, -.07], [.24, .09, .15], tone)
    if (!low) for (let k = 0; k < 3; k++) box(part, [at + (r() - .5) * .06, ground + .7 + r() * 1.7, -.102], [.04 + r() * .07, .03 + r() * .09, .006], plinth[0])
    const plate = new T.Mesh(new T.PlaneGeometry(.17, .128), numberPlate(2 + i * 2))
    plate.position.set(at, 2.05, -.104)
    plate.rotation.y = Math.PI
    part.add(plate)
    g.add(tag(part, 'ttt-building-line'))
  })
  return g
}
