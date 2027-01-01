import * as T from 'three'
import { paint, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { markCondition, type Condition } from '../../../materials/condition'

const tubes = new Map<string, T.MeshStandardMaterial>()
const casings = new Map<string, T.MeshStandardMaterial>()

function wipeHeight(x: number, pattern: number) {
  return 57 + 12 * pattern + .003 * (x - 62 - pattern * 35) ** 2
}

// A cloth has swept a broad arc through the dust, leaving fine streaks.
function screenDust(c: CanvasRenderingContext2D, pattern: number) {
  const r = random(37 + pattern * 991)
  const film = c.createRadialGradient(96, 74, 24, 96, 74, 116)
  film.addColorStop(0, '#afa99c18')
  film.addColorStop(1, '#958f8199')
  c.fillStyle = film
  c.fillRect(0, 0, 192, 160)
  const arc = (x: number) => wipeHeight(x, pattern)
  for (let i = 0; i < 2800; i++) {
    const x = r() * 192, y = r() * 160
    if (Math.abs(y - arc(x)) < 19 + r() * 8 && x > 15 && x < 175) continue
    c.fillStyle = i % 3 ? '#e0dbc641' : '#29252250'
    c.fillRect(x, y, .4 + r() ** 5 * 1.5, .6 + r() ** 6 * 2)
  }
  for (let i = 0; i < 46; i++) {
    const offset = r() * 44 - 22, start = 16 + r() * 44
    c.strokeStyle = i % 4 ? '#14212319' : '#c4bdab22'
    c.lineWidth = .3 + r()
    c.beginPath()
    for (let x = start; x < start + 116; x += 4) c.lineTo(x, arc(x) + offset)
    c.stroke()
  }
}

// Brown film on the housing.
function grime(c: CanvasRenderingContext2D, seed: number) {
  const r = random(seed)
  const film = c.createRadialGradient(92, 71, 10, 92, 71, 110)
  film.addColorStop(0, '#cebc8744')
  film.addColorStop(1, '#784723ce')
  c.fillStyle = film
  c.fillRect(0, 0, 192, 160)
  for (let i = 0; i < 720; i++) {
    const x = r() * 192, y = r() * 160
    if (Math.abs(y - 80 + 29 * Math.sin(x / 50)) < 17 && x > 28 && x < 153) continue
    c.fillStyle = i % 3 ? '#251c1166' : '#e7c29966'
    c.beginPath()
    c.arc(x, y, r() ** 5 * 1.2 + .35, 0, Math.PI * 2)
    c.fill()
    if (i % 23 === 0) c.fillRect(x, y, .7, 4 + r() * 18)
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

// Reflections follow the lamps. The wiped band stays glossier than the
// dust at the edges, even when the phosphor behind the glass is dark.
const finishes = new Map<number, T.Texture>()
function glassFinish(pattern: number) {
  const cached = finishes.get(pattern)
  if (cached) return cached
  const map = canvasMap(192, 160, c => {
    const haze = c.createRadialGradient(96, 80, 38, 96, 80, 115)
    haze.addColorStop(0, '#383838')
    haze.addColorStop(1, '#797979')
    c.fillStyle = haze
    c.fillRect(0, 0, 192, 160)
    if (pattern < 0) return
    c.fillStyle = '#a0a0a0'
    c.fillRect(0, 0, 192, 160)
    c.strokeStyle = '#535353'
    c.lineWidth = 43
    c.lineCap = 'round'
    c.beginPath()
    for (let x = 30; x <= 162; x += 2) c.lineTo(x, wipeHeight(x, pattern))
    c.stroke()
    screenDust(c, pattern)
  })
  map.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  finishes.set(pattern, map)
  return map
}

export function glass(hue: string, condition: Condition, dust = 0) {
  const pattern = condition === 'dirty' ? dust : 0
  const key = hue + condition + pattern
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
      c.fillStyle = x % 3 ? '#0000000c' : '#b4c8bc08'
      c.fillRect(x, 0, .6, 160)
    }
    // Static holds dust along the bottom and in the lower corners.
    const r = random(211)
    for (let i = 0; i < (clean ? 120 : 900); i++) {
      const x = r() * 192, y = 160 - r() ** 2.4 * 160
      c.fillStyle = `rgba(206,196,164,${.05 + r() * (y > 120 ? .3 : .1)})`
      c.fillRect(x, y, .7, .7)
    }
    if (condition === 'dirty') screenDust(c, pattern)
    if (broken || condition === 'damaged') impact(c, broken, 107 + parseInt(hue.slice(1, 3), 16))
  })
  const tube = new T.MeshStandardMaterial({
    map, roughness: clean ? .66 : 1, roughnessMap: glassFinish(condition === 'dirty' ? pattern : -1),
  })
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
      grime(c, 123 + parseInt(tint.slice(1, 3), 16))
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
