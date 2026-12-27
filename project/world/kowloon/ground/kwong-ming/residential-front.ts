import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { doorHardware, doorPaint } from './house-door'
import { doorstep } from './doorstep'
import { box, rod } from '../../../../../engine/objects'
import { skirting } from '../../../../components/architecture/skirting'
import { wallFinish } from '../../../../materials/wall-finish'

// Where the house doors stand in a front: each frame's middle, along the wall.
export const doorWidth = 1.02, doorHead = 2.44
export function houseDoors(left: number, right: number, west: boolean) {
  const count = west ? 1 : 2, span = (right-left)/count
  return Array.from({ length: count }, (_, i) => left + span*i + (west ? span-.86 : i ? 1.36 : .78))
}

export function residentialFront(g: T.Group, left: number, right: number, z: number, west: boolean, finish?: T.Material) {
  const plaster = finish ?? wallFinish('paint', west ? 34 : 69, west ? '#a6bdb2' : '#d8c496', west ? .38 : .59)
  const wood = west ? '#4d5648' : '#663e2c'
  const trim = '#49352b'
  const cement = wallFinish('cement', 95, '#b4ad9c', .5)
  function wall(a: number, b: number, low: number, high: number) {
    const piece = box(g, [(a+b)/2, (low+high)/2, z+.085], [b-a, high-low, .17], plaster)
    // The pieces round each doorway are one rendered face: map them together so no join shows,
    // at one repeat taller than the storey so the stains do not come round twice.
    const tile: number | undefined = plaster.userData.grain && 3.3
    if (tile) {
      const { position, normal, uv } = piece.geometry.attributes
      for (let i = 0; i < uv.count; i++) if (Math.abs(normal.getZ(i)) > .5)
        uv.setXY(i, (piece.position.x + position.getX(i)) / tile, (piece.position.y + position.getY(i)) / tile)
    }
    tag(piece, 'lane-house-wall')
    if (low > 0) return
    // A cement skirting stands proud of the foot of the wall, on the lane side.
    const plinth = skirting(b - a, cement, Math.round(a * 10))
    plinth.position.set((a+b)/2, 0, z)
    plinth.rotation.y = Math.PI
    g.add(tag(plinth, 'lane-house-wall'))
  }

  const count = west ? 1 : 2
  const span = (right-left)/count
  for (let i=0; i<count; i++) {
    const a = left + span*i
    const x = houseDoors(left, right, west)[i]
    wall(a, x-.51, 0, 3.2)
    wall(x+.51, a+span, 0, 3.2)
    wall(x-.51, x+.51, 2.44, 3.2)
    const frame = g.children.length
    for (const side of [-1,1])
      box(g, [x+side*.482,1.22,z+.058], [.056,2.44,.11], trim)
    for (const y of [2.054,2.412])
      box(g, [x,y,z+.058], [.908,.056,.11], trim)
    for (const part of g.children.slice(frame)) tag(part, 'lane-house-door')
    const transom = g.children.length
    box(g, [x,2.233,z+.127], [.908,.302,.028], '#302f28')
    for (let j=-3; j<=3; j++)
      rod(g,[x+j*.119,2.082,z+.065],[x+j*.119,2.384,z+.065],.009,'#67665b',8)
    // A rusty mid rail collars the bars; fine screen wire sits behind them and a stop bead frames the light.
    for (const y of [2.082,2.384]) box(g, [x,y,z+.078], [.91,.022,.03], '#4a2f22')
    rod(g,[x-.45,2.232,z+.056],[x+.45,2.232,z+.056],.007,'#5a3a28',8)
    for (let j=-3; j<=3; j++) box(g, [x+j*.119,2.232,z+.058], [.03,.026,.022], '#55392a')
    for (let k=0; k<18; k++) {
      const u = -.42 + k*.0494
      rod(g,[x+u,2.085,z+.104],[x+u,2.38,z+.104],.0016,'#7d776a',4)
    }
    for (let k=1; k<6; k++) rod(g,[x-.45,2.082+k*.05,z+.103],[x+.45,2.082+k*.05,z+.103],.0016,'#7d776a',4)
    // A torn strip of old red door paper is still stuck across the head.
    box(g, [x-.04,2.49,z-.004], [.46,.075,.004], '#7a3a2e')
    box(g, [x+.215,2.478,z-.006], [.06,.05,.003], '#7a3a2e').rotation.z = -.35
    for (const part of g.children.slice(transom)) tag(part, 'lane-transom')
    const door = g.children.length
    const paint = i ? '#535f62' : wood
    box(g, [x,1.013,z+.105], [.908,2.026,.052], doorPaint(paint))
    for (const y of [.515,1.515]) {
      box(g, [x,y,z+.07], [.745,.837,.018], trim)
      box(g, [x,y,z+.052], [.699,.788,.02], doorPaint(paint))
    }
    const handle = x + (west || i ? -.388 : .388)
    for (const part of g.children.slice(door)) tag(part, 'lane-house-door')
    doorHardware(g, x, z, handle, paint)
    g.add(tag(doorstep(x, z+.03, i + (west ? 7 : 3)), 'lane-doorstep'))
  }
}
