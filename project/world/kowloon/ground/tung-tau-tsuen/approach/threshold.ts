import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { looseBrick } from '../../../../../components/props/street-litter'
import { scan } from '../../../../../materials/scans'
import { pipeRack } from './pipe-rack'
import { canvasMap } from '../../../../../materials/canvas-map'

export function threshold(group: T.Group) {
  const metal = aged('#7a6b5d')
  const r = random(94)
  about(group, 'road-pipe-rack', () => { for (const z of [-0.38, -2.32, -5.19]) pipeRack(group, z); rackFittings(group) })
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
  const mortar = new T.MeshStandardMaterial({ color: '#4f4a41', roughness: 1 })
  // Dropped in heaps and gaps: [z, turn, length of a whole brick, height, out from the wall].
  const laid = [[-.16, .08, 1, 0, 0], [-.39, -.14, 1, 0, .012], [-.29, .34, 1, .069, .004], [-.74, -.62, .52, 0, .05],
    [-1.07, .05, 1, 0, 0], [-1.3, -.04, 1, 0, .008], [-1.18, -.2, 1, .069, 0], [-1.83, 1.05, .46, 0, .075],
    [-2.04, -.1, 1, 0, .004], [-2.66, .22, 1, 0, .02], [-2.93, -.45, .55, 0, .045]]
  about(group, 'road-loose-bricks', () => {
    for (const [i, [z, turn, long, up, out]] of laid.entries()) {
      const brick = looseBrick(i, clays[i % 3], mortar)
      brick.scale.x = long
      brick.position.set(-1.0 + out, up, z)
      brick.rotation.y = Math.PI / 2 + turn
      group.add(brick)
    }
    // Broken corners and dust kicked about them.
    const crumb = new T.DodecahedronGeometry(1)
    for (let i = 0; i < 90; i++) {
      const [z, , , , out] = laid[i % laid.length], size = .004 + r() ** 3 * .017
      const piece = new T.Mesh(crumb, i % 4 ? clays[i % 3] : mortar)
      piece.scale.set(size, size * .6, size * (.6 + r() * .6))
      piece.position.set(Math.min(-.82, -1.0 + out + (r() - .35) * .2) - (r() < .3 ? .04 : 0), size * .4, z + (r() - .5) * .34)
      piece.rotation.set(r(), r() * 6, r())
      group.add(piece)
    }
  })
}

// On the rack: a coil of hose over a peg, a stop valve with its wheel and rags lagging two joints.
function rackFittings(g: T.Group) {
  const hose = new T.MeshStandardMaterial({ color: '#3c4a3a', roughness: .7 }), red = new T.MeshStandardMaterial({ color: '#8f2b20', roughness: .5, metalness: .3 })
  const rag = new T.MeshStandardMaterial({ color: '#8d8266', roughness: 1 }), brass = new T.MeshStandardMaterial({ color: '#8a6c34', roughness: .4, metalness: .7 })
  for (let i = 0; i < 4; i++) {
    const loop = new T.Mesh(new T.TorusGeometry(.17 - i * .006, .014, 8, 32), hose)
    loop.position.set(-1.1 + i * .022, 1.98 - i * .012, -2.3 + i * .01)
    loop.rotation.set(.04 * i, Math.PI / 2, 0)
    g.add(loop)
  }
  rod(g, [-1.16, 2.14, -2.3], [-1.0, 2.15, -2.3], .014, brass, 8)
  rod(g, [-1.16, 2.2, -3.6], [-1.02, 2.2, -3.6], .022, brass, 10)
  const wheel = new T.Mesh(new T.TorusGeometry(.06, .009, 8, 24), red)
  wheel.position.set(-1.0, 2.2, -3.6)
  wheel.rotation.y = Math.PI / 2
  g.add(wheel)
  for (const a of [0, 1.05, 2.1]) rod(g, [-1.0, 2.2 + Math.sin(a) * .058, -3.6 + Math.cos(a) * .058], [-1.0, 2.2 - Math.sin(a) * .058, -3.6 - Math.cos(a) * .058], .005, red, 5)
  for (const z of [-1.3, -4.3]) {
    rod(g, [-1.1, 2.19, z], [-1.1, 2.19, z + .16], .05, rag, 10)
    for (const e of [.02, .13]) rod(g, [-1.1, 2.19, z + e], [-1.1, 2.19, z + e + .018], .056, hose, 10)
  }
}
