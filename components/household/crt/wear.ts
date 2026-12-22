import * as T from 'three'
import { paint, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { markCondition, type Condition } from '../../../materials/condition'

const tubes = new Map<string, T.MeshStandardMaterial>()
const casings = new Map<string, T.MeshStandardMaterial>()

// Dust collects at the edges. The centre has been wiped with a finger.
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
    c.arc(x, y, r() ** 5 * 3 + .5, 0, Math.PI * 2)
    c.fill()
    if (i % 23 === 0) c.fillRect(x, y, 1.4, 8 + r() * 44)
  }
}

function impact(c: CanvasRenderingContext2D, broken: boolean) {
  const r = random(107)
  c.translate(broken ? 115 : 26, broken ? 65 : 131)
  const rays = broken ? 15 : 6
  c.beginPath()
  for (let i = 0; i < rays; i++) {
    const angle = (i + r() * .65) * Math.PI * 2 / rays
    c.moveTo(0, 0)
    for (let j = 1; j <= (broken ? 12 : 5); j++) {
      const a = angle + (r() - .5) * .12
      const x = Math.cos(a) * j * 13, y = Math.sin(a) * j * 13
      c.lineTo(x, y)
      if (j < 4 && r() > .32) {
        c.lineTo(x + 15 * Math.cos(a + .64), y + 15 * Math.sin(a + .64))
        c.moveTo(x, y)
      }
    }
  }
  c.strokeStyle = '#060808'
  c.lineWidth = 1.9
  c.stroke()
  c.strokeStyle = '#cadaebbc'
  c.lineWidth = .85
  c.stroke()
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
    glow.addColorStop(0, clean ? '#fffef5da' : '#fffef593')
    glow.addColorStop(.45, '#cedfea44')
    glow.addColorStop(1, '#beddea00')
    c.fillStyle = glow
    c.fillRect(-56, -56, 112, 112)
    c.fillStyle = '#b9edff61'
    c.fillRect(-23, -58, 40, 6)
    c.restore()
    if (condition === 'dirty') grime(c, 37)
    if (broken || condition === 'damaged') impact(c, broken)
    if (condition === 'used') {
      c.fillStyle = '#c0bda12b'
      for (let i = 0; i < 9; i++) c.fillRect(109 + i * 2, 121 - i, 31 - 2 * i, .75)
    }
  })
  const tube = new T.MeshStandardMaterial({ map, metalness: .12, roughness: clean ? .12 : condition === 'dirty' ? .69 : .24 })
  tubes.set(key, tube)
  return tube
}

export function casing(tint: string, condition: Condition) {
  if (condition !== 'dirty' && condition !== 'used') return tint
  const key = tint + condition
  const saved = casings.get(key)
  if (saved) return saved
  const map = canvasMap(192, 160, c => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 192, 160)
    if (condition === 'dirty') grime(c, 123)
    else {
      const r = random(41)
      c.fillStyle = '#69553787'
      for (let i = 0; i < 45; i++) c.fillRect(r() * 192, 160 - r() ** 3 * 45, 1 + r() * 16, 1)
    }
  })
  const material = new T.MeshStandardMaterial({ color: tint, map, roughness: .77 })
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
