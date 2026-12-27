import * as T from 'three'
import { paint, random, rod } from '../../../../engine/objects'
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
  const map = canvasMap(384, 320, c => {
    c.scale(2, 2)
    const gradient = c.createRadialGradient(93, 72, 8, 96, 80, 124)
    gradient.addColorStop(0, broken ? '#2a2f30' : hue)
    gradient.addColorStop(.6, '#2b3634')
    gradient.addColorStop(1, '#0d1313')
    c.fillStyle = gradient
    c.fillRect(0, 0, 192, 160)
    // The dead phosphor has a fine vertical grain.
    for (let x = 0; x < 192; x += 1.5) {
      c.fillStyle = x % 3 ? '#00000022' : '#b4c8bc12'
      c.fillRect(x, 0, .6, 160)
    }
    c.save()
    // Soft reflection of the lit lane on the upper curve, as in study-6.
    c.translate(134, 34)
    c.rotate(-.05)
    c.scale(1, .34)
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 52)
    glow.addColorStop(0, clean ? '#fffef59a' : '#fffef55c')
    glow.addColorStop(.45, '#cedfea26')
    glow.addColorStop(1, '#beddea00')
    c.fillStyle = glow
    c.fillRect(-56, -56, 112, 112)
    c.restore()
    c.strokeStyle = '#d5e6e21f'
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(14, 62)
    c.quadraticCurveTo(18, 17, 66, 12)
    c.stroke()
    // Static holds dust along the bottom and in the lower corners.
    const r = random(211)
    for (let i = 0; i < (clean ? 120 : 900); i++) {
      const x = r() * 192, y = 160 - r() ** 2.4 * 160
      c.fillStyle = `rgba(206,196,164,${.05 + r() * (y > 120 ? .3 : .1)})`
      c.fillRect(x, y, .7, .7)
    }
    if (condition === 'dirty') grime(c, 37, true)
    if (broken || condition === 'damaged') impact(c, broken, 107 + parseInt(hue.slice(1, 3), 16))
    if (condition === 'used') {
      c.fillStyle = '#c0bda12b'
      for (let i = 0; i < 9; i++) c.fillRect(109 + i * 2, 121 - i, 31 - 2 * i, .75)
    }
  })
  const tube = new T.MeshStandardMaterial({ map, metalness: .12, roughness: clean ? .12 : condition === 'dirty' ? .69 : .24 })
  tubes.set(key, tube)
  return tube
}

// Moulded or veneered case. Every set has scuffs and settled dust; dirty ones have grime.
export function casing(tint: string, condition: Condition, veneer = false) {
  const key = tint + condition + veneer
  const saved = casings.get(key)
  if (saved) return saved
  const map = canvasMap(256, 256, c => {
    const r = random(41)
    c.fillStyle = tint
    c.fillRect(0, 0, 256, 256)
    if (veneer) for (let i = 0; i < 150; i++) {
      const y = r() * 256, wave = 2 + r() * 5, phase = r() * 6
      c.strokeStyle = i % 3 ? 'rgba(30,14,6,.24)' : 'rgba(214,164,104,.14)'
      c.lineWidth = .6 + r() * 2.4
      c.beginPath()
      for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + Math.sin(x / 47 + phase) * wave)
      c.stroke()
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,240,214,.07)' : 'rgba(20,14,8,.11)'
      c.fillRect(r() * 256, r() * 256, 1.3, 1.3)
    }
    const low = c.createLinearGradient(0, 150, 0, 256)
    low.addColorStop(0, 'rgba(52,36,20,0)')
    low.addColorStop(1, 'rgba(52,36,20,.36)')
    c.fillStyle = low
    c.fillRect(0, 150, 256, 106)
    for (let i = 0; i < 46; i++) {
      c.strokeStyle = i % 4 ? 'rgba(232,218,190,.3)' : 'rgba(22,15,9,.4)'
      c.lineWidth = .7
      c.beginPath()
      const x = r() * 256, y = r() < .6 ? 256 - r() ** 2 * 80 : r() * 256
      c.moveTo(x, y)
      c.lineTo(x + 3 + r() * 20, y + (r() - .5) * 6)
      c.stroke()
    }
    if (condition === 'dirty') {
      c.save()
      c.scale(256 / 192, 256 / 160)
      grime(c, 123)
      c.restore()
    }
  })
  const material = new T.MeshStandardMaterial({ map, roughness: veneer ? .5 : condition === 'dirty' ? .72 : .4 })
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
