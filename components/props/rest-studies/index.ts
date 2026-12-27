import * as T from 'three'
import { box, rod, random, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { fabric } from './fabric'

export { bambooWash } from './bamboo-wash'
export { cageRack } from './cage-rack'
export { barredWindowBand } from './court-windows'
export { roofGarden } from './garden'
export { parasolTable } from './parasol-table'
export { roofSwing } from './swing'
export { sagLine } from './wash-line'

// Objects cut out from the rooftop photograph, the court photograph, the road front clinic board and the
// cross section drawings (P12, P30, P45, P60 to P66). Each stands with its base at the origin, facing +Z.

const metal = (color: string) => new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color, roughness: .8, metalness: .2 })
function add(g: T.Object3D, geo: T.BufferGeometry, material: T.Material, at: XYZ) {
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}

// P12: a flat floral cushion left on the slab, soft in the middle and pinched along its seams: a faded print,
// a piped edge, two sunk buttons, a split corner with the cotton showing and the dirt of the roof on it.
export function floralCushion() {
  const g = new T.Group(), wide = .72, long = .48
  const print = fabric('#8a5a52', 12, (c, r) => {
    for (let i = 0; i < 110; i++) {
      c.fillStyle = i % 3 ? '#4f6650b0' : '#32483cb0'
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 8 + r() * 9, 3 + r() * 2.5, r() * 6, 0, 7); c.fill()
    }
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 64 + 14 + r() * 36, y = Math.floor(i / 4) * 64 + 14 + r() * 36, size = 13 + r() * 9
      const [petal, heart] = [['#d8c4ac', '#a83c30'], ['#b8524a', '#e0b860'], ['#c8988c', '#6a2420'], ['#d8d0c0', '#b88a30']][i % 4]
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2 + i
        c.fillStyle = petal
        c.beginPath(); c.ellipse(x + Math.cos(a) * size * .55, y + Math.sin(a) * size * .55, size * .56, size * .34, a, 0, 7); c.fill()
        c.strokeStyle = '#3a1c1860'; c.lineWidth = 1; c.stroke()
      }
      c.fillStyle = heart
      c.beginPath(); c.arc(x, y, size * .34, 0, 7); c.fill()
    }
    // Sun bleaching, then water marks with their tide lines and ground-in grit.
    c.fillStyle = 'rgba(214,200,176,.2)'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 7; i++) {
      const x = r() * 256, y = r() * 256, size = 18 + r() * 34
      c.fillStyle = 'rgba(70,48,26,.14)'; c.strokeStyle = 'rgba(60,38,18,.16)'; c.lineWidth = 3
      c.beginPath(); c.ellipse(x, y, size, size * (.5 + r() * .4), r() * 3, 0, 7); c.fill(); c.stroke()
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(36,28,18,${r() * .4})`; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2) }
  }, 1500)
  // Where the two faces of cloth lie at u, v (-1 to 1 across and along).
  const at = (u: number, v: number, up: number) => {
    const puff = Math.max(0, 1 - u ** 4) * Math.max(0, 1 - v ** 4)
    const button = Math.exp(-(((u - .36) ** 2 + v * v) / .03)) + Math.exp(-(((u + .36) ** 2 + v * v) / .03))
    const crease = .006 * Math.sin(u * 9 + v * 4) * puff + .004 * Math.sin(v * 13 - u * 5) * puff
      + .007 * Math.sin(Math.atan2(v * long, u * wide) * 22) * (1 - puff) * puff * 3
    return new T.Vector3(u * wide / 2 * (1 - .07 * (1 - v * v)),
      .022 + (up > 0 ? .08 * puff ** .6 * (1 - .62 * button) * (1 - .18 * Math.exp(-(u * u + v * v) / .3)) : -.018 * puff ** .7) + up * crease,
      v * long / 2 * (1 - .09 * (1 - u * u)))
  }
  for (const up of [1, -1]) {
    const geo = new T.PlaneGeometry(2, 2, 48, 32).rotateX(-Math.PI / 2 * up)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) { const q = at(p.getX(i), p.getZ(i), up); p.setXYZ(i, q.x, q.y, q.z) }
    geo.computeVertexNormals()
    add(g, geo, print, [0, 0, 0])
  }
  const edge: T.Vector3[] = []
  for (const [from, to] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]])
    for (let k = 0; k < 16; k++) edge.push(at(from[0] + (to[0] - from[0]) * k / 16, from[1] + (to[1] - from[1]) * k / 16, 1))
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(edge, true), 256, .007, 6, true), fabric('#5a3a36', 14), [0, 0, 0])
  for (const u of [-.36, .36]) add(g, new T.SphereGeometry(.015, 14, 8).scale(1, .45, 1), fabric('#6a342e', 15), [at(u, 0, 1).x, at(u, 0, 1).y + .003, at(u, 0, 1).z])
  // Tufts of grey wadding pushing out of the split corner.
  const wadding = new T.MeshStandardMaterial({ color: '#837b6a', roughness: 1 }), r = random(16), corner = at(.93, .92, 1)
  for (let i = 0; i < 16; i++) {
    const tuft = add(g, new T.IcosahedronGeometry(.004 + r() * .005, 1), wadding, [corner.x - .02 + r() * .045, corner.y - .006 + r() * .012, corner.z - .016 + r() * .03])
    tuft.scale.set(1 + r(), .5, 1 + r() * .6)
  }
  // The shade it holds against the slab.
  const shade = add(g, new T.PlaneGeometry(wide * 1.25, long * 1.3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    const fade = c.createRadialGradient(32, 32, 12, 32, 32, 32)
    fade.addColorStop(0, 'rgba(0,0,0,.55)'); fade.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 64, 64)
  }) }), [0, .002, 0])
  shade.rotation.x = -Math.PI / 2
  return g
}

// P45: the white painted board of a western medicine doctor, brush lettering in black. Painted planks, so the
// joints show through, with the paint yellowed, crazed and flaked at the edges and rust run down from the screws.
export function doctorBoard() {
  const g = new T.Group(), r = random(45), wide = 1.6, high = .3
  const face = canvasMap(1600, 300, c => {
    c.fillStyle = '#d9d4c4'
    c.fillRect(0, 0, 1600, 300)
    for (let i = 0; i < 240; i++) {
      const x = r() * 1600, y = r() * 300, size = 8 + r() * r() * 110, fade = c.createRadialGradient(x, y, 0, x, y, size)
      const tone = i % 3 ? '150,118,62' : '246,243,232'
      fade.addColorStop(0, `rgba(${tone},${.05 + r() * .12})`); fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    // Three planks: the joints have opened through the paint.
    for (const y of [101, 202]) {
      c.strokeStyle = 'rgba(66,50,34,.55)'; c.lineWidth = 2.5
      c.beginPath(); c.moveTo(0, y)
      for (let x = 0; x <= 1600; x += 80) c.lineTo(x, y + (r() - .5) * 3)
      c.stroke()
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = c.lineCap = 'round'
    c.font = '900 236px "KaiTi", "STKaiti", "Kaiti TC", "DFKai-SB", "AR PL UKai TW", "Noto Serif CJK TC", serif'
    for (const [i, letter] of [...'西醫陳詠蘭'].entries()) {
      c.save()
      c.translate(184 + i * 308 + (r() - .5) * 12, 158 + (r() - .5) * 10)
      c.rotate((r() - .5) * .07)
      c.transform(.97, -.05, -.04, 1, 0, 0)
      // A red drop shadow laid first, as sign writers did, then the black stroke over it.
      c.fillStyle = '#8c2a1c'; c.fillText(letter, 6, 6)
      c.fillStyle = c.strokeStyle = '#14110f'; c.lineWidth = 4
      c.fillText(letter, 0, 0)
      c.strokeText(letter, 0, 0)
      c.restore()
    }
    // Crazing and long grain cracks over paint and lettering alike.
    for (let i = 0; i < 150; i++) {
      let x = r() * 1600, y = r() * 300
      c.strokeStyle = 'rgba(92,76,54,.35)'; c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 4; k++) { x += 8 + r() * 14; y += (r() - .5) * 7; c.lineTo(x, y) }
      c.stroke()
    }
    // Flakes gone to bare grey wood, mostly along the edges and joints.
    for (let i = 0; i < 260; i++) {
      const x = r() * 1600, edge = [r() * r() * 24, 300 - r() * r() * 34, 101, 202, r() * 300][i % 5], y = edge + (r() - .5) * 6
      c.fillStyle = i % 4 ? '#8a7a62' : '#6a5a46'
      c.beginPath()
      for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, reach = (.5 + r()) * (i % 17 ? 4 : 13); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * reach * 1.6, y + Math.sin(a) * reach * .7) }
      c.fill()
    }
    // Rain streaks from the hood and rust from each screw head.
    for (let i = 0; i < 60; i++) {
      const x = r() * 1600, long = 30 + r() * r() * 240, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(78,66,48,.26)'); run.addColorStop(1, 'rgba(78,66,48,0)')
      c.fillStyle = run; c.fillRect(x, 0, 2 + r() * 9, long)
    }
    for (const x of [25, 1575]) for (const y of [25, 275]) {
      const run = c.createLinearGradient(0, y, 0, y + 90)
      run.addColorStop(0, 'rgba(132,66,20,.75)'); run.addColorStop(1, 'rgba(132,66,20,0)')
      c.fillStyle = run; c.fillRect(x - 6, y, 9, 90)
      c.fillStyle = 'rgba(120,62,22,.5)'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill()
    }
  })
  face.anisotropy = 8
  box(g, [0, high / 2, -.012], [wide + .03, high + .02, .02], metal('#6d665c'))
  // A raised batten frame and the screws that hold the board to it.
  for (const e of [-1, 1]) {
    box(g, [0, high / 2 + e * (high / 2 + .008), .004], [wide + .044, .022, .022], metal('#4c3a2c'))
    box(g, [e * (wide / 2 + .011), high / 2, .004], [.022, high, .022], metal('#4c3a2c'))
    for (const s of [-1, 1]) rod(g, [e * (wide / 2 - .025), high / 2 + s * (high / 2 - .025), .001], [e * (wide / 2 - .025), high / 2 + s * (high / 2 - .025), .008], .009, '#3a332b', 8)
  }
  add(g, new T.PlaneGeometry(wide, high), new T.MeshStandardMaterial({ map: face, bumpMap: face, bumpScale: .5, roughness: .55 }), [0, high / 2, 0])
  for (const x of [-.55, .55]) box(g, [x, high + .012, .004], [.05, .04, .01], metal('#777066'))
  // A folded tin rain hood over the board, and bird lime and rain runs below it.
  box(g, [0, high + .05, .035], [wide + .12, .008, .1], metal('#5d5a52')).rotation.x = .34
  box(g, [0, high + .03, .083], [wide + .12, .024, .006], metal('#4c4a44'))
  for (const x of [-.7, -.35, 0, .35, .7]) box(g, [x, high + .034, .02], [.022, .03, .05], metal('#3a332b'))
  for (const [x, long] of [[-.62, .09], [-.19, .05], [.27, .13], [.66, .07]]) box(g, [x, -.02 - long / 2, .002], [.012, long, .002], metal('#6a4a2e'))
  return g
}
