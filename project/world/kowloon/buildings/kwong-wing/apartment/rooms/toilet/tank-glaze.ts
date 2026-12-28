import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

let china: T.MeshPhongMaterial
let lid: T.MeshPhongMaterial

function porcelain(body: boolean) {
  const height = body ? 576 : 320
  const map = canvasMap(512, height, c => {
    const r = random(151)
    c.fillStyle = '#d9d6c9'
    c.fillRect(0, 0, 512, height)
    const edge = c.createLinearGradient(0, 0, 0, 320)
    edge.addColorStop(0, '#69502259')
    edge.addColorStop(.07, '#69502200')
    edge.addColorStop(.86, '#69502200')
    edge.addColorStop(1, '#97743e4a')
    c.fillStyle = edge
    c.fillRect(0, 0, 512, 320)
    for (let i = 0; i < 3200; i++) {
      const x = r() * 512
      const y = i % 3 ? height * r() : 320 - 42 * r() ** 2
      c.fillStyle = i % 2 ? '#6a4a291c' : '#fff7e526'
      c.fillRect(x, y, 1 + r(), 1 + r())
    }
    if (body) lowerReturn(c)
  })
  map.wrapT = T.ClampToEdgeWrapping
  return map
}

// Broken tide marks on the bend, with a few longer trails on the face.
// The lower 256 pixels cover the underside, looking up from the pan.
function lowerReturn(c: CanvasRenderingContext2D) {
  const r = random(715)
  const fade = c.createLinearGradient(0, 320, 0, 338)
  fade.addColorStop(0, '#97743e4a')
  fade.addColorStop(1, '#97743e00')
  c.fillStyle = fade
  c.fillRect(0, 320, 512, 18)
  for (let i = 0; i < 38; i++) {
    const x = 12 + r() * 488
    const width = 2 + r() ** 2 * 39
    const rise = 6 + r() ** 3 * 23
    c.save()
    c.translate(x, 318 + r() * 8)
    c.scale(width, rise)
    const stain = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    stain.addColorStop(0, '#74512a37')
    stain.addColorStop(1, '#74512a00')
    c.fillStyle = stain
    c.fillRect(-1, -1, 2, 2)
    c.restore()
    for (let j = 0; j < 45; j++) {
      const dx = (r() - .5) * width * 1.6
      const y = 321 + Math.sin((x + dx) * .14) * 2 + (r() - .5) * 9
      c.fillStyle = j % 4 ? '#67482942' : '#fff7dd69'
      c.fillRect(x + dx, y, .6 + r() * 2, .5 + r())
    }
  }

  mineralScale(c, false)
  wrapCorners(c)

  sleeveJoint(c, false)
}

function sleeveJoint(c: CanvasRenderingContext2D, mask: boolean) {
  const r = random(715)
  // The sleeve sits 20 mm behind centre. Keep the scale tight to its joint.
  c.save()
  c.translate(256, 475)
  c.scale(1.12, 1)
  const joint = c.createRadialGradient(0, 0, 36, 0, 0, 54)
  joint.addColorStop(0, mask ? '#000000a0' : '#533d24b0')
  joint.addColorStop(.32, mask ? '#00000052' : '#88612d54')
  joint.addColorStop(1, mask ? '#00000000' : '#88612d00')
  c.fillStyle = joint
  c.fillRect(-54, -54, 108, 108)
  for (let i = 0; i < 560; i++) {
    const a = r() * Math.PI * 2
    const radius = 38 + r() ** 2 * 10 + Math.sin(a * 5)
    c.fillStyle = mask ? '#00000048' : i % 3 ? '#73543255' : '#f5ebcc88'
    c.fillRect(Math.cos(a) * radius, Math.sin(a) * radius, 1.4, 1)
  }
  c.restore()
}

// Water collects just past the bend. Leave clean breaks between runs.
// The same seed puts dull, raised scale under both pale and rusty patches.
function mineralScale(c: CanvasRenderingContext2D, mask: boolean) {
  const r = random(381)
  for (const [centre, spread] of [[54, 29], [144, 48], [199, 18], [323, 37], [409, 26], [463, 15]]) {
    for (let j = 0; j < 9; j++) {
      const x = centre + (r() - .5) * spread * 2
      const width = 1 + r() ** 2 * 8
      const end = 324 + r() * 9
      const length = 10 + r() ** 3 * 39
      const trail = c.createLinearGradient(0, end - length, 0, end + width)
      trail.addColorStop(0, '#00000000')
      trail.addColorStop(.78, mask ? '#00000048' : '#895a2928')
      trail.addColorStop(1, '#00000000')
      c.fillStyle = trail
      c.beginPath()
      c.ellipse(x, end - length / 2, width, length / 2 + width, 0, 0, Math.PI * 2)
      c.fill()
      for (let k = 0; k < 32; k++) {
        const dx = (r() * 2 - 1) * width
        const crust = end - dx * dx / width * .45 + (r() - .5) * 3
        c.fillStyle = mask ? '#00000068' : k % 3 ? '#79532e52' : '#fff3cdab'
        c.fillRect(x + dx, crust, .6 + r() * 1.6, .6 + r())
      }
    }
  }
}

// Meet the front along a diagonal instead of overwriting its last 40 pixels.
function wrapCorners(c: CanvasRenderingContext2D) {
  for (const side of [1, -1]) {
    c.save()
    c.translate(side === 1 ? 0 : 512, side === 1 ? 576 : 320)
    c.transform(0, -side * .5, side, 0, 0, 0)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(512, 0)
    c.lineTo(432, 40)
    c.lineTo(80, 40)
    c.closePath()
    c.clip()
    c.drawImage(c.canvas, 0, 320, 512, 40, 0, 0, 512, 40)
    c.restore()
  }
}

export function lidGlaze() {
  return lid ??= new T.MeshPhongMaterial({ map: porcelain(false), shininess: 52, specular: '#766f60' })
}

export function tankGlaze() {
  if (china) return china
  const map = porcelain(true)
  const gloss = canvasMap(512, 576, c => {
    c.fillStyle = '#dddddd'
    c.fillRect(0, 0, 512, 576)
    mineralScale(c, true)
    wrapCorners(c)
    sleeveJoint(c, true)
  })
  gloss.colorSpace = T.NoColorSpace
  gloss.wrapT = T.ClampToEdgeWrapping
  china = new T.MeshPhongMaterial({
    map, specularMap: gloss, specular: '#968e7e', shininess: 52,
    bumpMap: gloss, bumpScale: -.00022,
  })
  return china
}

let collar: T.MeshPhongMaterial

// Let the deposit wander around the lower edge of the outlet sleeve.
export function outletGlaze() {
  if (collar) return collar
  const map = canvasMap(256, 64, c => {
    const r = random(98)
    c.fillStyle = '#d3cfc1'
    c.fillRect(0, 0, 256, 64)
    for (let x = 0; x < 256; x++) {
      const t = Math.PI * x / 128
      const h = 6 + Math.sin(3 * t) * 2 + Math.sin(11 * t) + r() * 3
      c.fillStyle = '#9876444a'
      c.fillRect(x, 64 - h * 1.7, 1, h * 1.7)
      c.fillStyle = '#64462498'
      c.fillRect(x, 64 - h, 1, h)
      c.fillStyle = '#e9dfbe99'
      c.fillRect(x, 63 - h, 1, r() * 3)
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  collar = new T.MeshPhongMaterial({ map, shininess: 31, specular: '#615943' })
  return collar
}

let stamp: T.MeshLambertMaterial

// U15 resolves a faded red mark, but the lettering cannot be read.
export function makerMark() {
  if (stamp) return stamp
  const map = canvasMap(128, 32, c => {
    const r = random(15)
    c.fillStyle = '#a85e51'
    c.beginPath()
    c.roundRect(2, 2, 124, 28, 10)
    c.fill()
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 5 ? '#0006' : '#000e'
      c.fillRect(r() * 128, r() * 32, 1 + r() * 6, r() * 4)
    }
  })
  stamp = new T.MeshLambertMaterial({ map, alphaTest: .48 })
  return stamp
}
