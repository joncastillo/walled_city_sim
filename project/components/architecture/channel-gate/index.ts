import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A folding shutter gate of upright pressed channels (study-14): pale grey-green strips stand proud of dark
// ones, and each pale strip has a chain of black flower cuts near its head. It faces +z, stands on y = 0 and
// is centred on x = 0; the strips' faces reach z = +.022.
export type ChannelGate = { width?: number, height?: number, pitch?: number, seed?: number, chalk?: number }

// Old enamel on one strip: rubbed pale on the turned edges, streaked, rusty and dark at the foot.
function enamel(seed: number, tone: string) {
  return canvasMap(64, 1024, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 64, 1024)
    for (let i = 0; i < 40; i++) {
      const x = r() * 64, y = r() * 1024, R = 6 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(18,18,14,.3)', 'rgba(196,200,180,.14)', 'rgba(104,62,30,.34)'][i % 3]); g.addColorStop(1, 'rgba(60,60,50,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 46; i++) { c.fillStyle = i % 3 ? 'rgba(16,14,10,.28)' : 'rgba(208,210,192,.16)'; c.fillRect(r() * 64, r() * 1024, 1 + r() * 2, 10 + r() * r() * 130) }
    // Rust bleeds down from the head track and out of chips.
    for (let i = 0; i < 16; i++) {
      const x = r() * 64, y = i < 7 ? 0 : r() * 1024, long = 30 + r() * 130, g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, 'rgba(118,62,26,.7)'); g.addColorStop(1, 'rgba(118,62,26,0)')
      c.fillStyle = g; c.fillRect(x, y, 1.5 + r() * 4, long)
    }
    for (let i = 0; i < 420; i++) { c.fillStyle = i % 2 ? 'rgba(10,9,6,.45)' : 'rgba(220,220,205,.2)'; c.fillRect(r() * 64, r() * 1024, 1 + r() * 2, 1 + r() * 2) }
    const edge = c.createLinearGradient(0, 0, 64, 0)
    edge.addColorStop(0, 'rgba(6,6,4,.6)'); edge.addColorStop(.14, 'rgba(226,228,210,.24)'); edge.addColorStop(.3, 'rgba(6,6,4,0)')
    edge.addColorStop(.8, 'rgba(6,6,4,.05)'); edge.addColorStop(.9, 'rgba(226,228,210,.16)'); edge.addColorStop(1, 'rgba(6,6,4,.65)')
    c.fillStyle = edge; c.fillRect(0, 0, 64, 1024)
    const foot = c.createLinearGradient(0, 720, 0, 1024)
    foot.addColorStop(0, 'rgba(24,16,8,0)'); foot.addColorStop(1, 'rgba(20,13,7,.85)')
    c.fillStyle = foot; c.fillRect(0, 720, 64, 304)
  })
}

// The cuts down one strip: three flowers of four petals round a dot, with a small diamond between each.
function flowers() {
  return canvasMap(64, 448, c => {
    const shape = (dy: number, fill: string) => {
      c.fillStyle = fill
      const disc = (x: number, y: number, rx: number, ry: number) => { c.beginPath(); c.ellipse(x, y + dy, rx, ry, 0, 0, 7); c.fill() }
      for (let k = 0; k < 3; k++) {
        const y = 76 + k * 148
        for (const [ox, oy, rx, ry] of [[0, -30, 9, 18], [0, 30, 9, 18], [-19, 0, 12, 9], [19, 0, 12, 9]]) disc(32 + ox, y + oy, rx, ry)
        for (const [ox, oy] of [[-16, -18], [16, -18], [-16, 18], [16, 18]]) disc(32 + ox, y + oy, 6, 6)
        disc(32, y, 9, 9)
        for (const end of [-62, 62]) { c.beginPath(); c.moveTo(32, y + end - 9 + dy); c.lineTo(41, y + end + dy); c.lineTo(32, y + end + 9 + dy); c.lineTo(23, y + end + dy); c.fill() }
      }
    }
    shape(3, 'rgba(206,208,190,.75)')
    shape(0, '#050503')
  })
}

export function channelGate(o: T.Object3D, { width = 2, height = 2.05, pitch = .112, seed = 14, chalk }: ChannelGate = {}) {
  const r = random(seed), count = Math.round(width / pitch), step = width / count
  const metal = (map: T.Texture, lift = .03) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .48, metalness: .35,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
  const pale = [0, 1, 2, 3].map(i => metal(enamel(seed + i, i % 2 ? '#848a74' : '#787f6c'), .05))
  const dark = [0, 1].map(i => metal(enamel(seed + 9 + i, '#33372c')))
  const cuts = new T.MeshStandardMaterial({ map: flowers(), transparent: true, alphaTest: .25, roughness: .7, metalness: .2 })
  const void_ = new T.MeshStandardMaterial({ color: '#08080a', roughness: 1 })
  // The dark of the shop behind the leaves.
  box(o, [0, height / 2, -.055], [width, height, .012], void_)
  // A channel: a flat face with both edges turned back.
  const strip = (x: number, z: number, wide: number, mat: T.Material, lean: number) => {
    const g = new T.Group()
    g.position.set(x, 0, z); g.rotation.y = lean; o.add(g)
    const face = new T.Mesh(new T.PlaneGeometry(wide, height - .05), mat)
    face.position.set(0, height / 2, 0)
    g.add(face)
    for (const s of [-1, 1]) {
      const lip = new T.Mesh(new T.PlaneGeometry(.018, height - .05), mat)
      lip.position.set(s * wide / 2, height / 2, -.009)
      lip.rotation.y = s * Math.PI / 2
      g.add(lip)
    }
    return g
  }
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + i * step, lean = (r() - .5) * .16
    const g = strip(x + step * .29, .012 + (r() - .5) * .004, step * .52, pale[Math.floor(r() * 4)], lean)
    const panel = new T.Mesh(new T.PlaneGeometry(step * .36, step * .36 * 7), cuts)
    panel.position.set(0, height - .14 - step * 1.26 - r() * .014, .0025)
    g.add(panel)
    for (const y of [.16, height * .46, height * .72]) rod(g, [0, y, .001], [0, y, .006], .0065, '#8c8a7c', 8)
    strip(x + step * .775, -.024, step * .42, dark[i % 2], -lean * .5)
    rod(o, [x + step * .56, .05, -.008], [x + step * .56, height - .04, -.008], .0045, '#1b1c17', 6)
    // A shop number chalked on one strip, half rubbed away.
    if (i === chalk) {
      const mark = canvasMap(48, 256, c => {
        const q = random(seed + 70)
        c.strokeStyle = 'rgba(232,230,218,.88)'; c.lineWidth = 3.5; c.lineCap = 'round'
        for (const path of [[[14, 26], [32, 46], [16, 72]], [[30, 84], [20, 112], [34, 130]], [[34, 160], [15, 162], [14, 188], [31, 186], [34, 214], [14, 228]]]) {
          c.beginPath()
          for (const [px, py] of path) c.lineTo(px + (q() - .5) * 5, py + (q() - .5) * 5)
          c.stroke()
        }
        c.globalCompositeOperation = 'destination-out'
        for (let k = 0; k < 500; k++) c.fillRect(q() * 48, q() * 256, 2, 2)
      })
      const m = new T.Mesh(new T.PlaneGeometry(.04, .21), new T.MeshStandardMaterial({ map: mark, transparent: true, depthWrite: false, roughness: 1,
        emissive: '#ffffff', emissiveMap: mark, emissiveIntensity: .1 }))
      m.position.set(0, 1.1, .0045)
      g.add(m)
    }
  }
  // Head track with its shadow gap, and the bottom runner.
  box(o, [0, height - .012, .004], [width, .05, .075], '#15140f')
  box(o, [0, height + .04, 0], [width, .05, .11], '#201e18')
  box(o, [0, .014, .004], [width, .028, .08], '#17140f')
  for (let k = 0; k <= 8; k++) rod(o, [-width / 2 + .04 + (width - .08) * k / 8, height + .04, .055], [-width / 2 + .04 + (width - .08) * k / 8, height + .04, .062], .008, '#6a4a30', 8)
}
