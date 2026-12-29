import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'
import { enamelMug } from '../enamel-mug'
import { kettle } from '../kettle'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel } from './finish'

const GORES = 8
const SEATS = [-1, 1].map((side, i) => ({ x: side * .7, z: i ? .12 : -.06, yaw: side * .25 }))
const MUGS = [[.2, .12, .5, .6], [.14, -.22, -1.9, .25]]
const POT = [-.2, -.1]

// Cotton duck left out for years: a fine weave, grey mildew, pale fold lines and specks of roof soot.
function weave(c: CanvasRenderingContext2D, r: () => number, w: number, h: number) {
  for (let y = 0; y < h; y += 3) { c.fillStyle = r() < .5 ? 'rgba(28,22,12,.13)' : 'rgba(225,215,190,.07)'; c.fillRect(0, y, w, 1) }
  for (let x = 0; x < w; x += 3) { c.fillStyle = r() < .5 ? 'rgba(28,22,12,.11)' : 'rgba(225,215,190,.06)'; c.fillRect(x, 0, 1, h) }
  for (let i = 0; i < w * h / 90; i++) {
    c.fillStyle = r() < .65 ? 'rgba(30,28,18,.22)' : 'rgba(220,210,180,.14)'
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
}
function stain(c: CanvasRenderingContext2D, x: number, y: number, size: number, rgb: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, size)
  g.addColorStop(0, `rgba(${rgb},${alpha})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g
  c.fillRect(x - size, y - size, size * 2, size * 2)
}

// Parasol canvas: gores bleached unevenly, stitched seams, water lines and a mended patch. U runs round, V down.
function canvasCloth(seed: number) {
  const r = random(seed)
  const map = canvasMap(2048, 512, c => {
    for (let i = 0; i < GORES; i++) {
      c.fillStyle = ['#66583c', '#736346', '#5c5038', '#6d5f42'][(i * 3 + (i >> 2)) % 4]
      c.fillRect(i * 256, 0, 256, 512)
    }
    // The sun has bleached the crown, where the cloth faces straight up.
    const crown = c.createLinearGradient(0, 0, 0, 340)
    crown.addColorStop(0, 'rgba(176,166,136,.55)')
    crown.addColorStop(1, 'rgba(176,166,136,0)')
    c.fillStyle = crown
    c.fillRect(0, 0, 2048, 340)
    weave(c, r, 2048, 512)
    // Rain has carried the dirt down to the hem, in runs and tide lines.
    const hem = c.createLinearGradient(0, 260, 0, 512)
    hem.addColorStop(0, 'rgba(42,34,20,0)')
    hem.addColorStop(1, 'rgba(42,34,20,.55)')
    c.fillStyle = hem
    c.fillRect(0, 260, 2048, 252)
    for (let i = 0; i < 150; i++) {
      const x = r() * 2048, y = 90 + r() * 300, long = 40 + r() * 190, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(40,32,18,0)')
      run.addColorStop(.7, `rgba(40,32,18,${.08 + r() * .18})`)
      run.addColorStop(1, 'rgba(40,32,18,0)')
      c.fillStyle = run
      c.fillRect(x, y, 2 + r() * 9, long)
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * 2048, y = 80 + r() * 400
      c.strokeStyle = 'rgba(70,48,22,.3)'
      c.lineWidth = 1 + r() * 2
      c.beginPath()
      const wide = 12 + r() * 50, tall = 8 + r() * 24
      for (let k = 0; k <= 18; k++) { const t = k / 18 * Math.PI * 2, jag = .8 + r() * .35; c.lineTo(x + Math.cos(t) * wide * jag, y + Math.sin(t) * tall * jag) }
      c.stroke()
      c.fillStyle = 'rgba(80,58,28,.1)'; c.fill()
    }
    // Black mildew in clusters, thickest low down.
    for (let i = 0; i < 70; i++) {
      const x = r() * 2048, y = 512 - r() * r() * 380
      stain(c, x, y, 10 + r() * 26, '34,36,24', .3)
      for (let k = 0; k < 26; k++) { c.fillStyle = 'rgba(24,26,18,.5)'; c.fillRect(x + (r() - .5) * 40, y + (r() - .5) * 24, 1 + r() * 2, 1 + r() * 2) }
    }
    // Seams: a doubled strip with dirt along it and two rows of stitches. The first one wraps the join.
    for (let i = 0; i <= GORES; i++) {
      const x = i * 256
      c.fillStyle = 'rgba(40,30,16,.3)'; c.fillRect(x - 11, 0, 22, 512)
      c.fillStyle = 'rgba(214,202,168,.2)'; c.fillRect(x - 3, 0, 6, 512)
      c.strokeStyle = 'rgba(36,27,15,.8)'
      c.lineWidth = 2
      c.setLineDash([7, 5])
      for (const d of [-8, 8]) { c.beginPath(); c.moveTo(x + d, 0); c.lineTo(x + d, 512); c.stroke() }
      c.setLineDash([])
    }
    // The doubled hem catches dirt along the fold. Leave the last 12% for the hanging cloth.
    for (const y of [451, 507]) {
      c.fillStyle = 'rgba(32,24,15,.54)'
      c.fillRect(0, y - 4, 2048, 8)
      c.strokeStyle = 'rgba(205,188,147,.48)'
      c.lineWidth = 1
      c.setLineDash([3, 2])
      c.beginPath()
      c.moveTo(0, y - 2)
      c.lineTo(2048, y - 2)
      c.stroke()
      c.setLineDash([])
    }
    // A patch of newer cloth sewn over a tear, not quite square to the weave.
    c.save()
    c.translate(640, 330); c.rotate(.08)
    c.fillStyle = '#4f5548'; c.fillRect(0, 0, 92, 74)
    weave(c, r, 92, 74)
    c.strokeStyle = 'rgba(205,195,160,.65)'
    c.lineWidth = 2
    c.setLineDash([6, 4])
    c.strokeRect(6, 6, 80, 62)
    c.restore()
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .96, map, bumpMap: map, bumpScale: .24 })
}

// Plain duck for a stool seat, rubbed dark where people sit.
function seatCanvas(tone: string, seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    weave(c, r, 256, 256)
    stain(c, 128, 128, 96, '30,22,12', .5)
    for (let i = 0; i < 9; i++) stain(c, r() * 256, r() * 256, 10 + r() * 30, '34,28,16', .3)
    c.strokeStyle = 'rgba(30,22,12,.75)'
    c.lineWidth = 3
    c.setLineDash([8, 6])
    for (const x of [14, 242]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke() }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .7, roughness: .96, side: T.DoubleSide })
}

// One continuous skin. Closely spaced rows turn the canvas over the rim and back under the hem.
function canopy(material: T.Material) {
  const each = 24, across = GORES * each, position: number[] = [], uv: number[] = [], index: number[] = []
  // Drop, outward offset and texture row, measured from the last row of the sloping panels.
  const skirt = [[.025, .003, 451], [.075, .0035, 454], [.14, 0, 458], [.42, 0, 475],
    [.72, 0, 493], [.91, 0, 503], [.97, .002, 507], [1, 0, 510], [1, -.003, 511]]
  const rows = 20, steps = rows + skirt.length
  for (let j = 0; j <= steps; j++) {
    const t = Math.min(j / rows, 1)
    const [radius, height] = rib(t)
    for (let i = 0; i <= across; i++) {
      const a = i / across * Math.PI * 2, between = Math.sin((i % each) / each * Math.PI)
      const fold = Math.sin(a * 23 + t * 11) * Math.sin(a * 7 - t * 17)
      const slack = Math.max(0, 1 - Math.abs(a - 2.75) / .35)
      let r = radius * (1 - .06 * between * t)
      let y = height - .058 * between * Math.sin(Math.PI * t) + .006 * t * between * fold
      let row = t * 448
      if (j > rows) {
        const [drop, turn, v] = skirt[j - rows - 1]
        const pleat = .012 * Math.sin(a * 31 + drop * .7) + .006 * Math.cos(a * 19)
        r += turn + drop * (.012 + between * (.012 + pleat))
        y -= drop * (.05 + .055 * between + .006 * Math.sin(a * 17) + .05 * slack)
        row = v
      }
      position.push(Math.sin(a) * r, y, Math.cos(a) * r)
      uv.push(i / across, 1 - row / 512)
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

const RADIUS = .82
// Radius and height of the canvas from the crown (t 0) to the rib ends (t 1).
const rib = (t: number): [number, number] => [.0345 + t * (RADIUS - .0345), 1.94 - .34 * t - .09 * t * t]

// The parasol: pole in a concrete-filled tin, eight ribs and stretchers, a sagging canvas with a scalloped valance.
function parasol(iron: T.Material, pole: T.Material) {
  const g = new T.Group(), cloth = canvasCloth(63)
  g.add(canopy(cloth))
  const [rim, hem] = rib(1)
  for (let i = 0; i < GORES; i++) {
    const a = i * Math.PI * 2 / GORES, out = (r: number, y: number): XYZ => [Math.sin(a) * r, y, Math.cos(a) * r]
    wire(g, [0, .25, .5, .75, .976].map(t => { const [r, y] = rib(t); return out(r, y - .012) }), .006, iron)
    const [r, y] = rib(.55)
    rod(g, out(.035, 1.42), out(r, y - .014), .005, iron, 6)
    const tip = new T.Mesh(new T.SphereGeometry(.011, 8, 6), iron)
    tip.position.set(...out(rim - .012, hem - .008))
    g.add(tip)
  }
  rod(g, [0, 1.39, 0], [0, 1.45, 0], .042, iron, 14)
  rod(g, [0, 1.9, 0], [0, 1.99, 0], .034, iron, 14)
  const knob = new T.Mesh(new T.SphereGeometry(.032, 12, 10), iron)
  knob.position.y = 2.01
  g.add(knob)
  // Two lengths of pole with a collar and a cross pin, running down through the table into the tin.
  rod(g, [0, .12, 0], [0, 1.05, 0], .022, iron, 12)
  rod(g, [0, 1.02, 0], [0, 1.96, 0], .017, pole, 12)
  rod(g, [0, 1.0, 0], [0, 1.08, 0], .03, iron, 14)
  rod(g, [-.05, 1.05, 0], [.055, 1.05, 0], .006, pole, 6)
  const tin = paintedSteel('#44574c', 2.6, 19)
  const shell = new T.Mesh(new T.CylinderGeometry(.19, .175, .2, 28, 1, true), tin)
  shell.position.y = .1
  g.add(shell)
  for (const [y, radius] of [[.2, .19], [.14, .186], [.008, .176]]) {
    const lip = new T.Mesh(new T.TorusGeometry(radius, .006, 8, 32).rotateX(Math.PI / 2), tin)
    lip.position.y = y
    g.add(lip)
  }
  const fill = new T.Mesh(new T.CircleGeometry(.186, 28).rotateX(-Math.PI / 2), oldConcrete('#6d685c', 44))
  fill.position.y = .185
  g.add(fill)
  return g
}

// Table boards: weathered brown, open grain, cup rings and a grey bloom where the rain lies.
function boardWood(seed: number, top: number, lean: [number, number]) {
  const r = random(seed)
  const map = canvasMap(1024, 1024, c => {
    c.fillStyle = '#54402b'; c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 1500; i++) {
      const x = r() * 1024, y = r() * 1024, long = 60 + r() * 320
      c.strokeStyle = r() < .72 ? `rgba(26,16,8,${.15 + r() * .45})` : 'rgba(170,150,118,.25)'
      c.lineWidth = .7 + r() * r() * 3.5
      c.beginPath(); c.moveTo(x, y)
      c.bezierCurveTo(x + (r() - .5) * 9, y + long / 3, x + (r() - .5) * 9, y + long * 2 / 3, x + (r() - .5) * 7, y + long)
      c.stroke()
    }
    for (let i = 0; i < 46; i++) stain(c, r() * 1024, r() * 1024, 30 + r() * 130, r() < .5 ? '128,124,112' : '30,20,10', .34)
    for (let i = 0; i < 9; i++) {
      const x = r() * 1024, y = r() * 1024
      stain(c, x, y, 9 + r() * 12, '20,11,4', .9)
      c.strokeStyle = 'rgba(30,18,8,.55)'; c.lineWidth = 2
      for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(x, y, 5 + k * 4, 9 + k * 9, 0, 0, 7); c.stroke() }
    }
    for (let i = 0; i < 11; i++) {
      c.strokeStyle = `rgba(32,18,6,${.2 + r() * .3})`; c.lineWidth = 3 + r() * 3
      const from = r() * 7
      c.beginPath(); c.arc(260 + r() * 500, 260 + r() * 500, 42 * 1024 / 900, from, from + 3 + r() * 3.2); c.stroke()
    }
    // Project onto the wood itself. Open joints and the pole hole admit light.
    castShade(c, top, lean, .9, 1024)
    for (const [x, z, radius] of [[...POT, .1], ...MUGS.map(([x, z]) => [x, z, .055]), [0, 0, .048]]) {
      stain(c, (.5 + x / .9) * 1024, (.5 + z / .9) * 1024, radius * 1300, '12,8,4', .85)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .22, roughness: .78 })
}

// The round top: five boards with open joints in a tin band, on two battens, bored for the parasol pole.
function tableTop(top: number, iron: T.Material, lean: [number, number]) {
  const g = new T.Group(), board = boardWood(24, top, lean), R = .44, bore = .025, thick = .032, gap = .0022
  const cuts = [-R, -.262, -.09, .09, .262, R]
  for (let k = 0; k < 5; k++) {
    const x0 = cuts[k] + (k ? gap : .004), x1 = cuts[k + 1] - (k < 4 ? gap : .004), shape = new T.Shape()
    const xs = Array.from({ length: 13 }, (_, i) => x0 + (x1 - x0) * i / 12)
    const far = (x: number) => Math.sqrt((R - .002) ** 2 - x * x)
    // Shape y is the table's -z once the board is laid flat.
    shape.setFromPoints([...xs.map(x => new T.Vector2(x, -far(x))), ...xs.reverse().map(x => new T.Vector2(x, far(x)))])
    if (k === 2) shape.holes.push(new T.Path().absarc(0, 0, bore, 0, Math.PI * 2, true))
    const geometry = new T.ExtrudeGeometry(shape, { depth: thick - .004, bevelThickness: .002, bevelSize: .0016, bevelOffset: -.0016, bevelSegments: 1, curveSegments: 24 })
      .rotateX(-Math.PI / 2)
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + at.getX(i) / .9, .5 - at.getZ(i) / .9)
    const plank = new T.Mesh(geometry, board)
    // No two boards have worn quite level.
    plank.position.y = top - thick + .002 - (k % 2) * .0012
    g.add(plank)
  }
  const tin = paintedSteel('#5d625c', 2.4, 25)
  const band = new T.Mesh(new T.CylinderGeometry(.445, .445, .038, 64, 1, true), tin)
  band.position.y = top - .018
  g.add(band)
  for (const y of [.001, -.037]) {
    const roll = new T.Mesh(new T.TorusGeometry(.445, .0028, 6, 64).rotateX(Math.PI / 2), tin)
    roll.position.y = top + y
    g.add(roll)
  }
  // Battens under the boards, where the legs are fixed.
  const batten = oldTimber('#4a3620', 26)
  for (const z of [-.097, .097]) {
    const bar = new T.Mesh(new T.BoxGeometry(.7, .02, .05), batten)
    bar.position.set(0, top - thick - .0118, z)
    g.add(bar)
  }
  const collar = new T.Mesh(new T.TorusGeometry(bore + .006, .0055, 8, 24).rotateX(Math.PI / 2), iron)
  collar.position.y = top + .0055
  g.add(collar)
  // Nail heads over the battens.
  for (const x of [-.34, -.3, -.05, .05, -.14, .14, .3, .34]) for (const z of [-.097, .097]) {
    const nail = new T.Mesh(new T.CylinderGeometry(.005, .005, .0016, 8), iron)
    const boardY = Math.abs(x) === .14 ? top - .0012 : top
    nail.position.set(x, boardY + .0009, z)
    g.add(nail)
  }
  return g
}

// The roof is above the shadow camera. Project the same silhouette onto each receiving surface.
function castShade(c: CanvasRenderingContext2D, y: number, lean: [number, number], size: number, pixels: number) {
  const px = pixels / size
  const onto = (x: number, h: number, z: number): [number, number] =>
    [(x + lean[0] * (h - y) + size / 2) * px, (z + lean[1] * (h - y) + size / 2) * px]
  const fill = (points: [number, number][]) => {
    c.beginPath()
    for (const p of points) c.lineTo(...p)
    c.closePath()
    c.fill()
  }
  c.save()
  c.fillStyle = c.strokeStyle = '#080a10'
  c.filter = 'blur(' + px * .012 + 'px)'
  c.globalAlpha = y > .7 ? .36 : 1
  const [r, h] = rib(1)
  fill(Array.from({ length: GORES * 12 }, (_, i) => {
    const a = i / (GORES * 12) * Math.PI * 2, sag = Math.sin((i % 12) / 12 * Math.PI)
    const far = r * (1 - .06 * sag)
    const drop = lean[0] * Math.sin(a) + lean[1] * Math.cos(a) < 0 ? .05 + .055 * sag : 0
    return onto(Math.sin(a) * far, h - drop, Math.cos(a) * far)
  }))
  if (y < .7) {
    c.filter = 'blur(1.4px)'
    fill(Array.from({ length: 48 }, (_, i) => onto(Math.sin(i * Math.PI / 24) * .446, .72, Math.cos(i * Math.PI / 24) * .446)))
    for (const { x, z, yaw } of SEATS) {
      const point = (u: number, v: number, height: number) =>
        onto(x + u * Math.cos(yaw) + v * Math.sin(yaw), height, z + v * Math.cos(yaw) - u * Math.sin(yaw))
      fill([point(-.16, -.14, .426), point(.16, -.14, .426), point(.16, .14, .426), point(-.16, .14, .426)])
      c.lineWidth = .024 * px
      for (const d of [-1, 1]) for (const e of [-1, 1]) {
        const v = e * .15 + d * .012
        c.beginPath()
        c.moveTo(...point(-d * .15, v, .012))
        c.lineTo(...point(d * .15, v, .406))
        c.stroke()
      }
    }
  }
  c.restore()
}

function roofShade(lean: [number, number]) {
  const y = .0056, size = 3.2
  const geometry = new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2)
  const map = canvasMap(512, 512, c => castShade(c, y, lean, size, 512))
  const sheet = new T.Mesh(geometry, new T.MeshBasicMaterial({ map, transparent: true, opacity: .58, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3 }))
  sheet.position.y = y
  sheet.userData.contact = true
  return sheet
}

const seatHeight = (x: number) => .426 - .035 * (1 - (x / .16) ** 2)

// A folding stool: two crossed tube frames pinned at the middle under a sagging canvas seat.
function foldingStool(iron: T.Material, cloth: T.Material) {
  const g = new T.Group(), high = .426, wide = .15, deep = .15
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
  const seat = new T.PlaneGeometry(wide * 2 + .02, deep * 1.85, 24, 4).rotateX(-Math.PI / 2)
  const at = seat.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, seatHeight(at.getX(i)))
  seat.computeVertexNormals()
  g.add(new T.Mesh(seat, cloth))
  const shade = contactShadow(.4, .4)
  g.add(shade)
  return g
}

// P63: a parasol over a round table with two folding stools on the roof, the tea things left out. lean is which way
// and how far the sun throws the shade, in this piece's own X and Z per metre of height.
export function parasolTable(lean: [number, number] = [0, 0]) {
  const g = new T.Group(), r = random(630)
  const iron = paintedSteel('#343832', 2.2, 22), pole = paintedSteel('#6f746c', 2, 23)
  g.add(parasol(iron, pole))
  // A round top of boards with a tin band, on three legs that meet on a ring.
  const top = .72
  g.add(tableTop(top, iron, lean))
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .5, out = (far: number, y: number): XYZ => [Math.sin(a) * far, y, Math.cos(a) * far]
    rod(g, out(.3, .012), out(.11, top - .036), .017, iron, 10)
    const foot = new T.Mesh(new T.CylinderGeometry(.03, .035, .014, 14), iron)
    foot.position.set(...out(.302, .007))
    g.add(foot)
  }
  for (const [y, radius] of [[.3, .235], [top - .07, .122]]) {
    const hoop = new T.Mesh(new T.TorusGeometry(radius, .008, 8, 40).rotateX(Math.PI / 2), iron)
    hoop.position.y = y
    g.add(hoop)
  }
  const pot = kettle()
  pot.scale.setScalar(.8)
  pot.position.set(POT[0], top + .0002, POT[1])
  pot.rotation.y = .6
  g.add(pot)
  for (const [x, z, yaw, tea] of MUGS) {
    const mug = enamelMug(tea)
    mug.position.set(x, top - .001, z)
    mug.rotation.y = yaw
    g.add(mug)
  }
  // A folded newspaper held down by a saucer of melon seed shells.
  const news = canvasMap(256, 192, c => {
    c.fillStyle = '#948d78'; c.fillRect(0, 0, 256, 192)
    c.fillStyle = '#8a2a20'; c.fillRect(14, 10, 150, 22)
    c.fillStyle = '#35322c'
    for (let x = 12; x < 244; x += 9) for (let y = 40; y < 180; y += 3) if (r() < .8) c.fillRect(x, y, 5, 1 + (r() < .1 ? 1 : 0))
    c.fillStyle = '#6a665c'; c.fillRect(140, 50, 92, 62)
    c.fillStyle = 'rgba(120,90,40,.16)'; c.fillRect(0, 0, 256, 192)
  })
  const paper = new T.Mesh(new T.BoxGeometry(.25, .006, .19), new T.MeshStandardMaterial({ map: news, roughness: .9 }))
  paper.position.set(-.04, top + .0049, .22)
  paper.rotation.y = -.35
  g.add(paper)
  const saucer = new T.Mesh(new T.LatheGeometry([[0, 0], [.035, .001], [.062, .016], [.058, .018], [.034, .006], [0, .005]]
    .map(([x, y]) => new T.Vector2(x, y)), 28), paintedSteel('#9c9a8e', 1.2, 27))
  saucer.position.set(-.05, top + .008, .22)
  g.add(saucer)
  // Leave space between the husks and follow the shallow slope of the dish.
  const husks: T.Vector2[] = []
  for (let i = 0; i < 70; i++) {
    const point = new T.Vector2(r() - .5, r() - .5).multiplyScalar(.054)
    if (point.length() > .026 || husks.some(other => other.distanceTo(point) < .0142)) continue
    husks.push(point)
    const shell = new T.Mesh(new T.SphereGeometry(.007, 8, 6).scale(1, .25, .6), oldTimber('#3a281c', 28))
    shell.position.set(point.x, .007 + point.length() / 34, point.y)
    shell.rotation.y = r() * 6
    saucer.add(shell)
  }
  const seatCloth = [seatCanvas('#6b5c40', 64), seatCanvas('#3f5263', 65)]
  for (const [i, { x, z, yaw }] of SEATS.entries()) {
    const seat = foldingStool(iron, seatCloth[i])
    seat.position.set(x, 0, z)
    seat.rotation.y = yaw
    g.add(seat)
  }
  // The palm leaf bends into the sling. The stem projects over the open end, clear of the side rails.
  const fan = new T.Group(), palm = oldTimber('#82693c', 29)
  const leaf = new T.RingGeometry(.002, .11, 64, 10).rotateX(-Math.PI / 2)
  const points = leaf.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i) * 1.1
    const angle = Math.atan2(x, .125 - z)
    const fold = .002 * (1 - Math.cos(angle * 32)) * Math.min(1, (.125 - z) * 8)
    points.setXYZ(i, x, seatHeight(x) + .001 + fold, z)
  }
  leaf.computeVertexNormals()
  fan.add(new T.Mesh(leaf, palm))
  rod(fan, [0, .401, .122], [0, .405, .21], .007, palm, 8)
  fan.position.set(SEATS[1].x, 0, SEATS[1].z)
  fan.rotation.y = SEATS[1].yaw
  g.add(fan)
  const under = contactShadow(.85, .85)
  g.add(under)
  const rings = floorMark(1.9, 1.3, '80,66,44', .2, 63)
  g.add(rings)
  const joint = joined(g)
  joint.add(roofShade(lean))
  return joint
}
