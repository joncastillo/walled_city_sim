import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../../engine/objects'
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

// Room grime on the outside of the crystal: a haze toward the rim, dust low down and one careless wipe through it.
let film: T.Texture | undefined
function smear() {
  return film ??= canvasMap(512, 512, c => {
    const r = random(2089)
    const haze = c.createRadialGradient(256, 256, 130, 256, 256, 256)
    haze.addColorStop(0, '#a3957800')
    haze.addColorStop(.8, '#a395782c')
    haze.addColorStop(1, '#8d7e615c')
    c.fillStyle = haze
    c.fillRect(0, 0, 512, 512)
    const low = c.createLinearGradient(0, 270, 0, 512)
    low.addColorStop(0, '#9c8e7200')
    low.addColorStop(1, '#9c8e7266')
    c.fillStyle = low
    c.fillRect(0, 270, 512, 242)
    // A thumb or rag went across once: it lifted some dust and left greasy streaks.
    c.lineCap = 'round'
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 14; i++) {
      c.strokeStyle = 'rgba(0,0,0,.16)'
      c.lineWidth = 12 + r() * 20
      c.beginPath()
      c.arc(250, 560, 190 + i * 7 + r() * 6, 4.15 + r() * .2, 5.05 + r() * .25)
      c.stroke()
    }
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 22; i++) {
      c.strokeStyle = r() < .6 ? '#e6dfcc16' : '#6b5c4014'
      c.lineWidth = 1 + r() * 4
      c.beginPath()
      c.arc(250, 560, 185 + r() * 110, 4.1 + r() * .45, 4.75 + r() * .55)
      c.stroke()
    }
    // Separate grains, far more of them near the bottom.
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = r() < .65 ? '#d8cfb860' : '#463a2860'
      const x = r() * 512, y = 512 * (1 - r() * r()), size = .6 + r() * r() * 1.8
      c.fillRect(x, y, size, size)
    }
  })
}

// Use the same wipe marks for reflections. Clean patches stay sharper than the dusty edges.
let polish: T.Texture | undefined
function crystalRoughness() {
  if (!polish) {
    polish = canvasMap(256, 256, c => {
      c.drawImage(smear().image, 0, 0, 256, 256)
      c.globalCompositeOperation = 'source-in'
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, 256, 256)
      c.globalCompositeOperation = 'destination-over'
      c.fillStyle = '#626262'
      c.fillRect(0, 0, 256, 256)
    })
    polish.colorSpace = T.NoColorSpace
  }
  return polish
}

// Dust lying on the top of the case: soft clumps that thin out toward both ends and both edges.
let lint: T.Texture | undefined
function settled() {
  return lint ??= canvasMap(256, 64, c => {
    const r = random(577)
    for (let i = 0; i < 1500; i++) {
      const u = (r() + r()) / 2, v = (r() + r() + r()) / 3
      const thick = Math.sin(u * Math.PI)
      c.globalAlpha = (.15 + r() * .55) * thick
      c.fillStyle = r() < .7 ? '#958d80' : r() < .5 ? '#bdb5a6' : '#5d554a'
      c.beginPath()
      c.ellipse(u * 256, v * 64, .7 + r() * 3 * thick, .5 + r() * 2 * thick, r() * 3, 0, 7)
      c.fill()
    }
  })
}

// Turn the two halves of the round case as one surface with a recessed joint.
// The square version seats on the flat part of the back plate, inside its rolled edge.
function rim(r: number, style: ClockStyle, front: number) {
  const body = style === 'round' ? [
    [r + .011, .0005], [r + .013, .002], [r + .0145, .006],
    [r + .0145, .014], [r + .014, .0148], [r + .0131, .0152],
    [r + .0131, .016], [r + .0141, .0164], [r + .0145, .0172],
  ] : [[r + .0105, .0196], [r + .013, .021], [r + .0145, .023]]
  const profile = [...body, [r + .0145, front - .008], [r + .0125, front - .002],
    [r + .008, front + .0012], [r + .0035, front - .0004], [r + .002, front - .005],
    [r + .002, .0203], [r + .0017, .02]]
  const geo = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 56)
  // Keep the scuffs at a similar scale around the circumference and across the lip.
  let distance = 0
  for (const [i, [x, y]] of profile.entries()) {
    if (i) distance += Math.hypot(x - profile[i - 1][0], y - profile[i - 1][1])
    for (let j = 0; j <= 56; j++) geo.attributes.uv.setXY(j * profile.length + i, j / 7, distance * 10)
  }
  return geo.rotateX(Math.PI / 2)
}

// A small fluted thumbwheel under the lower edge, behind the joint.
function settingWheel(bottom: number) {
  const geo = new T.CylinderGeometry(.006, .0056, .004, 40)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    if (Math.cos(20 * Math.atan2(x, z)) < 0) pos.setXYZ(i, x * .88, pos.getY(i), z * .88)
  }
  geo.computeVertexNormals()
  const wheel = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#40382c', map: worn(), roughness: .54, flatShading: true }))
  wheel.position.set(0, -bottom - .0022, .008)
  return wheel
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
  return s
}

// Cheap battery clocks in thin moulded plastic. Origin on the wall, front faces +Z.
// Hands show the visitor's local time, so add a running clock to the scene and not to a batched group.
export function wallClock(style: ClockStyle = 'round', color = '#a8322a', options: ClockOptions = {}) {
  const g = new T.Group(), r = .116, front = .036
  const kind = [...color].reduce((n, ch) => n + ch.charCodeAt(0), 0) % brands.length
  const shell = new T.MeshStandardMaterial({ color, map: worn(), roughness: .48, side: T.DoubleSide })
  const face = new T.Mesh(new T.CircleGeometry(r + .0017, 56), dial(kind))
  face.position.z = .02
  g.add(face)
  if (style === 'square') {
    // A flat square back plate carries the same turned rim.
    const plate = new T.Mesh(new RoundedBoxGeometry(.27, .27, .019, 3, .008), shell)
    // Just clear of the wall.
    plate.position.z = .0099
    g.add(plate)
  }
  g.add(new T.Mesh(rim(r, style, front), shell))
  const brass = new T.MeshStandardMaterial({ color: '#b39a62', map: worn(), metalness: .55, roughness: .38 })
  const gilt = new T.Mesh(new T.TorusGeometry(r, .0016, 8, 56), brass)
  gilt.position.z = .022
  g.add(gilt)
  const shade = new T.MeshBasicMaterial({ color: '#2a1c0c', transparent: true, opacity: .2, depthWrite: false })
  // Each hand casts its own small shadow on the card, so it stands clear of the dial.
  // The hands are thin pressed metal with an edge that shows from the side. Their shadows stay flat.
  const hand = (shape: T.Shape, z: number, tone: string) => {
    const pivot = new T.Group(), shadow = new T.Group()
    const mesh = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .0004, bevelEnabled: false }),
      new T.MeshStandardMaterial({ color: tone, roughness: .42, metalness: .25 }))
    pivot.position.z = z
    pivot.add(mesh)
    shadow.position.set(.0022 + (z - .02) * .25, -.0028 - (z - .02) * .3, .0203 + (z - .023) * .2)
    shadow.add(new T.Mesh(new T.ShapeGeometry(shape), shade))
    g.add(pivot, shadow)
    return (angle: number) => { pivot.rotation.z = shadow.rotation.z = angle }
  }
  const hours = hand(blade(r * .54, r * .13, .0095, .0062), .023, '#17120e')
  const minutes = hand(blade(r * .8, r * .17, .0068, .0032), .025, '#17120e')
  const needle = blade(r * .84, r * .26, .0022, .0012)
  const weight = new T.Shape().absarc(0, -r * .2, .0058, 0, Math.PI * 2)
  const seconds = hand(needle, .027, '#b3261c'), counter = hand(weight, .0275, '#b3261c')
  // The spindle is hidden between the leaves. Only its rolled cap sits above the second hand.
  const cap = [[.0062, .0276], [.0062, .0287], [.0055, .0296], [.003, .0296], [.0026, .029]]
  g.add(new T.Mesh(new T.LatheGeometry(cap.map(([x, y]) => new T.Vector2(x, y)), 24).rotateX(Math.PI / 2), brass))
  rod(g, [0, 0, .028], [0, 0, .0293], .0025, '#26211c', 16)
  // A shallow domed crystal. Black and added to what is behind it, so it shows only what it reflects.
  const bowl = .42, radius = r + .0018, arc = Math.asin(radius / bowl)
  const dome = new T.SphereGeometry(bowl, 56, 10, 0, Math.PI * 2, 0, arc)
  // The grime is laid on as seen from the front.
  const at = dome.attributes.position, uv = dome.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, .5 + at.getX(i) / (2 * radius), .5 - at.getZ(i) / (2 * radius))
  const glass = new T.Mesh(dome, new T.MeshStandardMaterial({
    color: '#000000', roughness: .42, roughnessMap: crystalRoughness(), transparent: true,
    blending: T.AdditiveBlending, depthWrite: false, fog: false }))
  const grimed = new T.Mesh(dome, new T.MeshStandardMaterial({ map: smear(), roughness: .34, transparent: true, depthWrite: false }))
  for (const [i, pane] of [glass, grimed].entries()) {
    pane.rotation.x = Math.PI / 2
    pane.position.z = front - .007 - bowl * Math.cos(arc) + i * .0003
    g.add(pane)
  }
  // Grey dust has settled on the upper edge of the case, and the clock hangs by a loop from a nail.
  const top = style === 'square' ? .135 : r + .0145
  const dust = new T.MeshStandardMaterial({ map: settled(), roughness: 1, transparent: true, depthWrite: false })
  if (style === 'square') {
    const felt = new T.Mesh(new T.PlaneGeometry(.245, .003).rotateX(-Math.PI / 2), dust)
    felt.position.set(0, top + .0004, .0099)
    g.add(felt)
  } else {
    const felt = new T.Mesh(new T.CylinderGeometry(r + .0149, r + .0149, .0104, 24, 1, true, Math.PI - .55, 1.1).rotateX(Math.PI / 2), dust)
    felt.position.z = .0226
    g.add(felt)
  }
  if (style === 'round') g.add(settingWheel(top))
  const loop = new T.Mesh(new T.TorusGeometry(.011, .0022, 6, 12, Math.PI), shell)
  loop.position.set(0, top + .0005, .009)
  g.add(loop)
  rod(g, [0, top + .0068, .0004], [0, top + .0068, .012], .0022, '#8b8c84', 8)
  rod(g, [0, top + .0068, .0122], [0, top + .0068, .0135], .0042, '#6f6a5e', 10)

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
