import { lowerExtras } from './passage-extras'
import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { light, box, glow, random, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { worn } from '../../../../../materials/surfaces'
import { wallFinish } from '../../../../../materials/wall-finish'
import { canvasMap } from '../../../../../materials/canvas-map'
import { notice } from '../../../../../components/signs/notice'
import { ratTrap } from '../../../../../components/props/rat-trap'
import { gateHalfWidth as half } from '../shops/plan'
import { tracedBlocks } from './traced-blocks'
import { noticeAt, points } from './plan'
import { upperFaces } from './upper-faces'
import { threshold } from './threshold'
import { stairOpening } from '../../kwong-ming/stair-threshold'
import { surfaceSpots } from '../../kwong-ming/lane-surfaces'
import { northBox } from '../../kwong-ming/end-runs'
import { cableFixings } from './cable-fixings'
import { passageFloor } from './floor-drain'
import { mouthWear } from './mouth'
import { pipeFittings } from './pipe-fittings'
import { passagePost } from './post'
import { wallWear } from './wall-wear'
import { passageDoor, passageShutter } from './doorways'
import { debris } from './debris'

export function approach(shell: T.Group) {
  const r = random(432)
  const plaster = wallFinish('cement', 207, '#978b7b',1.2)
  const tiles = wallFinish('cement', 60, '#817c6d',1.34)
  const steel = aged('#60645f')
  const rust = aged('#7a563d')
  const shutter = worn('shutter', 70)
  const pipeRadii:number[]=[]
  const glass = glow('#f1ca8a', 0.55)
  tracedBlocks(shell, plaster, tiles)
  shell.add(tag(passageFloor(), 'road-passage-floor'))
  for (const i of [1, points.length - 1]) {
    const a = points[i - 1], b = points[i]
    const length = a.z - b.z
    const g = new T.Group()
    // Shear each run so both ends share the previous and next cross section.
    g.matrixAutoUpdate = false
    g.matrix.makeTranslation(a.x, 0, a.z)
    g.matrix.elements[8] = (a.x - b.x) / length
    shell.add(g)
    const first = g.children.length
    debris(g, length, i)
    if (i === 1) {
      const outer = half + 0.16
      about(g, 'road-passage-mouth', () => { for (const side of [-1, 1]) {
        const width = 1.7 - outer
        box(g, [side * (outer + width / 2), 1.6, -0.1], [width, 3.2, 0.2], plaster)
      }
      box(g, [0, 2.975, -0.1], [2 * outer, 0.45, 0.2], plaster)
      mouthWear(g, outer, plaster) })
    }
    upperFaces(g, length, i, plaster, steel)
    about(g, 'road-passage-pipes', () => { for (let k = 0; k < 9; k++) {
      const x = -1.004 + .116 * (k%5) + .026*Math.floor(k/5)
      const h = 1.973 + .027*(k%3) + .178*Math.floor(k/5)
      const sample = .017 + r() * .029
      if(i===1) pipeRadii.push(sample)
      const radius=pipeRadii[k]
      const metal = k % 3 ? steel : rust
      let start = 0
      let firstJoint = -0.52
      if (i === 1) {
        const inlet = [-0.16, -0.94, -0.06, -1.35, -0.28, -0.68, -0.11, -1.76, -1.08][k]
        const sweep = [0.17, 0.23, 0.16, 0.19, 0.24, 0.16, 0.21, 0.27, 0.18][k]
        start = inlet - sweep - 0.12
        firstJoint = start - 0.08 - 0.045 * (k % 4)
        if (k < 2) {
          wire(g, [[-half, h, inlet], [x - 0.07, h, inlet],
            [x - 0.017, h, inlet - sweep * 0.45], [x, h, inlet - sweep], [x, h, start]],
          radius, metal)
        } else {
          box(g, [(x-half)/2, 2.59, inlet], [x+half, .048, .051], steel)
          wire(g, [[x, 2.59, inlet], [x, h + Math.min(0.11, (2.59 - h) * 0.65), inlet],
            [x, h + 0.027, inlet - sweep * 0.41], [x, h, inlet - sweep], [x, h, start]],
          radius, metal)
        }
      }
      const end=i===points.length-1 ? -length+.32+k*.115 : -length
      if(i===points.length-1){
        wire(g,[[x,h,end],[x,h,end-.054],[x-.043,h,end-.096],[-half-.035,h,end-.096]],radius,metal)
        rod(g,[-half,h,end-.096],[-half+.05,h,end-.096],radius*1.24,steel,12)
      }
      rod(g, [x, h, start], [x, h, end], radius, metal)
      for (let z = firstJoint; z > end+.086; z -= 2.34)
        rod(g, [x, h, z], [x, h, z - 0.086], radius + 0.013, metal)
    }
    })
    about(g, 'road-passage-pipes', () => pipeFittings(g, length, i,
      k => [-1.004 + .116 * (k%5) + .026*Math.floor(k/5), 1.973 + .027*(k%3) + .178*Math.floor(k/5)]))
    about(g, 'road-passage-cables', () => { for(let j=0;j<7;j++) {
      const x=-.91+j*.058, y=2.32+.034*(j%3)
      const route: [number,number,number][] = []
      for (let k=0;k<=12;k++)
        route.push([x+(k===12 ? 0 : .022*Math.sin(k*2.6)),y-(k%2)*(.044+.018*j),-length*k/12])
      if(i===1){
        const dz=northBox-a.z
        const offset=(a.x-b.x)*dz/length
        route.unshift([-.762+j*.063-offset,2.634,dz],[x,2.30,.30])
      }
      if(i===points.length-1){
        const end=-length+.19+.084*j
        route.pop()
        route.push([x,y,end],[x-.07,y,end-.059],[-half-.03,y,end-.073])
      }
      wire(g,route,.009+.002*(j%3),j%2?'#352b23':'#1e2120')
    } })
    about(g, 'road-passage-cables', () => cableFixings(g, length, i))
    for (const side of [-1, 1]) {
      const count = i===1 ? 5 : Math.ceil(length / (2.1 + r()))
      const span = length / count
      const face = new T.Group()
      face.position.set(side * half, 0, -length / 2)
      face.rotation.y = -side * Math.PI / 2
      // Bills go on the bare strip at the far end of every other bay.
      const stair = surfaceSpots.threshold
      const centre = stair.z - a.z
      // East 16 is a separate ground passage. Keep the studied stair bay
      // beside it and leave a solid pier between them.
      const cuts = i === 1 && side === stair.side ? [
        { left: -8.26, right: -7.20, head: 2.35, stair: false },
        { left: centre - stairOpening.half, right: centre + stairOpening.half, head: stairOpening.height, stair: true },
      ] : []
      const bills = Array.from({ length: count }, (_, j) => side * (length / 2 - (j + .93) * span))
      wallWear(face, length, bills.filter((_, j) => j % 2 === 0), i * 3 + side, cuts)
      g.add(tag(face, 'road-passage-walls'))
      about(g, 'road-passage-walls', () => lowerExtras(g, length, side))
      for (let j = 0; j < count; j++) {
        const z = -(j + 0.5) * span
        const x = side * half
        const finish = r() > .24 ? plaster : tiles
        const lo = z - span / 2, hi = z + span / 2
        const openings = cuts.filter(cut => lo < cut.right && hi > cut.left)
        if (openings.length) {
          const panel = (from: number, to: number, bottom: number, skins: boolean) => {
            if (from >= to) return
            const part = box(g, [x + .08, (bottom + 2.6) / 2, (from + to) / 2], [.16, 2.6 - bottom, to - from], finish)
            if (skins) {
              // The stair owns its reveals. Keep the reveal at the adjacent passage.
              const geometry = part.geometry
              geometry.setIndex(Array.from(geometry.index!.array.slice(0, 12)))
              geometry.clearGroups()
            }
            tag(part, 'road-passage-walls')
          }
          let from = lo
          for (const cut of openings) {
            panel(from, cut.left, 0, cut.stair && openings.length === 1)
            panel(Math.max(lo, cut.left), Math.min(hi, cut.right), cut.head, cut.stair)
            from = cut.right
          }
          panel(from, hi, 0, openings.at(-1)!.stair)
        } else {
          tag(box(g, [x + side * .08, 1.3, z], [.16, 2.6, span], finish), 'road-passage-walls')
        }
        const door = 0.72 + 0.42 * r()
        // A studied door or window takes this bay: the plain one is still drawn, but left out.
        const covered = Object.values(surfaceSpots).some(s => s.wall.yaw && s.side === side && Math.abs(a.z + z - s.z) < door / 2 + .6)
        const into = covered || cuts.some(cut => z+door/2+.08 > cut.left && z-door/2-.08 < cut.right) ? new T.Group() : g
        // Three in four draws once chose between a roller shutter and a plate door; the rest were plain plates.
        const framed = r() < 0.76, rolled = framed && r() > 0.55
        const from = into.children.length
        if (rolled) passageShutter(into, x, z, side, door, shutter, rust, steel)
        else passageDoor(into, x, z, side, door, j)
        for (const part of into.children.slice(from)) tag(part, rolled ? 'road-passage-shutter' : 'road-passage-door')
        const p = z + span * 0.4
        if (side>0 && j%3!==2) continue
        const clear = Object.values(surfaceSpots).some(s => s.wall.yaw && s.side === side && Math.abs(a.z + p - s.z) < .55)
        const post = clear || cuts.some(cut => p+.08 > cut.left && p-.08 < cut.right) ? new T.Group() : g
        about(post, 'road-passage-post', () => passagePost(post, x, p, 2.255 + r() * .16, rust))
      }
    }
    if (i === 1) {
      threshold(g)
      const lettering = canvasMap(768, 180, c => {
        c.fillStyle = '#294236'
        c.fillRect(0, 0, 768, 180)
        c.fillStyle = '#fff3cc'
        c.textAlign = 'center'
        c.font = 'bold 84px sans-serif'
        c.fillText('\u6771 \u982d \u6751 \u9053', 437, 87)
        c.font = 'bold 53px Arial'
        c.fillText('TUNG TAU TSUEN ROAD', 436, 150)
        c.font = 'bold 120px Arial'
        c.fillText('\u2191', 63, 126)
        weatherPlate(c, 768, 180)
      })
      const sign = new T.Mesh(new T.PlaneGeometry(1.57, 0.367),
        new T.MeshStandardMaterial({ map: lettering, emissiveMap: lettering, emissive: '#6a6a6a', roughness: .28, metalness: .1 }))
      sign.position.set(0, 2.733, 0.059)
      g.add(tag(sign, 'road-sign-tung-tau-tsuen-road'))
      tag(box(g, [0, 2.733, 0.028], [1.605, 0.397, 0.052], steel), 'road-sign-tung-tau-tsuen-road')
      // A rolled rim, four coach screws and the two straps it hangs by.
      about(g, 'road-sign-tung-tau-tsuen-road', () => {
        for (const e of [-1, 1]) {
          box(g, [0, 2.733 + e * .19, .063], [1.62, .016, .016], rust)
          box(g, [e * .797, 2.733, .063], [.016, .366, .016], rust)
          for (const f of [-1, 1]) rod(g, [e * .745, 2.733 + f * .14, .058], [e * .745, 2.733 + f * .14, .074], .015, rust, 8)
          box(g, [e * .6, 2.98, .03], [.04, .12, .012], rust)
        }
        // A wired bulb under a tin hood over the plate, and rust run down the wall from its straps.
        rod(g, [0, 3.04, .01], [0, 3.06, .16], .009, rust, 8)
        const hood = new T.Mesh(new T.ConeGeometry(.075, .055, 16, 1, true), new T.MeshStandardMaterial({ color: '#33493c', roughness: .4, metalness: .4, side: T.DoubleSide }))
        hood.position.set(0, 3.045, .16)
        g.add(hood)
        const bulb = new T.Mesh(new T.SphereGeometry(.024, 10, 8), new T.MeshBasicMaterial({ color: '#ffe2ac' }))
        bulb.position.set(0, 3.012, .16)
        g.add(bulb)
        for (const e of [-1, 1]) box(g, [e * .745, 2.44, .0015], [.018, .2, .002], '#59402a')
        light(g, [0, 2.98, .22], '#ffd9a0', .9, 1.7)
      })
      const board = notice()
      board.position.set(noticeAt.x, 1.27, noticeAt.z)
      // The board is a backing, two sheets (the warning above the trespass notice) and four screws.
      tag(board.children[1], 'road-rat-warning')
      tag(board.children[2], 'road-no-trespass')
      tag(box(g, [0.975, 1.27, -3.5], [0.32, 0.54, 0.11], steel), 'road-notice-board')
      g.add(tag(board, 'road-notice-board'))
      // The wire cage trap the warning is about, left on the floor under it.
      const trap = ratTrap()
      trap.position.set(noticeAt.x, 0, noticeAt.z + .11)
      trap.rotation.y = .14
      g.add(tag(trap, 'road-rat-warning'))
    }
    for (const part of g.children.slice(first)) part.userData.doc ??= 'road-passage-walls'
  }
}

// Chips, rust and grime on the enamel street plate.
function weatherPlate(c: CanvasRenderingContext2D, w: number, h: number) {
  const r = random(1989)
  for (let i = 0; i < 60; i++) {
    const x = r() * w, y = r() * h, reach = 6 + r() * r() * 80
    const stain = c.createRadialGradient(x, y, 0, x, y, reach)
    stain.addColorStop(0, '#20180c40')
    stain.addColorStop(1, '#20180c00')
    c.fillStyle = stain
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }
  for (let i = 0; i < 46; i++) {
    const x = i < 30 && r() < .5 ? (r() < .5 ? r() * 14 : w - r() * 14) : r() * w, y = i < 30 ? (r() < .5 ? r() * 12 : h - r() * 12) : r() * h
    const size = 1 + r() ** 3 * 9
    c.fillStyle = '#8a481ccc'
    c.beginPath()
    c.ellipse(x, y, size * 1.7, size * 1.3, r() * 3, 0, 6.3)
    c.fill()
    c.fillStyle = '#1c130c'
    c.beginPath()
    c.ellipse(x, y, size, size * .7, r() * 3, 0, 6.3)
    c.fill()
    c.fillStyle = '#7a3c1650'
    c.fillRect(x - 1, y, 2, 10 + r() * 40)
  }
}
