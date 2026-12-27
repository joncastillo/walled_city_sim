import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'
import { points } from './plan'

// The open gutter a hand's width off one wall: a wet channel in the screed, iron gratings at intervals
// and the odd inspection cover. Everything lies within a centimetre of the floor. Placement is illustrative.
export function floorDrain() {
  const g = new T.Group(), r = random(1291), iron = aged('#4d463c')
  const wet = canvasMap(128, 512, c => {
    c.clearRect(0, 0, 128, 512)
    const edge = c.createLinearGradient(0, 0, 128, 0)
    for (const [at, color] of [[0, '#1c1a1400'], [.2, '#24211a90'], [.33, '#0e100ce8'], [.67, '#0e100ce8'], [.8, '#24211a90'], [1, '#1c1a1400']] as const) edge.addColorStop(at, color)
    c.fillStyle = edge
    c.fillRect(0, 0, 128, 512)
    // Broken lips, grit and matted rubbish caught along the bottom.
    for (let i = 0; i < 1500; i++) {
      const x = r() < .5 ? 26 + r() * 22 : 82 + r() * 22
      c.fillStyle = ['#5d584ca0', '#2a2519c0', '#453e2fa0', '#171b12c0'][Math.floor(r() * 4)]
      c.fillRect(x, r() * 512, 1 + r() * 6, 1 + r() * 5)
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = r() < .9 ? '#4a442e55' : '#8a836a60'
      c.fillRect(46 + r() * 34, r() * 512, 2 + r() * 8, 2 + r() * 14)
    }
  })
  wet.wrapT = T.RepeatWrapping
  const channel = new T.MeshStandardMaterial({ map: wet, color: '#a8a49a', transparent: true, depthWrite: false, roughness: .28, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 })
  const position: number[] = [], uv: number[] = [], index: number[] = []
  let along = 0
  points.forEach((p, i) => {
    if (i) along += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z)
    for (const side of [-1, 1]) {
      position.push(p.x + .56 + side * .13, .004, p.z)
      uv.push((side + 1) / 2, along / 2.2)
    }
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  })
  const ribbon = new T.BufferGeometry()
  ribbon.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  ribbon.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  ribbon.setIndex(index)
  ribbon.computeVertexNormals()
  g.add(new T.Mesh(ribbon, channel))
  // Gratings and covers, set square to the run they sit in.
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = Math.hypot(b.x - a.x, b.z - a.z)
    const turn = Math.atan2(b.x - a.x, b.z - a.z)
    for (let d = 2.2 + r() * 2; d < length - .6; d += 5.5 + r() * 4) {
      const t = d / length, grate = new T.Group()
      grate.position.set(a.x + (b.x - a.x) * t + .56, 0, a.z + (b.z - a.z) * t)
      grate.rotation.y = turn
      box(grate, [0, .003, 0], [.2, .004, .44], '#0b0c0a')
      for (const x of [-.105, .105]) box(grate, [x, .006, 0], [.018, .01, .47], iron)
      for (let k = 0; k < 10; k++) rod(grate, [-.1, .008, -.205 + k * .045], [.1, .008, -.205 + k * .045], .0075, iron, 6)
      g.add(grate)
    }
    if (length > 6) {
      const lid = new T.Group(), t = .35 + r() * .3
      lid.position.set(a.x + (b.x - a.x) * t - .12, 0, a.z + (b.z - a.z) * t)
      lid.rotation.y = turn + (r() - .5) * .1
      box(lid, [0, .004, 0], [.46, .006, .46], iron)
      for (let k = -4; k <= 4; k++) for (let j = -4; j <= 4; j++) if ((k + j) % 2 === 0) box(lid, [k * .045, .008, j * .045], [.03, .003, .03], iron)
      for (const x of [-.14, .14]) box(lid, [x, .009, 0], [.05, .002, .014], '#0b0c0a')
      g.add(lid)
    }
  }
  return g
}
