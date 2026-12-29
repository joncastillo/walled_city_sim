import * as T from 'three'
import { box, rod, wire, random } from '../../../../../../engine/objects'
import { tag } from '../../../../../../engine/tag'
import { wallFinish } from '../../../../../materials/wall-finish'
import { skirting } from '../../../../../components/architecture/skirting'
import { dogEar, pasteSmear, pastedPaper } from '../../../../../components/signs/pasted-paper'
import { handbill, type Picture } from '../../../../../components/signs/handbill'
import { wornHandbill } from '../../../../../components/signs/worn-handbill'
import { meiWaPhone } from './plan'

// One straight stretch of the turning passage, in the wall's own frame: x along it, the wall face at z = 0
// and the passage toward +z * out. A cement skirting, pipe saddles, a feed box and old bills. Inferred.
export function turnWear(face: T.Group, length: number, out: number, seed: number) {
  const r = random(seed)
  const cement = wallFinish('cement', 95, '#a59e90', 1.35)
  const half = length / 2 - .04
  const plinth = skirting(half * 2, cement, seed)
  plinth.position.z = out > 0 ? 0 : -.016
  face.add(tag(plinth, 'lane-arrival-wall'))
  const iron = new T.MeshStandardMaterial({ color: '#3f2c22', roughness: .6, metalness: .5 })
  for (let x = -half + .25; x < half; x += .72) for (const y of [2.4, 2.52]) {
    tag(box(face, [x, y, out * .048], [.03, .09, .078], iron), 'lane-passage-pipes')
    tag(rod(face, [x, y + .032, out * .08], [x, y + .032, out * .095], .008, iron, 6), 'lane-passage-pipes')
  }
  if (length < 1.6) return
  const shell = new T.MeshStandardMaterial({ color: '#57554b', roughness: .55, metalness: .45 })
  const x = (r() - .5) * length * .4
  tag(box(face, [x, 1.95, out * .035], [.19, .25, .07], shell), 'lane-arrival-wall')
  tag(box(face, [x, 1.95, out * .072], [.15, .2, .006], iron), 'lane-arrival-wall')
  for (const [dx, colour] of [[-.05, '#1d1b18'], [.04, '#5b332a']] as const)
    tag(wire(face, [[x + dx, 2.07, out * .03], [x + dx * 1.4, 2.24, out * .03], [x + dx * 3, 2.38, out * .025], [x + dx * 6, 2.4, out * .02]], .007, colour), 'lane-arrival-wall')
  tag(rod(face, [x, 1.83, out * .02], [x, .3, out * .02], .012, shell, 8), 'lane-arrival-wall')
  for (let y = .55; y < 1.8; y += .5) tag(box(face, [x, y, out * .018], [.055, .018, .036], iron), 'lane-arrival-wall')
  // Small printed bills, pasted over one another.
  const trades: [string, Picture, string, [string, string], string][] = [
    ['movers', 'truck', '\u642c\u5c4b', ['\u4e0a\u9580\u642c\u904b \u5e73\u50f9', '\u5927\u5c0f\u50a2\u4fec \u5305\u62c6\u5305\u88dd'], '\u548c\u8a18\u642c\u904b'],
    ['drains', 'drain', '\u901a\u6e20', ['\u5ec1\u6240\u5eda\u623f \u5373\u53eb\u5373\u5230', '\u65e5\u591c\u670d\u52d9 \u4e0d\u901a\u4e0d\u6536\u8cbb'], '\u767c\u8a18\u6c34\u5589'],
    ['tailor', 'scissors', '\u88c1\u8863', ['\u6539\u886b\u6539\u8932 \u63db\u62c9\u934a', '\u5373\u65e5\u53ef\u53d6 \u50f9\u9322\u516c\u9053'], '\u7f8e\u83ef\u8eca\u8863'],
  ]
  const papers = ['#d8cba8', '#c98f6c', '#d9d2bc', '#cfae62']
  // Stuck up by hand, never in a straight row, and just clear of one another so no lifted corner cuts a neighbour.
  const spots = [[.335, 1.5], [.562, 1.37], [.815, 1.53]]
  for (let i = 0; i < 3; i++) {
    const [trade, picture, head, services, firm] = trades[(i + seed) % 3]
    const paper = papers[(seed + i * 3) % papers.length]
    const print = { firm, head, services, picture, paper, layout: (seed + i) % 5 % 3,
      ink: i % 2 || paper === '#c98f6c' ? '#1f1d1b' : '#8c2418' }
    const number = '3-82 ' + Math.floor(1000 + r() * 9000)
    let bill
    if (trade === 'tailor') bill = wornHandbill(.19, .28, seed * 17 + i, { ...print, number: meiWaPhone })
    else {
      bill = pastedPaper(.19, .28, seed + i, paper, c => {
        handbill(c, { ...print, number })
        grime(c, seed * 13 + i, trade === 'drains')
      })
      pasteSmear(bill, .19, .28, seed + i)
      if ((i + seed) % 3 === 0) dogEar(bill, .19, .28, seed + i, .018, .6, paper)
    }
    const [along, up] = spots[i]
    bill.position.set(x + along + .012 * r(), up, out * (.002 + i * .0025))
    // The paper's relief must stand off the wall, whichever way it faces.
    bill.rotation.set(0, out > 0 ? 0 : Math.PI, (r() - .5) * .16)
    face.add(tag(bill, 'poster-bill-' + trade))
  }
}

// Months on a damp wall: yellow patches, dirty runs, mould freckles and a browned foot.
function grime(c: CanvasRenderingContext2D, seed: number, drains: boolean) {
  const r = random(seed), { width: w, height: h } = c.canvas
  for (let i = 0; i < 26; i++) {
    // Let damp creep in from the open edges, leaving the service columns readable.
    const u = r(), x = w * (drains ? Math.round(u) * .76 + u * .24 : u)
    const y = r() * h, size = 30 + r() * 110, fade = c.createRadialGradient(x, y, 0, x, y, size)
    const tone = i % 3 ? '122,90,40' : '64,60,38'
    fade.addColorStop(0, 'rgba(' + tone + ',' + (.1 + r() * .26) + ')')
    fade.addColorStop(1, 'rgba(' + tone + ',0)')
    c.fillStyle = fade
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  for (let i = 0; i < 8; i++) {
    const x = r() * w, top = r() * h * .4, long = h * (.2 + r() * .4), run = c.createLinearGradient(0, top, 0, top + long)
    run.addColorStop(0, 'rgba(92,62,26,0)')
    run.addColorStop(1, 'rgba(92,62,26,' + (.1 + r() * .18) + ')')
    c.fillStyle = run
    c.fillRect(x, top, 4 + r() * 12, long)
  }
  for (let i = 0; i < 900; i++) {
    c.fillStyle = 'rgba(46,34,16,' + r() * .5 + ')'
    c.beginPath(); c.arc(r() * w, h - r() ** 2 * h, .6 + r() ** 3 * 4, 0, 6.3); c.fill()
  }
  const foot = c.createLinearGradient(0, h, 0, h * (drains ? .88 : .68))
  foot.addColorStop(0, 'rgba(66,46,20,.45)')
  foot.addColorStop(1, 'rgba(66,46,20,0)')
  c.fillStyle = foot
  c.fillRect(0, 0, w, h)
}
