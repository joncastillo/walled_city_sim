import * as T from 'three'
import { suspend } from '../../../engine/cloth'
import { box, rod, wire, random, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'

export { bambooWash } from './bamboo-wash'
export { cageRack } from './cage-rack'
export { roofGarden } from './garden'
export { parasolTable } from './parasol-table'
export { roofSwing } from './swing'

// Objects cut out from the rooftop photograph, the court photograph, the road front clinic board and the
// cross section drawings (P12, P30, P45, P60 to P66). Each stands with its base at the origin, facing +Z.

// Woven cloth: a base colour under warp, weft and blotches, with an optional printed motif.
function fabric(color: string, seed: number, print?: (c: CanvasRenderingContext2D, r: () => number) => void, grain = 1500) {
  const r = random(seed)
  return new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 256, 256)
    print?.(c, r)
    for (let i = 0; i < grain; i++) {
      c.fillStyle = r() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'
      c.fillRect(r() * 256, r() * 256, r() < .5 ? 1 : 9, r() < .5 ? 9 : 1)
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 256, y = r() * 256, g = c.createRadialGradient(x, y, 2, x, y, 20 + r() * 40)
      g.addColorStop(0, 'rgba(60,40,20,.16)')
      g.addColorStop(1, 'rgba(60,40,20,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }
  }) })
}
const metal = (color: string) => new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color, roughness: .8, metalness: .2 })
const concrete = (color: string) => new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color, roughness: .95 })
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

// What shows behind the court windows: four households side by side, each lit and furnished its own way.
function courtRooms(r: () => number) {
  return canvasMap(1024, 320, c => {
    // Room edges in the picture match the heavy posts of the frame.
    const edges = [0, 205, 594, 800, 1024]
    const paint = (x: number, y: number, w: number, h: number, tone: string) => { c.fillStyle = tone; c.fillRect(x, y, w, h) }
    const glow = (x: number, y: number, R: number, tone: string, to = 'rgba(20,60,30,0)') => { const g = c.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, tone); g.addColorStop(1, to); paint(x - R, y - R, R * 2, R * 2, g as unknown as string) }
    for (let i = 0; i < 4; i++) {
      const x0 = edges[i], w = edges[i + 1] - x0
      c.save(); c.beginPath(); c.rect(x0, 0, w, 320); c.clip()
      paint(x0, 0, w, 320, ['#2c5236', '#3c7048', '#21402c', '#14281c'][i])
      if (i < 3) {
        // A bare tube near the ceiling and its light on the distempered wall.
        const tx = x0 + w * (.3 + r() * .4), ty = 26 + r() * 30
        glow(tx, ty, 220 - i * 30, i === 1 ? 'rgba(214,255,206,.85)' : 'rgba(180,230,176,.6)')
        paint(tx - 36, ty - 4, 72, 8, '#f4fff0')
      }
      // Wall shelf with jars and tins, seen as dark shapes with a rim of light.
      const shelf = 150 + r() * 40
      paint(x0 + 14, shelf, w * .6, 7, '#132218')
      for (let x = x0 + 20; x < x0 + w * .58; x += 14 + r() * 16) { const h = 14 + r() * 32, wide = 9 + r() * 12; paint(x, shelf - h, wide, h, ['#16281c', '#223a28', '#3a3422'][Math.floor(r() * 3)]); paint(x, shelf - h, 2, h, 'rgba(190,240,190,.3)') }
      // Cupboard or bunk below, with its edge caught by the lamp.
      const bx = x0 + r() * w * .4, bw = w * (.3 + r() * .3), by = 200 + r() * 50
      paint(bx, by, bw, 320 - by, '#10200f'); paint(bx, by, bw, 4, 'rgba(170,225,170,.45)'); paint(bx + bw / 2, by + 8, 3, 320 - by, 'rgba(170,225,170,.18)')
      // Shirts on hangers from a rail.
      paint(x0, 78, w, 3, '#14241a')
      for (let k = 0, n = Math.floor(r() * 4) + (i === 2 ? 2 : 0); k < n; k++) {
        const x = x0 + 16 + r() * (w - 60), long = 56 + r() * 50
        c.fillStyle = ['rgba(12,26,18,.9)', 'rgba(120,150,120,.7)', 'rgba(90,60,48,.8)'][Math.floor(r() * 3)]
        c.beginPath(); c.moveTo(x + 14, 80); c.lineTo(x + 34, 94); c.lineTo(x + 28, 106); c.lineTo(x + 26, 80 + long); c.lineTo(x + 2, 80 + long); c.lineTo(x, 106); c.lineTo(x - 6, 94); c.fill()
      }
      if (i !== 1) {
        // A curtain drawn part way, hanging in folds.
        const cw = w * (.22 + r() * .25), cx = r() < .5 ? x0 : x0 + w - cw
        for (let x = 0; x < cw; x += 9) paint(cx + x, 0, 9, 300 - r() * 14, 'rgba(' + (i === 3 ? '70,40,36' : '130,128,82') + ',' + (.55 + .35 * Math.sin(x * .24)) + ')')
      }
      c.restore()
    }
    // Panes broken and patched with newsprint and card.
    for (let k = 0; k < 7; k++) {
      const x = Math.floor(r() * 30) * (1024 / 30) + 4, y = [6, 90, 206][Math.floor(r() * 3)], h = 56 + r() * 26
      paint(x, y, 26, h, k % 3 ? '#8c9a78' : '#5a4c32')
      for (let line = y + 6; line < y + h - 4; line += 5) paint(x + 3, line, 14 + r() * 8, 1.5, 'rgba(24,34,22,.5)')
    }
    // Grime on the glass: runs, smears and dirt banked along each transom.
    for (let i = 0; i < 520; i++) paint(r() * 1024, r() * 320, 1 + r() * 3, 4 + r() * r() * 46, 'rgba(6,20,10,' + r() * .3 + ')')
    for (const y of [116, 205, 320]) { const g = c.createLinearGradient(0, y - 30, 0, y); g.addColorStop(0, 'rgba(8,16,8,0)'); g.addColorStop(1, 'rgba(8,16,8,.6)'); paint(0, y - 30, 1024, 30, g as unknown as string) }
  })
}

// P30: the barred windows that ring the court, lit green from the tubes inside.
export function barredWindowBand(width = 3.6, height = 1.15) {
  const g = new T.Group(), r = random(30)
  // Iron and concrete take a little of the green that spills from the glass, so they read in the dark court.
  const lift = (m: T.MeshStandardMaterial, tone: string, amount: number) => { m.emissive = new T.Color(tone); m.emissiveIntensity = amount; return m }
  const iron = lift(metal('#2c332d'), '#2a4a2e', .05), frame = lift(concrete('#6b7162'), '#2c4a32', .08)
  add(g, new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map: courtRooms(r), color: '#d8d8d8' }), [0, height / 2, 0])
  // Timber sashes behind the bars, each light framed, and two casements swung out into the court.
  const timber = lift(concrete('#52604a'), '#2a4a2e', .06)
  for (let i = 0; i <= 10; i++) box(g, [-width / 2 + i * width / 10, height / 2, .012], [.035, height, .022], timber)
  // The rails are a hair thinner than the uprights, so the two never share a face.
  for (const y of [.02, height * .68, height - .02]) box(g, [0, y, .012], [width, .035, .018], timber)
  const glass = new T.MeshStandardMaterial({ color: '#4c6a54', transparent: true, opacity: .45, roughness: .15, metalness: .3, emissive: '#1c3a24', depthWrite: false, side: T.DoubleSide })
  for (const [x, turn] of [[-width * .1, -.7], [width * .3, -.45]] as const) {
    const leaf = new T.Group(); leaf.position.set(x, 0, .11); leaf.rotation.y = turn; g.add(leaf)
    const w = width / 10 - .03, high = height * .66
    for (const dx of [0, w]) box(leaf, [dx, high / 2 + .03, 0], [.026, high, .022], timber)
    for (const y of [.04, high / 2, high]) box(leaf, [w / 2, y, 0], [w, .026, .022], timber)
    add(leaf, new T.PlaneGeometry(w, high - .04), glass, [w / 2, high / 2 + .02, 0])
  }
  for (let x = -width / 2; x <= width / 2 + .001; x += width / 30) rod(g, [x, 0, .06], [x, height, .06], .009, iron, 6)
  for (const y of [.02, height * .36, height * .72, height - .02]) box(g, [0, y, .06], [width, .022, .022], iron)
  for (const x of [-width / 2, -width * .3, width * .08, width / 2]) box(g, [x, height / 2, .065], [.05, height, .03], iron)
  for (let x = -width * .47; x < -width * .31; x += .06) rod(g, [x, .1, .085], [x, height - .1, .085], .007, iron, 5)
  for (const y of [.1, height * .5, height - .1]) box(g, [-width * .39, y, .085], [width * .17, .025, .02], iron)
  // Rust where the rails cross the bars.
  const rust = lift(metal('#8a4c2a'), '#3a2414', .2)
  for (let x = -width / 2; x <= width / 2 + .001; x += width / 30) for (const y of [.02, height * .36, height * .72]) if (r() < .45) box(g, [x, y, .073], [.018 + r() * .012, .024 + r() * .02, .004], rust)
  // Cloths and a towel thrown over the middle rail to dry.
  for (const [x, w, h, color] of [[-.95, .3, .34, '#8a8c80'], [-.55, .18, .26, '#7c4a40'], [.55, .34, .46, '#9aa090'], [1.45, .22, .3, '#48586c']] as const) {
    const cloth = garment('towel', w, h, lift(fabric(color, Math.round(x * 100) + 700) as T.MeshStandardMaterial, color, .1), x * 7)
    cloth.position.set(x, height * .72 + .012, .1); g.add(cloth)
    rod(g, [x - w * .5, height * .72 + .014, .086], [x + w * .5, height * .72 + .014, .086], .012, '#3a3c34', 6)
  }
  box(g, [0, -.09, .09], [width + .3, .18, .24], frame)
  for (let i = 0; i < 40; i++) box(g, [(r() - .5) * width, .01 + r() * .02, .15 + r() * .06], [.04 + r() * .09, .01 + r() * .03, .03], i % 3 ? '#4a4b3c' : '#8b8a74')
  // Tins of spring onion and an enamel basin kept on the sill.
  for (const [x, rad, h, color] of [[-1.5, .055, .13, '#8a3c30'], [-1.36, .045, .1, '#8c8a78'], [.12, .11, .05, '#b0b4a4'], [1.02, .06, .12, '#3c5a68']] as const) {
    rod(g, [x, 0, .17], [x, h, .17], rad, lift(metal(color), color, .12), 14)
    if (rad < .1) for (let k = 0; k < 9; k++) rod(g, [x + (r() - .5) * rad, h, .17 + (r() - .5) * rad], [x + (r() - .5) * .12, h + .08 + r() * .16, .17 + (r() - .5) * .08], .004, '#3f6a34', 4)
  }
  box(g, [0, height + .14, .12], [width + .3, .28, .3], frame)
  for (const s of [-1, 1]) box(g, [s * (width / 2 + .1), height / 2, .08], [.16, height, .2], frame)
  // Damp has run down from the sill and the head in dark tongues.
  const runs = new T.MeshStandardMaterial({ color: '#141c14', roughness: .5 })
  for (let i = 0; i < 26; i++) { const long = .03 + r() * r() * .15; box(g, [(r() - .5) * width, -long / 2 - .002, .211], [.012 + r() * .05, long, .002], runs) }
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

// A hanging garment cut to shape, with a few soft folds. Its top edge is at the origin.
type Cut = 'shirt' | 'trousers' | 'towel' | 'shorts'
function garment(cut: Cut, wide: number, long: number, material: T.Material, seed: number) {
  const outline: Record<Cut, number[][]> = {
    shirt: [[-.28, 0], [-.5, -.06], [-.5, -.34], [-.32, -.3], [-.32, -1], [.32, -1], [.32, -.3], [.5, -.34], [.5, -.06], [.28, 0]],
    trousers: [[-.34, 0], [-.46, -1], [-.12, -1], [0, -.38], [.12, -1], [.46, -1], [.34, 0]],
    shorts: [[-.4, 0], [-.5, -1], [-.1, -1], [0, -.6], [.1, -1], [.5, -1], [.4, 0]],
    towel: [[-.5, 0], [-.48, -.97], [-.2, -1], [.1, -.95], [.47, -1], [.5, 0]],
  }
  const shape = new T.Shape(outline[cut].map(([x, y]) => new T.Vector2(x * wide, y * long)))
  // Split the triangles so the folds have something to bend.
  let points = Array.from(new T.ShapeGeometry(shape).toNonIndexed().attributes.position.array)
  for (let pass = 0; pass < 3; pass++) {
    const next: number[] = []
    for (let i = 0; i < points.length; i += 9) {
      const a = points.slice(i, i + 3), b = points.slice(i + 3, i + 6), c = points.slice(i + 6, i + 9)
      const mid = (p: number[], q: number[]) => p.map((v, k) => (v + q[k]) / 2)
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a)
      next.push(...a, ...ab, ...ca, ...ab, ...b, ...bc, ...ca, ...bc, ...c, ...ab, ...bc, ...ca)
    }
    points = next
  }
  const uv: number[] = []
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] / wide, y = -points[i + 1] / long
    points[i + 2] = Math.sin(x * 13 + seed) * .028 * y + Math.sin(x * 31 + y * 4 + seed) * .008
    uv.push(x + .5, 1 - y)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

// P60: a wash line sagging across the gap from a low hook up to a pulley, hung close with small clothes.
export function sagLine(span = 2) {
  const g = new T.Group(), iron = metal('#4a4640')
  const at = (u: number) => u * .26 * span - .26 * u * (1 - u) * span
  const line: XYZ[] = Array.from({ length: 17 }, (_, i) => [(i / 16 - .5) * span, at(i / 16), 0])
  wire(g, line, .007, '#2b2824')
  wire(g, line.map(([x, y]) => [x, y + .035, -.015] as XYZ), .004, '#57524a')
  const hung: [Cut, number, number, string][] = [['towel', .2, .27, '#cfc9ba'], ['towel', .15, .28, '#b9bcc0'], ['towel', .2, .26, '#d8d3c6'],
    ['shirt', .22, .3, '#c9c4b8'], ['shorts', .17, .19, '#56606e'], ['shirt', .2, .25, '#a9564c'], ['shirt', .2, .28, '#dcd8ce'],
    ['trousers', .17, .42, '#6e6a62'], ['towel', .16, .36, '#c8bfa8'], ['shorts', .14, .2, '#ddd8ca'], ['towel', .1, .22, '#8f7f70'], ['shirt', .18, .24, '#c2c6c4']]
  hung.forEach(([cut, wide, long, color], i) => {
    const u = i < 9 ? .09 + i * .102 : [.345, .65, .755][i - 9], cloth = garment(cut, wide * 1.25, long * 1.42, fabric(color, 60 + i), i * 1.7)
    cloth.position.set((u - .5) * span, at(u) - .035, i < 9 ? .004 : .05)
    cloth.rotation.z = (at(u + .03) - at(u - .03)) / (.06 * span) * .35
    suspend(cloth, wide, long, .02, .015)
    g.add(cloth)
    const x0 = (u - .5) * span, y0 = at(u)
    wire(g, [[x0 - wide * .36, y0 - .035, .03], [x0, y0 + .012, .012], [x0 + wide * .36, y0 - .035, .03], [x0 - wide * .36, y0 - .035, .03]], .0045, '#2a2722')
    for (const s of [-.3, .3]) box(g, [(u - .5) * span + s * wide, at(u + s * wide / span) - .02, .01], [.014, .06, .02], '#8f7659')
  })
  for (const end of [0, 1]) {
    const x = (end - .5) * span, y = at(end)
    box(g, [x + (end ? .03 : -.03), y - .14, -.02], [.06, .6, .06], iron)
    add(g, new T.TorusGeometry(.04, .012, 8, 20), iron, [x, y, 0])
  }
  return g
}
