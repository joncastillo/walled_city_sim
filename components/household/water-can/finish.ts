import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const bodies = new Map<string, T.MeshStandardMaterial>()

// Polythene after years of carrying: bleached shoulder, scuffs, rubbed rim and a grimy wet foot.
// The picture's height is 0.4 m of can, floor at the bottom edge.
export function polythene(color: string) {
  let made = bodies.get(color)
  if (made) return made
  const map = canvasMap(512, 512, c => {
    const r = random(523), at = (z: number) => 512 * (1 - z / .4)
    c.fillStyle = color
    c.fillRect(0, 0, 512, 512)
    const sun = c.createLinearGradient(0, at(.4), 0, at(.22))
    sun.addColorStop(0, 'rgba(236,228,200,.34)')
    sun.addColorStop(1, 'rgba(236,228,200,0)')
    c.fillStyle = sun
    c.fillRect(0, 0, 512, at(.22))
    for (let i = 0; i < 3600; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,250,232,.07)' : 'rgba(24,18,10,.09)'
      c.fillRect(r() * 512, r() * 512, 2, 2)
    }
    // Water stands low inside and shows darker through the wall.
    const water = c.createLinearGradient(0, at(.17), 0, at(.13))
    water.addColorStop(0, 'rgba(10,20,24,0)')
    water.addColorStop(1, 'rgba(10,20,24,.15)')
    c.fillStyle = water
    c.fillRect(0, at(.17), 512, at(0) - at(.17))
    const foot = c.createLinearGradient(0, at(.085), 0, at(0))
    foot.addColorStop(0, 'rgba(56,44,26,0)')
    foot.addColorStop(1, 'rgba(46,36,22,.85)')
    c.fillStyle = foot
    c.fillRect(0, at(.085), 512, at(0) - at(.085))
    for (let i = 0; i < 420; i++) {
      c.fillStyle = 'rgba(58,46,28,.4)'
      c.beginPath()
      c.arc(r() * 512, at(r() ** 3 * .11), .6 + r() * 2.4, 0, 7)
      c.fill()
    }
    // Drag scratches gather on the lower half; grey dirt sits in the mouldings.
    for (let i = 0; i < 150; i++) {
      const x = r() * 512, y = at(r() ** 1.6 * .3)
      c.strokeStyle = i % 3 ? 'rgba(240,232,208,.32)' : 'rgba(30,22,14,.35)'
      c.lineWidth = .5 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 48, y + (r() - .5) * 14)
      c.stroke()
    }
    for (const z of [.038, .266, .288]) for (let x = 0; x < 512; x += 4) {
      c.fillStyle = `rgba(48,36,20,${.14 + r() * .3})`
      c.fillRect(x, at(z), 5, 1 + r() * 3)
    }
  })
  // The exported UVs count v downward from the canvas top.
  map.flipY = false
  made = new T.MeshStandardMaterial({ map, roughness: .46 })
  bodies.set(color, made)
  return made
}

const marks = new Map<string, T.MeshStandardMaterial>()

// The household's flat or name brushed on the front so the can finds its way home.
export function paintedMark(text: string) {
  let made = marks.get(text)
  if (!made) {
    const map = canvasMap(256, 96, c => {
      c.clearRect(0, 0, 256, 96)
      c.fillStyle = 'rgba(24,18,12,.82)'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '900 64px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(text, 128, 50, 244)
    })
    made = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })
    marks.set(text, made)
  }
  return made
}

let shade: T.MeshBasicMaterial | undefined

// A soft dark patch so the foot sits on the floor.
export function footShade() {
  if (!shade) {
    const map = canvasMap(128, 128, c => {
      c.clearRect(0, 0, 128, 128)
      c.filter = 'blur(9px)'
      c.fillStyle = 'rgba(0,0,0,.72)'
      c.fillRect(20, 30, 88, 68)
    })
    shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  }
  const m = new T.Mesh(new T.PlaneGeometry(.39, .27), shade)
  m.rotation.x = -Math.PI / 2
  m.position.y = .003
  return m
}
