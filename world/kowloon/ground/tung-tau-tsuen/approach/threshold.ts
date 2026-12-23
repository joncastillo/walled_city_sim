import { about, tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { looseBrick } from '../../../../../components/props/street-litter'
import { scan } from '../../../../../materials/scans'
import { pipeRack } from './pipe-rack'
import { canvasMap } from '../../../../../materials/canvas-map'

export function threshold(group: T.Group) {
  const metal = aged('#7a6b5d')
  const r = random(94)
  about(group, 'road-pipe-rack', () => { for (const z of [-0.38, -2.32, -5.19]) pipeRack(group, z) })
  // A surveyor's number brushed on the render: thick strokes, a few runs, and paint lost to the pits.
  const paint = canvasMap(336, 768, (c) => {
    const s = random(311)
    c.fillStyle = c.strokeStyle = '#d98a2b'
    c.font = 'bold 164px "Arial Narrow",Arial'
    c.lineWidth = 5
    c.lineJoin = 'round'
    for (const [text, x, y] of [['6A', 14, 230], ['36', 40, 438]] as const) {
      c.fillText(text, x, y)
      c.strokeText(text, x + 2, y - 1)
    }
    c.fillRect(168, 478, 17, 236)
    for (const [x, y] of [[52, 228], [236, 226], [96, 436], [214, 432], [172, 712]])
      c.fillRect(x, y, 4 + s() * 5, 20 + s() * 56)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 5200; i++) {
      c.globalAlpha = .35 + s() * .65
      c.fillRect(s() * 336, s() * 768, 1 + s() * s() * 9, 1 + s() * s() * 9)
    }
    // Dry bristle streaks.
    for (let i = 0; i < 150; i++) c.fillRect(s() * 336, s() * 768, 1.5, 12 + s() * 60)
  })
  const mark = new T.Mesh(new T.PlaneGeometry(0.235, 0.57),
    new T.MeshLambertMaterial({ map: paint, transparent: true, depthWrite: false }))
  mark.rotation.y = Math.PI / 2
  // Clear of the post that stands against this wall just inside the mouth.
  mark.position.set(-1.127, 1.49, -0.82)
  tag(mark, 'road-painted-number')
  group.add(mark)

  // Spare bricks left along the foot of the wall: a broken row, two of them doubled up.
  const clays = ['#b06a4a', '#97553c', '#a88068'].map(color => new T.MeshStandardMaterial({ ...scan('cracked_concrete_wall'), color, roughness: .95 }))
  const mortar = new T.MeshStandardMaterial({ color: '#6e685c', roughness: 1 })
  about(group, 'road-loose-bricks', () => { for (let i = 0; i < 11; i++) {
    const stacked = i > 8
    const brick = looseBrick(i, clays[i % 3], mortar)
    brick.position.set(-0.995 + r() * .035, stacked ? .069 : 0, stacked ? -.62 - (i - 9) * 1.25 : -0.17 - i * 0.31 - r() * .06)
    brick.rotation.y = Math.PI / 2 + (r() - 0.5) * (stacked ? .7 : .3)
    group.add(brick)
  } })
}
