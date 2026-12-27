import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { wallFinish } from '../../../materials/wall-finish'
import { canvasMap } from '../../../materials/canvas-map'

// Two metres of the slab's underside: the grain of the form boards it was cast on, damp that has crept
// through from the top in brown-edged blooms and the white salt that dries out of it.
let soffit: T.MeshStandardMaterial | undefined
function underside() {
  if (soffit) return soffit
  const r = random(7741)
  const map = canvasMap(256, 512, c => {
    c.fillStyle = '#8f8c85'; c.fillRect(0, 0, 256, 512)
    for (let x = 0; x < 256; x += 38) {
      c.fillStyle = 'rgba(' + (r() < .5 ? '40,34,26' : '210,204,190') + ',' + (.08 + r() * .16) + ')'; c.fillRect(x, 0, 37, 512)
      c.fillStyle = 'rgba(40,36,30,.38)'; c.fillRect(x, 0, 2, 512)
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(46,38,28,.22)'; c.fillRect(x + r() * 36, r() * 512, 1, 20 + r() * 90) }
    }
    for (let i = 0; i < 22; i++) {
      const x = 30 + r() * 196, y = 40 + r() * 432, R = 12 + r() * r() * 70, g = c.createRadialGradient(x, y, R * .3, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(52,42,28,.34)' : 'rgba(30,34,22,.45)'); g.addColorStop(.82, 'rgba(92,58,30,.45)'); g.addColorStop(1, 'rgba(90,60,30,0)')
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill()
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 4 ? 'rgba(236,232,218,' + r() * .5 + ')' : 'rgba(26,22,16,.6)'; c.beginPath(); c.arc(r() * 256, r() * 512, r() * r() * 3.5, 0, 7); c.fill() }
  })
  return soffit = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .85 })
}

// A concrete shop canopy seen from below and above: slab, beam edge with a drip nib, a kerb on top, weep
// pipes, broken cover over rusted bars, and the rubbish that lands on it. It runs along z, centred on the
// origin. The free edge is at x = 0 and the wall is at x = depth.
export function canopySlab(depth: number, length: number, concrete: T.Material, seed = 1) {
  const g = new T.Group(), r = random(seed * 557 + 3)
  const cement = wallFinish('cement', 90 + seed % 7, '#8f8a7d', .9)
  box(g, [depth / 2, 0, 0], [depth, .17, length], concrete)
  box(g, [.012, -.015, 0], [.07, .21, length - .004], cement)
  box(g, [.012, -.128, 0], [.032, .018, length - .008], cement)
  box(g, [.018, .118, 0], [.06, .06, length - .012], cement)
  const rust = new T.MeshStandardMaterial({ color: '#472a1e', roughness: .8, metalness: .3 })
  const hollow = new T.MeshStandardMaterial({ color: '#39322a', roughness: 1 })
  const drip = new T.MeshStandardMaterial({ color: '#2f3326', roughness: .7, transparent: true, opacity: .55, depthWrite: false })
  for (let z = -length / 2 + .5 + r() * .5; z < length / 2 - .2; z += 1.3 + r() * .9) {
    // A short pipe drains the top and leaves a run down the edge.
    rod(g, [.03, .04, z], [-.075, .026, z], .016, rust, 8)
    const run = new T.Mesh(new T.PlaneGeometry(.03 + r() * .04, .12), drip)
    run.rotation.y = -Math.PI / 2
    run.position.set(-.025, -.05, z + .01)
    g.add(run)
    // Further along the cover has burst off the reinforcement.
    const at = z + .45 + r() * .4, long = .09 + r() * .14
    if (at + long > length / 2) continue
    const outline = Array.from({ length: 14 }, (_, i) => {
      const a = i / 14 * Math.PI * 2, far = .75 + r() * .35
      return new T.Vector2(Math.cos(a) * long * far, Math.sin(a) * .055 * far)
    })
    const spall = new T.Mesh(new T.ShapeGeometry(new T.Shape(outline)), hollow)
    spall.rotation.y = -Math.PI / 2
    spall.position.set(-.0245, -.04, at)
    g.add(spall)
    for (const y of [-.058, -.022]) rod(g, [-.028, y, at - long * .8], [-.028, y + (r() - .5) * .016, at + long * .8], .0055, rust, 6)
  }
  // The underside, and the cast brackets that carry it off the wall.
  const under = new T.PlaneGeometry(depth, length), uv = under.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * depth, uv.getY(i) * length / 2 + seed % 7 * .13)
  const sheet = new T.Mesh(under, underside())
  sheet.rotation.x = Math.PI / 2
  sheet.position.set(depth / 2, -.0862, 0)
  g.add(sheet)
  const reach = Math.min(depth * .62, .48)
  const side = new T.Shape([new T.Vector2(0, 0), new T.Vector2(-reach, 0), new T.Vector2(-reach, -.045), new T.Vector2(-.05, -.24), new T.Vector2(0, -.24)])
  const bracket = new T.ExtrudeGeometry(side, { depth: .09, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 })
  for (let z = -length / 2 + .35; z < length / 2 - .25; z += 1.15) {
    const corbel = new T.Mesh(bracket, cement)
    corbel.position.set(depth - .008, -.09, z)
    g.add(corbel)
  }
  // Where the cover has dropped off the underside, the bars hang bare in a brown hollow.
  for (let z = -length / 2 + .8 + r() * .6; z < length / 2 - .5; z += 2.1 + r() * 1.4) {
    const wide = Math.min(depth * .34, .09 + r() * .08), x = depth * (.25 + r() * .3)
    const outline = Array.from({ length: 16 }, (_, i) => {
      const a = i / 16 * Math.PI * 2, far = .7 + r() * .45
      return new T.Vector2(Math.cos(a) * wide * far, Math.sin(a) * wide * 1.7 * far)
    })
    const spall = new T.Mesh(new T.ShapeGeometry(new T.Shape(outline)), hollow)
    spall.rotation.x = Math.PI / 2
    spall.position.set(x, -.0875, z)
    g.add(spall)
    for (const dx of [-.45, .05, .5]) rod(g, [x + dx * wide, -.094, z - wide * 1.8], [x + dx * wide + (r() - .5) * .02, -.098 - r() * .014, z + wide * 1.7], .006, rust, 6)
  }

  // Paper, offcuts and broken tile collect against the kerb and the wall.
  const scraps = ['#7d735c', '#86847c', '#6e5445', '#565a52'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  const lump = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < length * 14; i++) {
    // Most of it is grit; a few pieces are as big as a hand.
    const size = .008 + r() * r() * r() * .075
    const piece = new T.Mesh(lump, scraps[i % scraps.length])
    piece.position.set(depth - .06 - r() * r() * Math.max(.05, depth - .14), .085 + size * .2, (r() - .5) * (length - .2))
    piece.scale.set(size, size * (.2 + r() * .3), size * (.5 + r() * .8))
    piece.rotation.y = r() * Math.PI
    g.add(piece)
  }
  return g
}
