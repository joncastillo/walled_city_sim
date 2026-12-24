import * as T from 'three'
import { paint, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { markCondition, type Condition } from '../../../materials/condition'

const tubes = new Map<string, T.MeshStandardMaterial>()
const casings = new Map<string, T.MeshStandardMaterial>()

// Dust collects at the edges. The centre has been wiped with a finger.
// On glass it reads as grey dust, on the case as brown kitchen film.
function grime(c: CanvasRenderingContext2D, seed: number, onGlass = false) {
  const r = random(seed)
  const film = c.createRadialGradient(92, 71, 10, 92, 71, 110)
  film.addColorStop(0, onGlass ? '#a8a49018' : '#cebc8744')
  film.addColorStop(1, onGlass ? '#8a7f68a0' : '#784723ce')
  c.fillStyle = film
  c.fillRect(0, 0, 192, 160)
  for (let i = 0; i < 720; i++) {
    const x = r() * 192, y = r() * 160
    if (Math.abs(y - 80 + 29 * Math.sin(x / 50)) < 17 && x > 28 && x < 153) continue
    c.fillStyle = i % 3 ? (onGlass ? '#1c1a1650' : '#251c1166') : (onGlass ? '#d6d0bc50' : '#e7c29966')
    c.beginPath()
    c.arc(x, y, r() ** 5 * 3 + .5, 0, Math.PI * 2)
    c.fill()
    if (i % 23 === 0) c.fillRect(x, y, 1.4, 8 + r() * 44)
  }
}

// A struck tube: a crushed spot, thin uneven cracks that fork and die out, and broken arcs between them.
function impact(c: CanvasRenderingContext2D, broken: boolean, seed: number) {
  const r = random(seed)
  const cx = broken ? 62 + r() * 80 : 22 + r() * 16, cy = broken ? 48 + r() * 62 : 122 + r() * 18
  c.translate(cx, cy)
  const rays = broken ? 9 + Math.floor(r() * 4) : 5
  const paths: [number, number][][] = []
  for (let i = 0; i < rays; i++) {
    let a = (i + r() * .8) * Math.PI * 2 / rays, x = 0, y = 0
    const path: [number, number][] = [[0, 0]]
    const steps = broken ? 4 + Math.floor(r() * 12) : 2 + Math.floor(r() * 4)
    for (let j = 0; j < steps; j++) {
      a += (r() - .5) * .32
      x += Math.cos(a) * 11
      y += Math.sin(a) * 11
      path.push([x, y])
    }
    paths.push(path)
    if (path.length > 5) {
      const [bx, by] = path[3], turn = a + (r() < .5 ? .7 : -.7)
      paths.push([[bx, by], [bx + Math.cos(turn) * 14, by + Math.sin(turn) * 14], [bx + Math.cos(turn + .15) * 27, by + Math.sin(turn + .15) * 27]])
    }
  }
  // Each crack is a dark gap with a thin bright edge that fades along its length.
  for (const path of paths) for (let j = 1; j < path.length; j++) {
    const fade = 1 - j / (path.length + 2)
    for (const [shift, tone, width] of [[.7, `rgba(2,4,4,${fade})`, 1.3], [0, `rgba(196,214,214,${.6 * fade * (.5 + r() * .5)})`, .55]] as const) {
      c.strokeStyle = tone
      c.lineWidth = width
      c.beginPath()
      c.moveTo(path[j - 1][0] + shift, path[j - 1][1] + shift)
      c.lineTo(path[j][0] + shift, path[j][1] + shift)
      c.stroke()
    }
  }
  c.strokeStyle = '#b9cccb66'
  c.lineWidth = .5
  for (const [ring, chance] of [[7, .9], [15, .6], [27, .3]]) for (let i = 0; i < rays; i++) {
    if (r() > (broken ? chance : chance * .5)) continue
    const a = i * Math.PI * 2 / rays, to = (i + 1) * Math.PI * 2 / rays
    c.beginPath()
    c.moveTo(Math.cos(a) * ring, Math.sin(a) * ring)
    c.lineTo(Math.cos(to) * ring * (.8 + r() * .4), Math.sin(to) * ring * (.8 + r() * .4))
    c.stroke()
  }
  // Crushed glass and the black inside of the tube at the point of the blow.
  for (let i = 0; i < (broken ? 90 : 24); i++) {
    const a = r() * Math.PI * 2, d = r() ** 1.6 * (broken ? 11 : 5)
    c.fillStyle = i % 3 ? '#c9d8d6a0' : '#030505'
    c.fillRect(Math.cos(a) * d, Math.sin(a) * d, .6 + r() * 2, .6 + r() * 1.4)
  }
  if (broken) {
    c.fillStyle = '#010202'
    c.beginPath()
    for (let i = 0; i < 7; i++) c.lineTo(Math.cos(i * .9) * (2 + r() * 5), Math.sin(i * .9) * (2 + r() * 5))
    c.fill()
  }
}

export function glass(hue: string, condition: Condition) {
  const key = hue + condition
  const saved = tubes.get(key)
  if (saved) return saved
  const clean = condition === 'clean', broken = condition === 'broken'
  const map = canvasMap(192, 160, c => {
    const gradient = c.createRadialGradient(93, 64, 8, 96, 80, 124)
    gradient.addColorStop(0, broken ? '#22262a' : hue)
    gradient.addColorStop(1, '#111919')
    c.fillStyle = gradient
    c.fillRect(0, 0, 192, 160)
    c.save()
    // Broad fluorescent highlight on the upper curve, as in study-6.
    c.translate(126, 33)
    c.rotate(-.05)
    c.scale(1, .22)
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 56)
    glow.addColorStop(0, clean ? '#fffef596' : '#fffef552')
    glow.addColorStop(.45, '#cedfea24')
    glow.addColorStop(1, '#beddea00')
    c.fillStyle = glow
    c.fillRect(-56, -56, 112, 112)
    c.fillStyle = '#b9edff38'
    c.fillRect(-23, -58, 40, 6)
    c.restore()
    if (condition === 'dirty') grime(c, 37, true)
    if (broken || condition === 'damaged') impact(c, broken, 107 + parseInt(hue.slice(1, 3), 16))
    // A grey film of dust, thickest along the bottom of the mask.
    if (condition !== 'clean') {
      const r = random(211), settled = c.createLinearGradient(0, 100, 0, 160)
      settled.addColorStop(0, '#b9ad9000')
      settled.addColorStop(1, '#b9ad903a')
      c.fillStyle = settled
      c.fillRect(0, 100, 192, 60)
      c.fillStyle = '#d8cfb83c'
      for (let i = 0; i < 260; i++) c.fillRect(r() * 192, r() * 160, .8, .8)
    }
    if (condition === 'used') {
      c.fillStyle = '#c0bda12b'
      for (let i = 0; i < 9; i++) c.fillRect(109 + i * 2, 121 - i, 31 - 2 * i, .75)
    }
  })
  const tube = new T.MeshStandardMaterial({ map, metalness: .12, roughness: clean ? .12 : condition === 'dirty' ? .69 : .24 })
  tubes.set(key, tube)
  return tube
}

// Moulded or veneered case: uneven fading, hand marks and scratches, dust and knocks along the edges.
// One map per state, tinted by each case's own colour.
const wearMaps = new Map<Condition, T.Texture>()
function caseWear(condition: Condition) {
  let map = wearMaps.get(condition)
  if (map) return map
  map = canvasMap(256, 256, c => {
    const r = random(41)
    c.fillStyle = '#eeeae2'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      const x = r() * 256, y = r() * 256, size = 8 + r() * 34
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, i % 3 ? '#6e58381c' : '#ffffff30')
      blot.addColorStop(1, '#6e583800')
      c.fillStyle = blot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#3a2c1c30' : '#ffffff50'
      c.fillRect(r() * 256, r() * 256, 1.2, 1.2)
    }
    if (condition === 'clean') return
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 256, long = 3 + r() ** 3 * 46, lean = (r() - .5) * .9
      c.strokeStyle = i % 3 ? '#fff8e85c' : '#2a1d1066'
      c.lineWidth = .7
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + long * Math.cos(lean), y + long * Math.sin(lean))
      c.stroke()
    }
    // Rubbed pale on the corners, grime caught just inside them.
    for (let i = 0; i < 620; i++) {
      const along = r() * 256, inset = r() ** 3 * 14, side = i % 4
      c.fillStyle = inset < 2.5 ? '#fff3da80' : '#3b29164a'
      c.fillRect(side < 2 ? along : side === 2 ? inset : 256 - inset, side > 1 ? along : side ? 256 - inset : inset, 1 + r() * 4, 1 + r() * 2)
    }
    if (condition === 'dirty') grime(c, 123)
  })
  wearMaps.set(condition, map)
  return map
}

export function casing(tint: string, condition: Condition) {
  const key = tint + condition
  const saved = casings.get(key)
  if (saved) return saved
  const material = new T.MeshStandardMaterial({ color: tint, map: caseWear(condition), roughness: condition === 'clean' ? .48 : .66 })
  casings.set(key, material)
  return material
}

export function conditionDetails(g: T.Object3D, condition: Condition, cabinet = false) {
  const damage = condition === 'damaged' ? 'Chipped glass and missing tuner handle'
    : condition === 'broken' ? 'Shattered picture tube' : condition === 'repaired' ? 'Replacement tuner and taped case' : undefined
  markCondition(g, condition, damage)
  if (condition !== 'repaired') return
  // Cloth tape bridges the case seam, folded over the top lip.
  const tape = '#d8bb81'
  const y = cabinet ? .99 : .419, z = cabinet ? .4 : .155
  for (const x of [-.19, -.103]) {
    const front = new T.Mesh(new T.PlaneGeometry(.04, .034), paint(tape))
    front.position.set(x, y - .017, z + .0006)
    g.add(front)
    const length = cabinet ? .145 : .06
    const lid = new T.Mesh(new T.PlaneGeometry(.04, length), front.material)
    lid.rotation.x = -Math.PI / 2
    lid.position.set(x, y + .0003, z - length / 2)
    g.add(lid)
    if (!cabinet) {
      const fold = new T.Mesh(new T.PlaneGeometry(.04, .011), front.material)
      fold.rotation.y = Math.PI
      fold.position.set(x, y - .0055, z - length - .0003)
      const back = new T.Mesh(new T.PlaneGeometry(.04, .085), front.material)
      back.rotation.x = -Math.PI / 2
      back.position.set(x, y - .0107, z - length - .0425)
      g.add(fold, back)
    }
  }
  if (cabinet) rod(g, [.17, .9, .429], [.17, .9, .438], .023, '#f5deb0', 16)
}
