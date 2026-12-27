import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

export type ClockStyle = 'round' | 'square'
export type ClockOptions = {
  // Minutes this clock runs fast or slow against the visitor's time.
  drift?: number
  // [hours, minutes] of a clock that has stopped. A stopped clock may join a batched group.
  stopped?: [number, number]
}

// Invented makers. Cheap quartz clocks of the time carried a brand above the hub and the movement below.
const brands = ['\u91d1\u96c0\u724c', '\u9577\u57ce\u724c', '\u6d77\u9d0e\u724c']
const papers = new Map<number, T.Material>()
function dial(kind: number) {
  let paper = papers.get(kind)
  if (paper) return paper
  const map = canvasMap(512, 512, c => {
    const r = random(911 + kind * 17)
    const faded = c.createRadialGradient(236, 214, 30, 256, 256, 262)
    faded.addColorStop(0, '#e8e3d3')
    faded.addColorStop(.72, '#ddd5bd')
    faded.addColorStop(1, '#b9a982')
    c.fillStyle = faded
    c.fillRect(0, 0, 512, 512)
    // Smoke has browned the card unevenly; flies have left their specks.
    for (let i = 0; i < 16; i++) {
      const x = r() * 512, y = r() * 512, size = 30 + r() * 90
      const stain = c.createRadialGradient(x, y, 2, x, y, size)
      stain.addColorStop(0, '#8a6a3014')
      stain.addColorStop(1, '#8a6a3000')
      c.fillStyle = stain
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = r() < .5 ? '#4a341c70' : '#2a1e1250'
      c.beginPath()
      c.arc(r() * 512, r() * 512, .7 + r() * r() * 2.6, 0, 7)
      c.fill()
    }
    // Dust has slumped along the bottom inside the crystal.
    const dust = c.createLinearGradient(0, 390, 0, 512)
    dust.addColorStop(0, '#6f614600')
    dust.addColorStop(1, '#6f614690')
    c.fillStyle = dust
    c.fillRect(0, 390, 512, 122)
    c.translate(256, 256)
    c.strokeStyle = '#2a211a'
    c.lineWidth = 2
    c.beginPath()
    c.arc(0, 0, 238, 0, 7)
    if (kind !== 1) c.stroke()
    c.fillStyle = '#241c16'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      c.save()
      c.rotate(i * Math.PI / 30)
      c.fillRect(i % 5 ? -1.5 : -4.5, -236, i % 5 ? 3 : 9, i % 5 ? 12 : 24)
      c.restore()
    }
    c.font = (kind === 2 ? 'bold 56px Georgia, serif' : 'bold 56px Arial, sans-serif')
    for (let h = 1; h <= 12; h++) {
      if (kind === 1 && h % 3) continue
      const a = h * Math.PI / 6
      c.fillText(String(h), Math.sin(a) * 178, -Math.cos(a) * 178 + 3)
    }
    if (kind === 1) for (let h = 1; h <= 12; h++) {
      if (!(h % 3)) continue
      c.save()
      c.rotate(h * Math.PI / 6)
      c.fillRect(-7, -208, 14, 52)
      c.restore()
    }
    c.fillStyle = '#8c241c'
    c.font = 'bold 36px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(brands[kind], 0, -82)
    c.fillStyle = '#2a211a'
    c.font = 'bold 22px Arial, sans-serif'
    c.fillText('QUARTZ', 0, 74)
    c.font = '18px Arial, sans-serif'
    c.fillText('MADE IN HONG KONG', 0, 104)
  })
  papers.set(kind, paper = new T.MeshStandardMaterial({ map, roughness: .72 }))
  return paper
}

// Moulded plastic that has dulled: greasy blotches, scratches and specks, tinted by the material colour.
let grime: T.Texture | undefined
function worn() {
  return grime ??= canvasMap(256, 256, c => {
    const r = random(4107)
    c.fillStyle = '#f4f1ea'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < .6 ? '#6a583816' : '#ffffff20'
      c.beginPath()
      c.ellipse(r() * 256, r() * 256, 4 + r() * 24, 3 + r() * 14, r() * 3, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < .7 ? '#3a2a1a40' : '#ffffff60'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1)
    }
  })
}

// A moulded rim turned about +Z: back edge on the wall, a rolled lip, then a step down to the dial.
function rim(r: number, back: number, front: number) {
  const profile = [[r + .012, back], [r + .0145, back + .006], [r + .0145, front - .008], [r + .0125, front - .002],
    [r + .008, front + .0012], [r + .0035, front - .0004], [r + .0015, front - .005], [r - .001, front - .0075], [r - .002, back + .016]]
  return new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 56).rotateX(Math.PI / 2)
}

function blade(length: number, tail: number, width: number, tip: number) {
  const s = new T.Shape()
  s.moveTo(-width * .7, -tail)
  s.lineTo(width * .7, -tail)
  s.lineTo(width / 2, 0)
  s.lineTo(tip / 2, length - tip)
  s.lineTo(0, length)
  s.lineTo(-tip / 2, length - tip)
  s.lineTo(-width / 2, 0)
  return new T.ShapeGeometry(s)
}

// Cheap battery clocks in thin moulded plastic. Origin on the wall, front faces +Z.
// Hands show the visitor's local time, so add a running clock to the scene and not to a batched group.
export function wallClock(style: ClockStyle = 'round', color = '#a8322a', options: ClockOptions = {}) {
  const g = new T.Group(), r = .116, front = .036
  const kind = [...color].reduce((n, ch) => n + ch.charCodeAt(0), 0) % brands.length
  const shell = new T.MeshStandardMaterial({ color, map: worn(), roughness: .48, side: T.DoubleSide })
  const face = new T.Mesh(new T.CircleGeometry(r, 56), dial(kind))
  face.position.z = .02
  g.add(face)
  if (style === 'square') {
    // A flat square back plate carries the same turned rim.
    const plate = new T.Mesh(new RoundedBoxGeometry(.27, .27, .019, 3, .008), shell)
    plate.position.z = .0095
    g.add(plate)
  }
  g.add(new T.Mesh(rim(r, style === 'square' ? .016 : 0, front), shell))
  const gilt = new T.Mesh(new T.TorusGeometry(r - .0012, .0016, 6, 72), new T.MeshStandardMaterial({ color: '#b39a62', metalness: .8, roughness: .34 }))
  gilt.position.z = .022
  g.add(gilt)
  const shade = new T.MeshBasicMaterial({ color: '#2a1c0c', transparent: true, opacity: .2, depthWrite: false })
  // Each hand casts its own small shadow on the card, so it stands clear of the dial.
  const hand = (geometry: T.BufferGeometry, z: number, tone: string) => {
    const pivot = new T.Group(), shadow = new T.Group()
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: tone, roughness: .42, metalness: .25 }))
    pivot.position.z = z
    pivot.add(mesh)
    shadow.position.set(.0022 + (z - .02) * .25, -.0028 - (z - .02) * .3, .0204)
    shadow.add(new T.Mesh(geometry, shade))
    g.add(pivot, shadow)
    return (angle: number) => { pivot.rotation.z = shadow.rotation.z = angle }
  }
  const hours = hand(blade(r * .54, r * .13, .0095, .0062), .023, '#17120e')
  const minutes = hand(blade(r * .8, r * .17, .0068, .0032), .025, '#17120e')
  const needle = blade(r * .84, r * .26, .0022, .0012)
  const weight = new T.CircleGeometry(.0058, 12).translate(0, -r * .2, 0)
  const seconds = hand(needle, .027, '#b3261c'), counter = hand(weight, .0271, '#b3261c')
  rod(g, [0, 0, .02], [0, 0, .029], .0062, '#b39a62', 16)
  rod(g, [0, 0, .029], [0, 0, .031], .0028, '#26211c', 10)
  // A shallow crystal catches the light along one side.
  const bowl = .42, arc = Math.asin((r + .001) / bowl)
  const crystal = new T.Mesh(new T.SphereGeometry(bowl, 48, 6, 0, Math.PI * 2, 0, arc),
    new T.MeshStandardMaterial({ color: '#cfd8d6', roughness: .1, metalness: .6, transparent: true, opacity: .09, depthWrite: false }))
  crystal.rotation.x = Math.PI / 2
  crystal.position.z = front - .007 - bowl * Math.cos(arc)
  g.add(crystal)
  // Grey dust has settled on the upper edge of the case, and the clock hangs by a loop from a nail.
  const top = style === 'square' ? .135 : r + .0145
  const dust = new T.MeshStandardMaterial({ color: '#8d857a', roughness: 1, transparent: true, opacity: .45 })
  if (style === 'square') {
    const felt = new T.Mesh(new T.PlaneGeometry(.245, .016).rotateX(-Math.PI / 2), dust)
    felt.position.set(0, top + .0004, .0095)
    g.add(felt)
  } else {
    const felt = new T.Mesh(new T.CylinderGeometry(r + .0149, r + .0149, .02, 24, 1, true, Math.PI - .55, 1.1).rotateX(Math.PI / 2), dust)
    felt.position.z = .016
    g.add(felt)
  }
  const loop = new T.Mesh(new T.TorusGeometry(.011, .0022, 5, 14), shell)
  loop.position.set(0, top + .008, .006)
  g.add(loop)
  rod(g, [0, top + .016, 0], [0, top + .016, .012], .0022, '#8b8c84', 8)
  rod(g, [0, top + .016, .012], [0, top + .016, .0135], .0042, '#6f6a5e', 10)

  const set = (h: number, m: number, s: number) => {
    seconds(-s * Math.PI / 30)
    counter(-s * Math.PI / 30)
    minutes(-m * Math.PI / 30)
    hours(-(h % 12 + m / 60) * Math.PI / 6)
  }
  if (options.stopped) {
    const [h, m] = options.stopped
    set(h, m, (m * 7 + h * 13) % 60)
  } else {
    const run = () => {
      const now = new Date(Date.now() + (options.drift ?? 0) * 60000)
      const s = now.getSeconds()
      set(now.getHours(), now.getMinutes() + s / 60, s)
    }
    run()
    // Runs only while the clock is in view.
    face.onBeforeRender = run
  }
  return g
}
