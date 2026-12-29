import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// One picture covers 0.34 m of girth by 0.4 m of height, floor at the bottom edge.
const wide = 768, tall = 1024
const at = (h: number) => tall * (1 - h / .4)

// Value noise that repeats across a size by size sheet, `cells` bumps each way.
function noise(size: number, cells: number, seed: number) {
  const r = random(seed), grid = Array.from({ length: cells * cells }, () => r())
  const value = (x: number, y: number) => grid[(y % cells) * cells + x % cells]
  return (px: number, py: number) => {
    const x = (px + size) % size * cells / size, y = (py + size) % size * cells / size
    const i = Math.floor(x), j = Math.floor(y), u = T.MathUtils.smoothstep(x - i, 0, 1), v = T.MathUtils.smoothstep(y - j, 0, 1)
    return T.MathUtils.lerp(T.MathUtils.lerp(value(i, j), value(i + 1, j), u), T.MathUtils.lerp(value(i, j + 1), value(i + 1, j + 1), u), v)
  }
}

let grain: T.Texture | undefined, shine: T.Texture | undefined

// The mould's orange-peel skin, so lamps break up on it instead of sliding off as off a smooth toy.
function skin() {
  if (grain) return grain
  const size = 512, coarse = noise(size, 80, 71), fine = noise(size, 210, 72)
  const height = (x: number, y: number) => coarse(x, y) + .4 * fine(x, y)
  grain = canvasMap(size, size, c => {
    const picture = c.createImageData(size, size), d = picture.data
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const nx = (height(x - 1, y) - height(x + 1, y)) * .42, ny = (height(x, y - 1) - height(x, y + 1)) * .42
      const long = Math.hypot(nx, ny, 1), i = (y * size + x) * 4
      d[i] = 127.5 + 127.5 * nx / long
      d[i + 1] = 127.5 + 127.5 * ny / long
      d[i + 2] = 127.5 + 127.5 / long
      d[i + 3] = 255
    }
    c.putImageData(picture, 0, 0)
  })
  grain.colorSpace = T.NoColorSpace
  return grain
}

// Draws a soft patch, and again a picture's width away so it carries over the join.
function patch(c: CanvasRenderingContext2D, x: number, y: number, across: number, down: number, fill: string) {
  c.fillStyle = fill
  for (const shift of [-wide, 0, wide]) {
    c.beginPath()
    c.ellipse(x + shift, y, across, down, 0, 0, Math.PI * 2)
    c.fill()
  }
}

// Roughness: handled plastic keeps some gloss; the chalked shoulder, scratches and dirty foot are dull.
function gloss() {
  if (shine) return shine
  const grey = (rough: number, cover = 1) => `rgba(${rough * 255},${rough * 255},${rough * 255},${cover})`
  shine = canvasMap(wide, tall, c => {
    const r = random(524)
    const up = c.createLinearGradient(0, at(.4), 0, at(0))
    for (const [h, rough] of [[.4, .66], [.29, .6], [.23, .4], [.1, .44], [.06, .68], [0, .86]]) up.addColorStop(1 - h / .4, grey(rough))
    c.fillStyle = up
    c.fillRect(0, 0, wide, tall)
    // Wiped and handled patches shine; dried splashes and old grime do not.
    for (let i = 0; i < 260; i++) patch(c, r() * wide, at(r() * .34), 6 + r() * 34, 4 + r() * 22, grey(i % 3 ? .3 : .75, .16))
    c.lineWidth = 1.2
    for (let i = 0; i < 260; i++) {
      const x = r() * wide, y = at(r() ** 1.6 * .3)
      c.strokeStyle = grey(.78, .6)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 28)
      c.stroke()
    }
  })
  shine.colorSpace = T.NoColorSpace
  return shine
}

const bodies = new Map<string, T.MeshStandardMaterial>()

// Polythene after years of carrying: bleached shoulder, scuffs, rubbed ribs and a grimy wet foot.
// water is how high it stands inside, in metres; 0 for none.
export function polythene(color: string, water = .15) {
  const key = color + water
  let made = bodies.get(key)
  if (made) return made
  const map = canvasMap(wide, tall, c => {
    // Keep scuffs fixed for each finish, but vary them across the queue.
    const r = random(new T.Color(color).getHex() + Math.round(water * 1000))
    c.fillStyle = color
    c.fillRect(0, 0, wide, tall)
    // The thin wall is never one even shade.
    for (let i = 0; i < 220; i++) patch(c, r() * wide, r() * tall, 14 + r() * 50, 12 + r() * 60, i % 2 ? 'rgba(255,190,150,.035)' : 'rgba(40,8,4,.04)')
    const sun = c.createLinearGradient(0, at(.4), 0, at(.22))
    sun.addColorStop(0, 'rgba(236,228,200,.34)')
    sun.addColorStop(1, 'rgba(236,228,200,0)')
    c.fillStyle = sun
    c.fillRect(0, 0, wide, at(.22))
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,250,232,.08)' : 'rgba(24,18,10,.1)'
      c.fillRect(r() * wide, r() * tall, 1 + r() * 2, 1 + r() * 2)
    }
    // Water shows dimly through the wall: darker below a fine wavering line, a few beads of damp above it.
    if (water) {
      const line = (x: number) => at(water) + Math.sin(x / wide * Math.PI * 4) * 1.5
      const fill = (from: number, to: number, shade: string) => {
        c.fillStyle = shade
        c.beginPath()
        for (let x = 0; x <= wide; x += 8) c.lineTo(x, line(x) + from)
        for (let x = wide; x >= 0; x -= 8) c.lineTo(x, line(x) + to)
        c.fill()
      }
      // Diffuse the waterline through the pigmented wall, with a narrow glint at the meniscus.
      for (let i = -8; i <= 8; i++) {
        fill(i, tall, 'rgba(24,4,2,.012)')
        fill(i - 4, i, 'rgba(255,214,180,.014)')
      }
      fill(0, 2, 'rgba(20,2,0,.08)')
      for (let i = 0; i < 260; i++) patch(c, r() * wide, at(water + .004 + r() ** 2 * .06), 1 + r() * 1.6, 1 + r() * 2.2, 'rgba(48,10,6,.2)')
    }
    const foot = c.createLinearGradient(0, at(.085), 0, at(0))
    foot.addColorStop(0, 'rgba(56,44,26,0)')
    foot.addColorStop(1, 'rgba(46,36,22,.85)')
    c.fillStyle = foot
    c.fillRect(0, at(.085), wide, at(0) - at(.085))
    for (let i = 0; i < 700; i++) patch(c, r() * wide, at(r() ** 3 * .11), 1 + r() * 4, 1 + r() * 3, 'rgba(58,46,28,.38)')
    // Drag scratches gather on the lower half.
    for (let i = 0; i < 300; i++) {
      const x = r() * wide, y = at(r() ** 1.6 * .3)
      c.strokeStyle = i % 3 ? 'rgba(240,232,208,.28)' : 'rgba(30,22,14,.32)'
      c.lineWidth = .5 + r() * 1.3
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + (r() - .5) * 40, y + (r() - .5) * 22, x + (r() - .5) * 90, y + (r() - .5) * 26)
      c.stroke()
    }
    // Grime lodges in the creases beside the hoops, thick in places and missing in others.
    for (const h of [.04, .264, .29]) for (let i = 0; i < 170; i++)
      patch(c, r() * wide, at(h) + (r() - .5) * 5, 2 + r() * 14, 1 + r() * r() * 6, `rgba(48,36,20,${.08 + r() * .2})`)
    // The hoops' crowns are rubbed pale where cans knock together.
    for (const h of [.024, .277]) for (let i = 0; i < 90; i++)
      patch(c, r() * wide, at(h) + (r() - .5) * 12, 2 + r() * 12, .8 + r() * 1.6, 'rgba(244,226,204,.2)')
  })
  // The exported UVs count v downward from the canvas top.
  map.flipY = false
  made = new T.MeshStandardMaterial({ map, roughness: 1, roughnessMap: gloss(), normalMap: skin() })
  made.roughnessMap!.flipY = false
  bodies.set(key, made)
  return made
}

const marks = new Map<string, T.MeshStandardMaterial>()

// The household's flat or name brushed on the front so the can finds its way home.
export function paintedMark(text: string) {
  let made = marks.get(text)
  if (!made) {
    const map = canvasMap(256, 96, c => {
      const r = random(525)
      c.clearRect(0, 0, 256, 96)
      c.fillStyle = 'rgba(24,18,12,.86)'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '900 64px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(text, 128, 50, 244)
      // Years of hands and water have taken flecks of the paint off.
      c.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 700; i++) {
        c.fillStyle = `rgba(0,0,0,${.25 + r() * .6})`
        c.fillRect(r() * 256, r() * 96, 1 + r() * 2.5, 1 + r() * 1.5)
      }
    })
    made = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })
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
  m.position.y = .0003
  return m
}
