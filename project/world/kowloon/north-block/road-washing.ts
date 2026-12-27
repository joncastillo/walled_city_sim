import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { estate, road } from './road-plan'
import { tone } from './road-kit'
import { slabBalcony, slabGrid } from './estate-grid'

// Washing poles out of the estate's windows (balcony bays hang theirs inside, estate-front.ts), as P03 shows on every upper floor: bamboo poles seated in iron sockets
// under the sills, with the household's clothes threaded and pegged along them. The sockets follow the slab's facade
// picture (farside.ts): 3.2 m bays counted from x 0, 2.75 m storeys above the 6.2 m podium, a living room window
// from 0.3 m to 1.95 m along each bay with its sill 0.82 m above the floor.
const { podiumTop, storey, bay, deckBack, endBay } = slabGrid

// The garments on the sheet: width and drop in metres, whether it takes a plain dye (the rest carry their own print).
const kinds = [
  { name: 'shirt', wide: .72, drop: .7, dyed: true },
  { name: 'tee', wide: .62, drop: .6, dyed: true },
  { name: 'vest', wide: .44, drop: .58, dyed: true },
  { name: 'trousers', wide: .42, drop: .95, dyed: true },
  { name: 'towel', wide: .4, drop: .72, dyed: false },
  { name: 'blouse', wide: .6, drop: .66, dyed: false },
  { name: 'shorts', wide: .42, drop: .4, dyed: true },
  { name: 'sheet', wide: 1.05, drop: .86, dyed: false },
]
const dyes = ['#e9e6dc', '#e9e6dc', '#b4c6dc', '#d89c8c', '#667a94', '#dcc97e', '#8fac74', '#565063', '#a8362c', '#33588a', '#2c2e36', '#bc7c30']
// Shirts and trousers are what most households have out.
const often = [0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 6, 6, 7]

export function washing(low: boolean, from = -Infinity, to = Infinity) {
  const r = random(8907), g = new T.Group()
  const poles: T.Matrix4[] = [], ends: T.Vector3[] = [], sockets: T.Vector3[] = [], pegs: T.Matrix4[] = []
  const position: number[] = [], uv: number[] = [], tint: number[] = [], index: number[] = []
  const hue = new T.Color(), m = new T.Matrix4(), tilt = new T.Quaternion(), one = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0)
  const start = new T.Vector3(), end = new T.Vector3(), along = new T.Vector3()
  for (const [x0, x1, floors, back] of estate) {
    const z = road.estateFront - deckBack - back
    for (let k = Math.ceil((x0 + endBay) / bay); (k + 1) * bay <= x1 - endBay; k++) for (let f = 0; f < floors - 2; f++) {
      const left = k * bay
      // Lighter graphics keep the flat painted front, which has windows in every bay.
      if (!low && slabBalcony(k)) continue
      if (left < from || left > to || r() > (low ? .2 : .6)) continue
      const sill = podiumTop + f * storey + .82, count = 1 + Math.floor(r() * (low ? 1.4 : 2.7))
      for (let n = 0; n < count; n++) {
        const reach = 1.55 + r() * .85, swing = (r() - .5) * .16
        start.set(left + .45 + n * .62 + r() * .14, sill - .13, z + .02)
        // Pushed out a little upward so nothing slides back, and bowed by what it carries.
        end.set(start.x + swing * reach, start.y + .02 + r() * .15, z + reach)
        along.subVectors(end, start)
        const long = along.length()
        tilt.setFromUnitVectors(up, along.normalize())
        poles.push(m.compose(new T.Vector3().addVectors(start, end).multiplyScalar(.5), tilt, new T.Vector3(1, long, 1)).clone())
        ends.push(end.clone())
        sockets.push(start.clone())
        let at = .22 + r() * .2
        while (at < long - .2) {
          const kind = often[Math.floor(r() * often.length)], item = kinds[kind], size = .84 + r() * .26
          const wide = Math.min(item.wide * size, long - at), drop = item.drop * size, turn = (r() - .5) * .9
          if (wide < .25) break
          const middle = at + wide / 2, cx = start.x + along.x * middle, cy = start.y + along.y * middle - .012, cz = start.z + along.z * middle
          // Threaded along the pole, but the wind has turned each a little about it.
          const dx = Math.sin(turn) * wide / 2, dz = Math.cos(turn) * wide / 2, nx = Math.cos(turn), nz = -Math.sin(turn)
          hue.set(item.dyed ? dyes[Math.floor(r() * dyes.length)] : '#ffffff').multiplyScalar(.84 + r() * .16)
          const phase = r() * 6, gust = (r() - .45) * .16, flip = r() < .5
          const cols = 5, rows = 6, base = position.length / 3
          for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
            const u = i / cols, v = j / rows
            // Folds deepen towards the hem, which swings out and hangs a little uneven.
            const out = (Math.sin(u * 13 + phase) * .04 + Math.sin(u * 5 - phase * 2) * .025 + gust) * v
            const narrow = 1 - Math.sin(v * Math.PI) * .05
            position.push(cx + dx * (2 * u - 1) * narrow + nx * out + along.x * (u - .5) * wide * .1,
              cy + (u - .5) * along.y * wide - drop * v - Math.sin(u * 8 + phase) * .02 * v,
              cz + dz * (2 * u - 1) * narrow + nz * out)
            const s = flip ? 1 - u : u
            uv.push((kind % 4 + .02 + s * .96) / 4, 1 - (Math.floor(kind / 4) + .01 + v * .98) / 2)
            tint.push(hue.r, hue.g, hue.b)
            if (i && j) {
              const a = base + j * (cols + 1) + i
              index.push(a - cols - 2, a - 1, a, a - cols - 2, a, a - cols - 1)
            }
          }
          // Wooden pegs hold the flat things; shirts and trousers are threaded and need one at most.
          for (const p of kind === 4 || kind === 7 ? [.14, .86] : r() < .4 ? [.5] : [])
            pegs.push(new T.Matrix4().makeTranslation(cx + dx * (2 * p - 1), cy + (p - .5) * along.y * wide + .012, cz + dz * (2 * p - 1)))
          at += wide + .03 + r() * .14
        }
      }
    }
  }
  const instances = (geometry: T.BufferGeometry, material: T.Material, matrices: T.Matrix4[], name?: string) => {
    const mesh = new T.InstancedMesh(geometry, material, matrices.length)
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
    if (name) mesh.name = name
    g.add(mesh)
    return mesh
  }
  // Bamboo, its joints showing as dark rings.
  const bamboo = new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(64, 512, c => {
    const q = random(61)
    c.fillStyle = '#b59a5c'; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 500; i++) { c.fillStyle = q() < .5 ? 'rgba(226,206,140,.3)' : 'rgba(92,70,36,.3)'; c.fillRect(q() * 64, q() * 512, 1 + q() * 2, 8 + q() * 40) }
    for (let y = 40; y < 512; y += 84) { c.fillStyle = '#5b4526'; c.fillRect(0, y, 64, 5); c.fillStyle = '#d8c48a'; c.fillRect(0, y + 5, 64, 3) }
  }) })
  instances(new T.CylinderGeometry(.015, .021, 1, 7), bamboo, poles, 'estate-washing-poles')
  instances(new T.SphereGeometry(.018, 6, 4), tone('#6a5230', .8, 1), ends.map(p => new T.Matrix4().makeTranslation(p.x, p.y, p.z)))
  // The socket each pole sits in: an iron tube out of the wall, with the rust it has wept below.
  instances(new T.CylinderGeometry(.034, .034, .16, 8).rotateX(Math.PI / 2), tone('#5a4b3c', .7, 2), sockets.map(p => new T.Matrix4().makeTranslation(p.x, p.y, p.z + .05)))
  const weep = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(32, 128, c => {
    const q = random(27)
    for (let i = 0; i < 9; i++) {
      const x = 8 + q() * 16, long = 30 + q() * 98, fade = c.createLinearGradient(0, 0, 0, long)
      fade.addColorStop(0, 'rgba(104,58,28,.5)'); fade.addColorStop(1, 'rgba(104,58,28,0)')
      c.fillStyle = fade; c.fillRect(x, 0, 1 + q() * 4, long)
    }
  }) })
  instances(new T.PlaneGeometry(.11, .6).translate(0, -.3, 0), weep, sockets.map(p => new T.Matrix4().makeTranslation(p.x, p.y, p.z - .012)))
  instances(new T.BoxGeometry(.022, .075, .03), tone('#c9a86a', .8, 2), pegs)

  const cloth = new T.BufferGeometry()
  cloth.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  cloth.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  cloth.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  cloth.setIndex(index)
  cloth.computeVertexNormals()
  const hung = new T.Mesh(cloth, new T.MeshStandardMaterial({ map: wardrobe(), vertexColors: true, roughness: .95, side: T.DoubleSide, alphaTest: .45,
    emissive: '#8a8780', emissiveMap: wardrobe(), emissiveIntensity: .07 }))
  hung.name = 'estate-washing'
  g.add(hung)
  return g
}

// Eight garments on one sheet, four by two, each cut out by alpha with its seams, buttons and prints.
let sheet: T.CanvasTexture | undefined
function wardrobe() {
  return sheet ??= canvasMap(1024, 512, c => {
    const q = random(733), W = 256
    const path = (points: number[][]) => {
      c.beginPath()
      points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
      c.closePath()
    }
    const line = (points: number[][], colour: string, width = 2) => {
      c.strokeStyle = colour; c.lineWidth = width
      c.beginPath()
      points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
      c.stroke()
    }
    const dot = (x: number, y: number, radius: number, colour: string) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, radius, 0, 7); c.fill() }
    const cell = (i: number, outline: number[][], fill: string, detail: () => void) => {
      c.save()
      c.translate((i % 4) * W, Math.floor(i / 4) * W)
      path(outline); c.fillStyle = fill; c.fill(); c.clip()
      // Creases from wringing, the damp darker low down.
      for (let n = 0; n < 34; n++) {
        const x = q() * W, y = q() * W, wide = 3 + q() * 9
        const fold = c.createLinearGradient(x - wide, 0, x + wide, 0)
        fold.addColorStop(0, 'rgba(0,0,0,0)'); fold.addColorStop(.5, q() < .6 ? 'rgba(0,0,0,.11)' : 'rgba(255,255,255,.16)'); fold.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = fold; c.fillRect(x - wide, y, wide * 2, 40 + q() * 130)
      }
      detail()
      const damp = c.createLinearGradient(0, 256, 0, 160)
      damp.addColorStop(0, 'rgba(20,24,30,.14)'); damp.addColorStop(1, 'rgba(20,24,30,0)')
      c.fillStyle = damp; c.fillRect(0, 160, W, 96)
      for (let y = 0; y < W; y += 3) { c.fillStyle = 'rgba(0,0,0,.035)'; c.fillRect(0, y, W, 1) }
      c.restore()
    }
    const seam = 'rgba(0,0,0,.3)'
    // Shirt, its sleeves along the pole and the cuffs hanging.
    cell(0, [[2, 4], [254, 4], [254, 62], [226, 64], [212, 44], [190, 66], [196, 250], [132, 244], [60, 251], [66, 66], [44, 44], [30, 64], [2, 62]], '#f2f0ea', () => {
      line([[96, 4], [128, 34], [160, 4]], seam, 4); line([[92, 6], [108, 46], [128, 34], [148, 46], [164, 6]], seam, 3)
      line([[128, 36], [128, 246]], seam, 3); for (let y = 58; y < 240; y += 32) dot(136, y, 3.4, '#8d8a80')
      line([[146, 80], [182, 80], [182, 118], [164, 126], [146, 118], [146, 80]], seam)
      line([[66, 66], [70, 10]], seam); line([[190, 66], [186, 10]], seam); line([[2, 50], [30, 52]], seam); line([[254, 50], [226, 52]], seam); line([[62, 238], [194, 238]], seam)
    })
    cell(1, [[4, 6], [252, 6], [252, 78], [204, 82], [198, 70], [200, 250], [56, 250], [58, 70], [52, 82], [4, 78]], '#efede6', () => {
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 7; c.beginPath(); c.arc(128, 2, 34, 0, Math.PI); c.stroke()
      line([[58, 238], [198, 238]], seam); line([[4, 68], [52, 72]], seam); line([[204, 72], [252, 68]], seam)
    })
    // Vest hung by its straps.
    cell(2, [[52, 2], [88, 2], [98, 66], [128, 82], [158, 66], [168, 2], [204, 2], [208, 80], [224, 110], [218, 252], [38, 252], [32, 110], [48, 80]], '#eeece4', () => {
      for (let x = 34; x < 224; x += 9) line([[x, 100], [x, 250]], 'rgba(0,0,0,.09)')
      line([[88, 2], [98, 66], [128, 82], [158, 66], [168, 2]], seam, 5); line([[52, 2], [48, 80], [32, 110]], seam, 5); line([[204, 2], [208, 80], [224, 110]], seam, 5)
    })
    // Trousers by the waistband.
    cell(3, [[40, 2], [216, 2], [232, 252], [146, 254], [128, 92], [110, 254], [24, 252]], '#e6e4de', () => {
      line([[40, 22], [216, 22]], seam, 4); for (const x of [66, 108, 148, 190]) line([[x, 2], [x, 24]], seam, 5)
      line([[128, 22], [128, 92]], seam, 3); line([[128, 24], [146, 30], [144, 74], [128, 86]], seam); dot(128, 12, 4, '#6d6a62')
      line([[56, 24], [76, 66], [60, 70]], seam); line([[200, 24], [180, 66], [196, 70]], seam)
      line([[82, 30], [68, 250]], 'rgba(255,255,255,.35)', 4); line([[174, 30], [188, 250]], 'rgba(255,255,255,.35)', 4)
      line([[28, 236], [112, 238]], seam); line([[144, 238], [230, 236]], seam)
    })
    // A thin cotton towel: coloured bands, a blessing woven across, a fringe.
    cell(4, [[20, 2], [236, 2], [240, 238], [16, 240]], '#e9e4d6', () => {
      for (const [y, colour] of [[34, '#b23c34'], [50, '#2f6d74'], [190, '#2f6d74'], [206, '#b23c34']] as const) { c.fillStyle = colour; c.fillRect(0, y, W, 9) }
      c.fillStyle = '#b23c34'; c.font = '700 34px serif'; c.textAlign = 'center'; c.fillText('\u{795d}\u{541b}\u{65e9}\u{5b89}', 128, 136)
    })
    for (let x = 18; x < 240; x += 7) line([[W * 0 + x, W + 237], [x + (q() - .5) * 5, W + 254]], '#d9d3c2', 3)
    // A printed blouse.
    cell(5, [[4, 6], [252, 6], [250, 72], [208, 74], [196, 54], [184, 92], [204, 250], [52, 250], [72, 92], [60, 54], [48, 74], [6, 72]], '#c9d4cf', () => {
      for (let n = 0; n < 170; n++) {
        const x = q() * W, y = q() * W, petal = ['#b5524a', '#486a92', '#e8e2d2', '#c89a48'][n % 4]
        for (let k = 0; k < 5; k++) dot(x + Math.cos(k * 1.257) * 5, y + Math.sin(k * 1.257) * 5, 3.6, petal)
        dot(x, y, 2.4, '#4d3b2a')
      }
      line([[98, 6], [128, 40], [158, 6]], seam, 4); line([[128, 40], [128, 248]], seam)
    })
    cell(6, [[32, 2], [224, 2], [246, 196], [144, 206], [128, 110], [112, 206], [10, 196]], '#e8e6df', () => {
      line([[32, 30], [224, 30]], seam, 4); for (let x = 38; x < 224; x += 10) line([[x, 4], [x, 28]], 'rgba(0,0,0,.18)')
      line([[128, 30], [128, 110]], seam, 3); line([[14, 182], [114, 190]], seam); line([[142, 190], [242, 182]], seam)
    })
    // A bed sheet folded over the pole: the old red and pink flower print.
    cell(7, [[2, 2], [254, 2], [252, 248], [4, 250]], '#e6c9bc', () => {
      for (let y = 26; y < 256; y += 58) for (let x = 20 + (y % 116 ? 29 : 0); x < 270; x += 58) {
        for (let k = 0; k < 8; k++) dot(x + Math.cos(k * .785) * 13, y + Math.sin(k * .785) * 13, 8, k % 2 ? '#b8463e' : '#d26a63')
        dot(x, y, 8, '#e0b550'); dot(x + 24, y + 24, 7, '#5d7d52'); dot(x + 32, y + 18, 5, '#5d7d52')
      }
      line([[0, 228], [256, 228]], '#9c3d36', 7); line([[0, 24], [256, 24]], seam, 5)
    })
  })
}
