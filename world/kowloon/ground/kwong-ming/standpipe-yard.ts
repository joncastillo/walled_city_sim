import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, random } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { channelGate } from '../../../../components/architecture/channel-gate'
import { paneStrip } from '../../../../components/architecture/pane-strip'
import { shadeLift } from '../../../../components/architecture/self-light'
import { wad } from '../../../../components/props/ground'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'

// study-14, behind the taps: the folding gate, the pier beside it, the raised floor, and at
// the screen's left the patterned window. All in the standpipe's own frame: +x is the
// viewer's left and +z runs away from the lane. Raised work starts at z = -.19 or behind, out of Mei's way.
export function standpipeYard(g: T.Group) {
  const add = (from: number, id: string) => { for (const part of g.children.slice(from)) tag(part, id) }
  let from = g.children.length

  const gate = new T.Group()
  gate.position.set(-.11, .08, .755)
  // It faces the lane, so the strips run the other way round: index 8 lands just right of the post.
  gate.rotation.y = Math.PI
  channelGate(gate, { width: 2.01, height: 2.02, chalk: 8 })
  g.add(gate)
  // The cement sill its bottom runner is bedded on.
  box(g, [-.11, .039, .756], [2.01, .078, .11], wallFinish('cement', 96, '#8f8a7e', 1.2))
  add(from, 'lane-standpipe-gate')

  // The painted concrete pier between the gate and the doorway, with faded scribble on its face.
  from = g.children.length
  const pierPaint = wallFinish('cement', 95, '#b9bbac', 1.2)
  const pier = new T.Mesh(new RoundedBoxGeometry(.26, 2.42, .22, 3, .012), pierPaint)
  pier.position.set(1.027, 1.21, .74)
  g.add(pier)
  shadeLift(pier, .06)
  const marks = canvasMap(256, 512, c => {
    const r = random(141)
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = r() * 512, R = 14 + r() * r() * 90, s = c.createRadialGradient(x, y, 0, x, y, R)
      s.addColorStop(0, i % 3 ? 'rgba(70,62,44,.28)' : 'rgba(214,214,196,.25)'); s.addColorStop(1, 'rgba(90,80,60,0)')
      c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // Old chalk and pencil, rubbed until only broken strokes are left.
    c.lineCap = 'round'
    for (let i = 0; i < 44; i++) {
      let x = 58 + r() * 130, y = 160 + r() * r() * 130
      c.strokeStyle = 'rgba(46,48,52,' + (.12 + r() * .4) + ')'; c.lineWidth = 1 + r() * 2
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 1 + Math.floor(r() * 3); k++) c.quadraticCurveTo(x + (r() - .5) * 28, y + (r() - .5) * 22, x += (r() - .3) * 20, y += (r() - .5) * 16)
      c.stroke()
    }
    const foot = c.createLinearGradient(0, 390, 0, 512)
    foot.addColorStop(0, 'rgba(30,24,14,0)'); foot.addColorStop(1, 'rgba(30,24,14,.8)')
    c.fillStyle = foot; c.fillRect(0, 390, 256, 122)
  })
  const scribble = new T.Mesh(new T.PlaneGeometry(.23, 2.36), new T.MeshStandardMaterial({ map: marks, transparent: true, depthWrite: false, roughness: .9 }))
  scribble.position.set(1.027, 1.2, .627)
  scribble.rotation.y = Math.PI
  g.add(scribble)
  add(from, 'lane-standpipe-pier')

  // The floor steps up behind the taps: dry-ish concrete before the gate, black and wet at the doorway end.
  from = g.children.length
  const concrete = wallFinish('cement', 97, '#a39d8e', 1.3)
  const slab = (x: number, wide: number, high: number, z: number, deep: number, mat: T.Material) => {
    const m = new T.Mesh(new RoundedBoxGeometry(wide, high, deep, 3, .012), mat)
    m.position.set(x, high / 2, z)
    m.receiveShadow = true
    g.add(m)
    return m
  }
  shadeLift(slab(.757, .956, .13, .3275, .595, concrete), .07)
  // Grime-black concrete under a skin of water: blotched, with grit showing through.
  const grime = canvasMap(256, 256, c => {
    const q = random(144)
    c.fillStyle = '#2b2924'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 60, s = c.createRadialGradient(x, y, 0, x, y, R)
      s.addColorStop(0, ['rgba(6,6,5,.75)', 'rgba(104,96,78,.45)', 'rgba(72,52,32,.5)'][i % 3]); s.addColorStop(1, 'rgba(30,28,22,0)')
      c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 3 ? 'rgba(160,152,132,.22)' : 'rgba(0,0,0,.6)'; c.fillRect(q() * 256, q() * 256, 1 + q() * 2, 1 + q() * 2) }
  })
  const wet = new T.MeshStandardMaterial({ map: grime, bumpMap: grime, bumpScale: 2.5, roughness: .2, metalness: .25, emissive: '#ffffff', emissiveMap: grime, emissiveIntensity: .06 })
  slab(1.59, .7, .14, .25, .88, wet)
  const r = random(142)
  for (let i = 0; i < 42; i++) {
    const crumb = wad(.006 + r() * r() * .012, ['#8b8474', '#5c5446', '#aaa391'][i % 3], i + 7)
    crumb.position.set(.32 + r() * .86, .13, .34 + r() * r() * .24)
    g.add(crumb)
  }
  // The nosing is chipped pale where feet and pails knock it.
  const chip = new T.MeshStandardMaterial({ color: '#9c968a', roughness: .85 })
  for (let i = 0; i < 26; i++) box(g, [.31 + r() * .87, .127 - r() * .012, .03], [.008 + r() * .04, .004 + r() * .007, .004], chip)
  add(from, 'lane-standpipe-step')

  // A pale hose lies along the back of the step, with a grey pipe before it.
  from = g.children.length
  hose(g, [[.34, .146, .4], [.5, .146, .48], [.66, .146, .44], [.8, .146, .52], [.8, .146, .57], [.86, .146, .6]], .015, '#b9b7a8')
  rod(g, [.6, .147, .38], [1.21, .147, .34], .016, new T.MeshStandardMaterial({ color: '#7c827e', roughness: .34, metalness: .65 }))
  for (const x of [.68, 1.12]) rod(g, [x, .147, .38 - (x - .6) * .0656], [x + .045, .147, .377 - (x - .6) * .0656], .021, '#4d4f4a', 12)
  // A dark stoppered bottle stands at the foot of the pier.
  const glaze = new T.MeshStandardMaterial({ color: '#241a12', roughness: .16, metalness: .25 })
  const bottle = new T.Mesh(new T.LatheGeometry([[0, 0], [.038, 0], [.042, .012], [.042, .15], [.034, .18], [.016, .2], [.015, .236], [.019, .24], [.019, .252], [0, .252]].map(([x, y]) => new T.Vector2(x, y)), 20), glaze)
  bottle.position.set(1.13, .13, .53)
  g.add(bottle)
  add(from, 'lane-hoses')

  // The patterned window on the side wall at the doorway end.
  from = g.children.length
  const window_ = new T.Group()
  window_.position.set(1.942, 1.18, .31)
  window_.rotation.y = -Math.PI / 2
  paneStrip(window_, { width: .48, height: 1.56 })
  g.add(window_)
  add(from, 'lane-standpipe-window')

  // Soot and damp blacken the plaster and the slab's underside above the doorway.
  from = g.children.length
  const soot = canvasMap(256, 256, c => {
    const r = random(143)
    const fall = c.createLinearGradient(0, 0, 0, 256)
    fall.addColorStop(0, 'rgba(16,12,8,.9)'); fall.addColorStop(.55, 'rgba(18,14,9,.6)'); fall.addColorStop(1, 'rgba(20,16,10,0)')
    c.fillStyle = fall; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 60; i++) {
      const x = r() * 256, y = r() * r() * 256, R = 8 + r() * 40, s = c.createRadialGradient(x, y, 0, x, y, R)
      s.addColorStop(0, 'rgba(10,8,5,.45)'); s.addColorStop(1, 'rgba(10,8,5,0)')
      c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 22; i++) { c.fillStyle = 'rgba(14,10,6,.35)'; c.fillRect(r() * 256, r() * 120, 1 + r() * 4, 30 + r() * 100) }
    // Fade out sideways so no edge shows on the wall.
    c.globalCompositeOperation = 'destination-in'
    const side = c.createLinearGradient(0, 0, 256, 0)
    side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(.25, '#000'); side.addColorStop(.9, '#000'); side.addColorStop(1, 'rgba(0,0,0,.4)')
    c.fillStyle = side; c.fillRect(0, 0, 256, 256)
  })
  const stain = new T.MeshStandardMaterial({ map: soot, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 })
  const upper = new T.Mesh(new T.PlaneGeometry(1.3, .83), stain)
  upper.position.set(1.29, 2.578, .886)
  upper.rotation.y = Math.PI
  g.add(upper)
  const under = new T.Mesh(new T.PlaneGeometry(1.2, .86), stain)
  under.position.set(1.32, 2.994, .45)
  under.rotation.x = Math.PI / 2
  g.add(under)
  add(from, 'lane-standpipe-wall')
}
