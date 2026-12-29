import * as T from 'three'
import { box, rod, wire, random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { oldConcrete, oldTimber, paintedSteel } from './finish'

export { bambooWash } from './bamboo-wash'
export { cageRack } from './cage-rack'
export { roofGarden } from './garden'
export { parasolTable } from './parasol-table'
export { roofSwing } from './swing'
export { sagLine } from './wash-line'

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
function add(g: T.Object3D, geo: T.BufferGeometry, material: T.Material, at: XYZ) {
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}

export { floralCushion } from './cushion'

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

// A short return behind the rail, a half turn over it and a longer, creased front.
function railTowel(g: T.Group, x: number, y: number, w: number, h: number, tone: string) {
  const z = .119
  const cloth = fabric(tone, Math.round(x * 100) + 700)
  cloth.emissive.set(tone)
  cloth.emissiveIntensity = .1
  const shape = new T.PlaneGeometry(w, h, 24, 16)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), row = Math.round((1 - uv.getY(i)) * 16)
    const angle = Math.max(0, Math.min(1, (row - 3) / 6)) * Math.PI
    const fall = row < 3 ? (3 - row) * .32 / 3 : Math.max(0, row - 9) / 7
    const fold = Math.sin(19 * u + x + fall * .8) + .4 * Math.sin(33 * u - x)
    const drop = fall * (h + .008 * fold + .018 * (u - .5))
    position.setXYZ(i, (u - .5) * w, .014 * Math.sin(angle) - drop, -.014 * Math.cos(angle) + fall * .009 * fold)
    uv.setY(i, 1 - (row < 3 ? .32 - fall : .32 + angle * .014 / h + fall) / (1.32 + Math.PI * .014 / h))
  }
  shape.computeVertexNormals()
  add(g, shape, cloth, [x, y, z])
}

// P30: the barred windows that ring the court, lit green from the tubes inside.
export function barredWindowBand(width = 3.6, height = 1.15) {
  const g = new T.Group(), r = random(30)
  const finish = (source: T.MeshStandardMaterial, grain: number, spill: number) => {
    const m = source.clone()
    m.userData.grain = grain
    m.emissive.set('#315338')
    m.emissiveIntensity = spill
    return m
  }
  const iron = finish(paintedSteel('#384037', 1.4, 30), .46, .06)
  const frame = finish(oldConcrete('#777968', 30), .78, .1)
  const timber = finish(oldTimber('#52604a', 30), .55, .06)
  const room = new T.MeshBasicMaterial({ map: courtRooms(r), color: '#d8d8d8' })
  add(g, new T.PlaneGeometry(width, height), room, [0, height / 2, 0])

  // The concrete returns start 20 mm outside the picture. Leave a reveal beside each end post.
  const half = width / 2, jamb = half + .02, postWidth = .05
  const jambWidth = .13, span = 2 * (jamb + jambWidth)
  const outer = jamb - .01 - postWidth / 2
  const posts = [-outer, -width * .3, width * .08, outer]
  box(g, [0, -.09, .09], [span, .18, .24], frame)
  box(g, [0, height + .14, .12], [span, .28, .3], frame)
  for (const side of [-1, 1]) {
    box(g, [side * (jamb + jambWidth / 2), height / 2, .08], [jambWidth, height - .006, .2], frame)
  }

  // Rain darkens the lip and leaves tapering trails down the face of the sill.
  const stains = canvasMap(1024, 64, c => {
    const fade = c.createLinearGradient(0, 0, 0, 64)
    fade.addColorStop(0, 'rgba(24,31,17,.48)')
    fade.addColorStop(1, 'rgba(24,31,17,0)')
    c.fillStyle = fade
    c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 60; i++) {
      const x = r() * 1024, w = 1 + r() * 6, length = 8 + r() * 56
      const trail = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      trail.addColorStop(0, 'rgba(17,25,12,.46)')
      trail.addColorStop(1, 'rgba(17,25,12,0)')
      c.save()
      c.translate(x, 0)
      c.scale(w, length)
      c.fillStyle = trail
      c.fillRect(-1, 0, 2, 1)
      c.restore()
    }
  })
  const damp = new T.MeshBasicMaterial({ map: stains, transparent: true, depthWrite: false })
  add(g, new T.PlaneGeometry(span, .178), damp, [0, -.09, .212])

  // Separate the sash, vertical ironwork and cross rails in depth.
  const bay = width / 10
  for (let i = 0; i <= 10; i++) box(g, [i * bay - half, height / 2, .013], [.035, height - .006, .02], timber)
  for (const y of [.022, height * .68, height - .022]) box(g, [0, y, .032], [width, .035, .014], timber)
  for (const x of posts) box(g, [x, height / 2, .052], [postWidth, height - .008, .02], iron)
  for (let i = 1; i < 30; i++) {
    const x = width * (i / 30 - .5)
    if (posts.some(post => Math.abs(x - post) < postWidth / 2 + .012)) continue
    rod(g, [x, .01, .052], [x, height - .01, .052], .009, iron, 8)
  }
  // The narrower bars in the left light sit halfway between the main bars.
  for (let i = 0; i < 6; i++) {
    const x = -half + (i + .5) * width / 30
    rod(g, [x, .1, .052], [x, height - .1, .052], .007, iron, 6)
  }
  for (const y of [.1, height * .5, height - .1]) {
    box(g, [(posts[0] + posts[1]) / 2, y, .074], [posts[1] - posts[0], .018, .02], iron)
  }
  const railY = height * .72
  for (const y of [.02, height * .36, railY, height - .02]) box(g, [0, y, .074], [width, .022, .02], iron)

  const glass = new T.MeshStandardMaterial({
    color: '#4c6a54', transparent: true, opacity: .45, roughness: .15, metalness: .3,
    emissive: '#1c3a24', depthWrite: false, side: T.DoubleSide
  })
  for (const [x, turn] of [[-bay, -.7], [3 * bay, -.45]]) {
    const leaf = new T.Group()
    leaf.position.set(x, .04, .108)
    leaf.rotation.y = turn
    g.add(leaf)
    const w = bay - .03, high = height * .66
    for (const dx of [0, w]) box(leaf, [dx, high / 2, 0], [.026, high, .022], timber)
    for (const y of [.013, high / 2, high - .013]) box(leaf, [w / 2, y, 0], [w - .03, .026, .022], timber)
    for (const y of [high / 4 + .0065, high * .75 - .0065]) {
      add(leaf, new T.PlaneGeometry(w - .03, high / 2 - .043), glass, [w / 2, y, 0])
    }
  }

  for (const [x, w, h, tone] of [
    [-.95, .3, .34, '#8a8c80'], [-.55, .18, .26, '#7c4a40'], [.55, .34, .46, '#9aa090'], [1.52, .22, .3, '#48586c']
  ] as const) {
    const end = w / 2 + .015
    for (const dx of [-end, end]) box(g, [x + dx, railY, .096], [.016, .021, .02], iron)
    rod(g, [x - end, railY, .119], [x + end, railY, .119], .011, iron)
    railTowel(g, x, railY, w, h, tone)
  }

  // Keep the tins and shallow basin inside the sill edge and clear of the open leaves.
  const green = new T.MeshStandardMaterial({ color: '#506c38', roughness: .68 })
  for (const [x, radius, h, tone] of [
    [-1.5, .051, .13, '#8a3c30'], [-1.36, .045, .1, '#8c8a78'], [.12, .058, .05, '#b0b4a4'], [.92, .054, .12, '#3c5a68']
  ] as const) {
    const tin = finish(paintedSteel(tone, .5), .24, .12)
    const profile = [[0, .002], [radius * .82, .002], [radius, h - .005], [radius, h], [radius - .004, h],
      [radius - .004, h - .005], [radius * .76, .012], [0, .012]]
    add(g, new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 20), tin, [x, 0, .147])
    if (h < .08) continue
    rod(g, [x, .015, .147], [x, h - .012, .147], radius * .72, '#392e22', 18)
    for (let k = 0; k < 9; k++) {
      const a = k * Math.PI * 2 / 9, dx = Math.cos(a), dz = Math.sin(a)
      const reach = .04 + r() * .018
      rod(g, [x + dx * .02, h - .01, .147 + dz * .02], [x + dx * reach, h + .08 + r() * .16, .147 + dz * reach], .004, green, 5)
    }
  }
  return g
}

export { doctorBoard } from './doctor-board'
