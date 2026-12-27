import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'
import { enamelMug } from '../enamel-mug'
import { kettle } from '../kettle'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel } from './finish'

const GORES = 8

// Parasol canvas: gores bleached unevenly, stitched seams, water lines and a mended patch. U runs round, V down.
function canvasCloth(seed: number) {
  const r = random(seed)
  return new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .93, map: canvasMap(1024, 256, c => {
    for (let i = 0; i < GORES; i++) {
      c.fillStyle = i % 2 ? '#8d7a56' : '#aa9b76'
      c.fillRect(i * 128, 0, 128, 256)
      c.strokeStyle = 'rgba(70,56,36,.55)'
      c.lineWidth = 2
      c.setLineDash([5, 4])
      for (const x of [i * 128 + 4, i * 128 + 124]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke() }
    }
    c.setLineDash([])
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = r() < .5 ? 'rgba(60,45,25,.09)' : 'rgba(255,250,230,.09)'
      c.fillRect(r() * 1024, r() * 256, r() < .5 ? 1 : 8, r() < .5 ? 8 : 1)
    }
    // Rain has carried the dirt down to the hem and left tide lines.
    const hem = c.createLinearGradient(0, 140, 0, 256)
    hem.addColorStop(0, 'rgba(90,68,38,0)')
    hem.addColorStop(1, 'rgba(90,68,38,.42)')
    c.fillStyle = hem
    c.fillRect(0, 140, 1024, 116)
    for (let i = 0; i < 26; i++) {
      const x = r() * 1024, y = 40 + r() * 200
      c.strokeStyle = 'rgba(110,80,42,.3)'
      c.lineWidth = 1 + r()
      c.beginPath(); c.ellipse(x, y, 8 + r() * 30, 4 + r() * 14, r(), 0, 7); c.stroke()
      c.fillStyle = 'rgba(110,80,42,.09)'; c.fill()
    }
    c.fillStyle = '#8f8568'
    c.fillRect(300, 150, 46, 38)
    c.strokeStyle = 'rgba(40,32,22,.7)'
    c.lineWidth = 1.5
    c.setLineDash([4, 3])
    c.strokeRect(303, 153, 40, 32)
  }) })
}

// A sheet swept round the pole. at(t) gives the radius and height at t from 0 to 1; each panel sags between ribs.
function canopy(steps: number, at: (t: number, between: number) => [number, number], material: T.Material) {
  const across = GORES * 8, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= steps; j++) {
    for (let i = 0; i <= across; i++) {
      const a = i / across * Math.PI * 2, between = Math.sin((i % 8) / 8 * Math.PI)
      const [r, y] = at(j / steps, between)
      position.push(Math.sin(a) * r, y, Math.cos(a) * r)
      uv.push(i / across, 1 - j / steps)
    }
  }
  for (let j = 0; j < steps; j++) {
    for (let i = 0; i < across; i++) {
      const a = j * (across + 1) + i, b = a + across + 1
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// The parasol: pole in a concrete-filled tin, eight ribs and stretchers, a sagging canvas with a scalloped valance.
function parasol(iron: T.Material, pole: T.Material) {
  const g = new T.Group(), cloth = canvasCloth(63), radius = .82
  // Radius and height of the canvas from the crown (t 0) to the rib ends (t 1).
  const rib = (t: number): [number, number] => [.03 + t * (radius - .03), 1.94 - .34 * t - .09 * t * t]
  g.add(canopy(10, (t, between) => {
    const [r, y] = rib(t)
    return [r * (1 - .035 * between * t), y - .035 * between * Math.sin(Math.PI * Math.min(1, t * 1.1))]
  }, cloth))
  const [rim, hem] = rib(1)
  g.add(canopy(3, (t, between) => [rim * (1 - .035 * between) + t * .012 * (1 + between), hem - t * (.05 + .045 * between)], cloth))
  for (let i = 0; i < GORES; i++) {
    const a = i * Math.PI * 2 / GORES, out = (r: number, y: number): XYZ => [Math.sin(a) * r, y, Math.cos(a) * r]
    wire(g, [0, .25, .5, .75, 1].map(t => { const [r, y] = rib(t); return out(r, y - .012) }), .006, iron)
    const [r, y] = rib(.55)
    rod(g, out(.035, 1.42), out(r, y - .014), .005, iron, 6)
    const tip = new T.Mesh(new T.SphereGeometry(.011, 8, 6), iron)
    tip.position.set(...out(rim + .004, hem - .012))
    g.add(tip)
  }
  rod(g, [0, 1.39, 0], [0, 1.45, 0], .042, iron, 14)
  rod(g, [0, 1.9, 0], [0, 1.99, 0], .034, iron, 14)
  const knob = new T.Mesh(new T.SphereGeometry(.032, 12, 10), pole)
  knob.position.y = 2.01
  g.add(knob)
  // Two lengths of pole with a collar and a cross pin, running down through the table into the tin.
  rod(g, [0, .12, 0], [0, 1.05, 0], .022, iron, 12)
  rod(g, [0, 1.02, 0], [0, 1.96, 0], .017, pole, 12)
  rod(g, [0, 1.0, 0], [0, 1.08, 0], .03, iron, 14)
  rod(g, [-.05, 1.05, 0], [.055, 1.05, 0], .006, pole, 6)
  const tin = paintedSteel('#5f7468', 2.2, 19)
  const shell = new T.Mesh(new T.CylinderGeometry(.19, .175, .2, 28, 1, true), tin)
  shell.position.y = .1
  g.add(shell)
  const lip = new T.Mesh(new T.TorusGeometry(.19, .008, 8, 32).rotateX(Math.PI / 2), tin)
  lip.position.y = .2
  g.add(lip)
  const fill = new T.Mesh(new T.CircleGeometry(.186, 28).rotateX(-Math.PI / 2), oldConcrete('#8b867a', 44))
  fill.position.y = .185
  g.add(fill)
  return g
}

// A folding stool: two crossed tube frames pinned at the middle under a sagging canvas seat.
function foldingStool(iron: T.Material, cloth: T.Material) {
  const g = new T.Group(), high = .43, wide = .15, deep = .15
  for (const d of [-1, 1]) {
    const z = d * .012
    for (const e of [-1, 1]) {
      rod(g, [d * wide, high - .02, e * deep + z], [-d * wide, .012, e * deep + z], .012, iron, 10)
      const shoe = new T.Mesh(new T.CylinderGeometry(.016, .018, .024, 10), oldTimber('#2e2822', 33))
      shoe.position.set(-d * wide, .012, e * deep + z)
      g.add(shoe)
    }
    rod(g, [d * wide, high - .02, -deep - .02], [d * wide, high - .02, deep + .02], .014, iron, 10)
    rod(g, [-d * wide, .045, -deep], [-d * wide, .045, deep], .007, iron, 8)
  }
  for (const e of [-1, 1]) rod(g, [0, high / 2, e * (deep - .03)], [0, high / 2, e * (deep + .025)], .009, iron, 8)
  const seat = new T.PlaneGeometry(wide * 2 + .02, deep * 1.85, 12, 4).rotateX(-Math.PI / 2)
  const at = seat.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, high - .004 - .035 * (1 - (at.getX(i) / (wide + .01)) ** 2))
  seat.computeVertexNormals()
  g.add(new T.Mesh(seat, cloth))
  const shade = contactShadow(.4, .4)
  g.add(shade)
  return g
}

// P63: a parasol over a round table with two folding stools on the roof, the tea things left out.
export function parasolTable() {
  const g = new T.Group(), r = random(630)
  const iron = paintedSteel('#4c4f4a', 1.4, 22), pole = paintedSteel('#a9aca4', .9, 23)
  g.add(parasol(iron, pole))
  // A round top of boards with a tin band, on three legs that meet on a ring.
  const board = oldTimber('#76593a', 24), top = .72
  const disc = new T.CylinderGeometry(.44, .44, .032, 48)
  const uv = disc.attributes.uv, p = disc.attributes.position
  for (let i = 0; i < uv.count; i++) if (Math.abs(disc.attributes.normal.getY(i)) > .5) uv.setXY(i, p.getX(i) / .7, p.getZ(i) / .7)
  const slab = new T.Mesh(disc, board)
  slab.position.y = top - .016
  g.add(slab)
  const band = new T.Mesh(new T.CylinderGeometry(.446, .446, .038, 48, 1, true), paintedSteel('#8a8d86', 1.6, 25))
  band.position.y = top - .018
  g.add(band)
  // The joints between the boards.
  for (const x of [-.27, -.09, .09, .27]) {
    const long = Math.sqrt(.44 ** 2 - x * x) * 2 - .012
    const seam = new T.Mesh(new T.BoxGeometry(.004, .0012, long), oldTimber('#4a3620', 26))
    seam.position.set(x, top + .0004, 0)
    g.add(seam)
  }
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .5, out = (far: number, y: number): XYZ => [Math.sin(a) * far, y, Math.cos(a) * far]
    rod(g, out(.3, .012), out(.11, top - .04), .017, iron, 10)
    const foot = new T.Mesh(new T.CylinderGeometry(.03, .035, .014, 14), iron)
    foot.position.set(...out(.302, .007))
    g.add(foot)
  }
  for (const [y, radius] of [[.3, .235], [top - .045, .12]]) {
    const hoop = new T.Mesh(new T.TorusGeometry(radius, .008, 8, 40).rotateX(Math.PI / 2), iron)
    hoop.position.y = y
    g.add(hoop)
  }
  const pot = kettle()
  pot.scale.setScalar(.8)
  pot.position.set(-.2, top, -.1)
  pot.rotation.y = .6
  g.add(pot)
  for (const [x, z, yaw, tea] of [[.2, .12, .5, .6], [.14, -.22, -1.9, .25]]) {
    const mug = enamelMug(tea)
    mug.position.set(x, top, z)
    mug.rotation.y = yaw
    g.add(mug)
  }
  // A folded newspaper held down by a saucer of melon seed shells.
  const news = canvasMap(256, 192, c => {
    c.fillStyle = '#cfc8b4'; c.fillRect(0, 0, 256, 192)
    c.fillStyle = '#8a2a20'; c.fillRect(14, 10, 150, 22)
    c.fillStyle = '#35322c'
    for (let x = 12; x < 244; x += 9) for (let y = 40; y < 180; y += 3) if (r() < .8) c.fillRect(x, y, 5, 1 + (r() < .1 ? 1 : 0))
    c.fillStyle = '#6a665c'; c.fillRect(140, 50, 92, 62)
    c.fillStyle = 'rgba(120,90,40,.16)'; c.fillRect(0, 0, 256, 192)
  })
  const paper = new T.Mesh(new T.BoxGeometry(.25, .006, .19), new T.MeshStandardMaterial({ map: news, roughness: .9 }))
  paper.position.set(-.04, top + .003, .22)
  paper.rotation.y = -.35
  g.add(paper)
  const saucer = new T.Mesh(new T.LatheGeometry([[0, 0], [.035, .001], [.062, .016], [.058, .018], [.034, .006], [0, .005]]
    .map(([x, y]) => new T.Vector2(x, y)), 28), paintedSteel('#d5d2c6', .5, 27))
  saucer.position.set(-.05, top + .006, .22)
  g.add(saucer)
  for (let i = 0; i < 26; i++) {
    const shell = new T.Mesh(new T.SphereGeometry(.007, 6, 4).scale(1, .25, .6), oldTimber('#3a281c', 28))
    shell.position.set(-.05 + (r() - .5) * .06, top + .016 + r() * .004, .22 + (r() - .5) * .06)
    shell.rotation.y = r() * 6
    g.add(shell)
  }
  const seatCloth = [canvasCloth(64), new T.MeshStandardMaterial({ map: canvasCloth(65).map, color: '#7f94a2', roughness: .93, side: T.DoubleSide })]
  for (const [i, s] of [-1, 1].entries()) {
    const seat = foldingStool(iron, seatCloth[i])
    seat.position.set(s * .7, 0, i ? .12 : -.06)
    seat.rotation.y = s * .25
    g.add(seat)
  }
  // A palm leaf fan left on one stool.
  const fan = new T.Group(), palm = oldTimber('#b39a62', 29)
  const leaf = new T.Mesh(new T.CircleGeometry(.11, 24).scale(1, 1.1, 1).rotateX(-Math.PI / 2), palm)
  fan.add(leaf)
  for (let i = -4; i <= 4; i++) rod(fan, [0, .002, .11], [Math.sin(i * .24) * .11, .002, -Math.cos(i * .24) * .11], .0018, oldTimber('#7a6236', 30), 4)
  rod(fan, [0, .002, .1], [0, .002, .21], .008, palm, 8)
  fan.position.set(.69, .408, .1)
  fan.rotation.set(0, .9, .02)
  g.add(fan)
  const under = contactShadow(.85, .85)
  g.add(under)
  const rings = floorMark(1.9, 1.3, '80,66,44', .2, 63)
  g.add(rings)
  return joined(g)
}
