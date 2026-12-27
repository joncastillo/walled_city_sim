import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { rod, wire, box, random } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { painted } from '../../../materials/painted'

// A bell socket for a pipe of this radius: flared throat, a thick bead at the mouth, origin just below the mouth.
export const bellSocket = (radius: number) => new T.LatheGeometry([[1, -.085], [1.13, -.062], [1.2, .03], [1.38, .038], [1.42, .052], [1.38, .068], [1.18, .07]]
  .map(([r, y]) => new T.Vector2(radius * r, y)), 24)

// A cast iron soil stack with bell joints and a side branch. Origin at the wall foot, +X away from the wall.
// Sweep is how far the foot curves along Z before entering the ground. Zero drops it straight in.
export function wasteStack(height: number, radius: number, sweep: number, tint = '#b9988a') {
  const g = new T.Group(), iron = painted('iron', tint, .55), strap = aged('#33271f'), x = radius + .035
  const turn = sweep < 0 ? -1 : 1
  const lead = new T.MeshStandardMaterial({ color: '#77756c', roughness: .6, metalness: .6 })
  // The lead is caulked into the socket round the spigot above.
  const bell = bellSocket(radius)
  const collar = (y: number) => {
    const hub = new T.Mesh(bell, iron)
    hub.position.set(x, y, 0)
    const caulk = new T.Mesh(new T.TorusGeometry(radius * 1.09, radius * .09, 8, 24), lead)
    caulk.position.set(x, y + .07, 0)
    caulk.rotation.x = Math.PI / 2
    g.add(hub, caulk)
  }
  const foot = sweep ? .62 : -.05
  rod(g, [x, foot, 0], [x, height, 0], radius, iron, 18)
  if (sweep) wire(g, [[x, .64, 0], [x, .46, sweep * .02], [x, .27, sweep * .14], [x, .1, sweep * .33], [x, -.06, sweep * .56]], radius, iron)
  for (const y of [.62, 1.46, 2.5]) {
    collar(y)
    rod(g, [x, y - .3, 0], [x, y - .265, 0], radius * 1.08, strap, 18)
    box(g, [.012, y - .28, 0], [.024, .045, radius * 3.4], strap)
    // Coach screws hold the ears of each strap to the wall.
    for (const s of [-1, 1]) rod(g, [.022, y - .28, s * radius * 1.45], [.036, y - .28, s * radius * 1.45], .011, lead, 6)
  }
  // Mould seams down both flanks of the casting, and a bolted rodding eye at knee height.
  for (const s of [-1, 1]) rod(g, [x, Math.max(foot, .66), s * radius], [x, height, s * radius], .0045, iron, 6)
  const eye = new T.Mesh(new RoundedBoxGeometry(.02, .17, radius * 1.5, 2, .008), iron)
  eye.position.set(x + radius, 1.02, 0)
  g.add(eye)
  for (const dy of [-.062, .062]) rod(g, [x + radius + .006, 1.02 + dy, 0], [x + radius + .022, 1.02 + dy, 0], .012, lead, 6)
  // Leaking joints stain the wall behind, worst under each bell.
  const r = random(Math.round(radius * 1000) + turn + 3)
  const leak = canvasMap(128, 1024, c => {
    for (const y of [.62, 1.46, 2.5]) for (let i = 0; i < 70; i++) {
      const top = (1 - y / height) * 1024, length = 40 + r() * r() * 330
      const run = c.createLinearGradient(0, top, 0, top + length)
      const tone = i % 3 ? '52,42,24' : '108,56,22'
      run.addColorStop(0, `rgba(${tone},.3)`); run.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = run
      c.fillRect(64 + (r() - .5) * 100 * r(), top, 2 + r() * 7, length)
    }
  })
  const stain = new T.Mesh(new T.PlaneGeometry(radius * 4.6, height),
    new T.MeshStandardMaterial({ map: leak, transparent: true, depthWrite: false, roughness: .5 }))
  stain.position.set(.005, height / 2, 0)
  stain.rotation.y = Math.PI / 2
  g.add(stain)
  // An upstairs waste joins at a swept branch with its own bell.
  wire(g, [[x, 1.56, 0], [x, 1.72, turn * .05], [x, 1.86, turn * .15], [x, 1.95, turn * .2]], radius * .8, iron)
  rod(g, [x, 1.9, turn * .172], [x, 2.0, turn * .226], radius * 1.12, iron, 16)
  wire(g, [[x, 1.98, turn * .215], [x, 2.2, turn * .24], [x, height * .85, turn * .24], [x, height, turn * .24]], radius * .62, iron)
  // Broken ground around the foot.
  const rubble = aged('#4b483f')
  for (let i = 0; i < 9; i++) {
    const lump = new T.Mesh(new T.DodecahedronGeometry(.028 + (i * 7 % 5) * .011, 0), rubble)
    const a = i * 2.4
    lump.position.set(x + Math.cos(a) * (radius + .05 + i % 3 * .03), .006, sweep * .44 + Math.sin(a) * (radius + .07))
    lump.rotation.set(i, i * 2, 0)
    if (lump.position.x > .01) g.add(lump)
  }
  return g
}
