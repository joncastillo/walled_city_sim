import * as T from 'three'
import { random } from '../../../../engine/objects'
import { sceneImage } from '../../../../engine/scene-image'
import { canvasMap } from '../../../materials/canvas-map'
import { hold } from '../../../materials/painted'

// A sign torn from a shipping carton: corrugated board with a lettered picture on its face, two punched holes
// near the top, damp bowing its sides and one bottom corner curled. Metres; centre at the origin, face +z.
const across = 40, up = 14, kraft = '#a98a5c'

type Paint = CanvasRenderingContext2D

// Short pale and dark fibres in the liner paper.
function fibres(c: Paint, w: number, h: number, r: () => number) {
  for (let i = 0; i < w * h / 90; i++) {
    c.fillStyle = r() < .5 ? '#5c40202c' : '#f4deaa2c'
    c.fillRect(r() * w, r() * h, 1 + r() * 6, 1)
  }
}

// What the window corner has done to it since: damp wicking up, grime, thumbs, a crease and fly specks.
function wear(c: Paint, w: number, h: number, r: () => number) {
  const damp = c.createLinearGradient(0, h, 0, h * .66)
  damp.addColorStop(0, '#2c1e0e8c'); damp.addColorStop(1, '#2c1e0e00')
  c.fillStyle = damp; c.fillRect(0, h * .66, w, h * .34)
  // The dried tide line at the top of the damp.
  c.strokeStyle = '#5a3a1855'; c.lineWidth = 2.5
  c.beginPath(); c.moveTo(0, h * .8)
  for (let x = 0; x <= w; x += w / 16) c.lineTo(x, h * (.77 + r() * .07))
  c.stroke()
  // Thumb grease where it has been turned round and straightened.
  for (const [x, y] of [[.07, .56], [.93, .7], [.88, .16]]) {
    const thumb = c.createRadialGradient(x * w, y * h, 2, x * w, y * h, w * .07)
    thumb.addColorStop(0, '#3a26103d'); thumb.addColorStop(1, '#3a261000')
    c.fillStyle = thumb; c.fillRect(0, 0, w, h)
  }
  // A fold from the carton's own life: a dark line with its lit lip beside it.
  for (const [shift, tone] of [[0, '#3c28124d'], [2.5, '#f6e4b455']] as const) {
    c.strokeStyle = tone; c.lineWidth = 2
    c.beginPath(); c.moveTo(w * .79 + shift, 0); c.lineTo(w * .75 + shift, h); c.stroke()
  }
  for (let i = 0; i < 60; i++) {
    c.fillStyle = r() < .8 ? '#1c140a80' : '#4a2c1260'
    c.beginPath(); c.arc(r() * w, r() ** 2 * h, .6 + r() * 1.5, 0, 7); c.fill()
  }
}

function face(url: string, seed: number) {
  const w = 512, h = 333
  const map = canvasMap(w, h, c => {
    const paint = (picture?: HTMLImageElement) => {
      const r = random(seed)
      c.fillStyle = kraft; c.fillRect(0, 0, w, h)
      fibres(c, w, h, r)
      if (picture) {
        // The picture is clear outside its own torn edge. A slightly larger copy underneath fills that rim
        // with its own board colour, since the outline here is real geometry.
        c.drawImage(picture, -w * .04, -h * .04, w * 1.08, h * 1.08)
        c.drawImage(picture, 0, 0, w, h)
      }
      wear(c, w, h, r)
    }
    paint()
    hold(sceneImage(url).then(picture => {
      paint(picture)
      map.needsUpdate = true
    }))
  }, true)
  return map
}

// The bare side: the flutes print through the liner as faint upright ridges.
function reverse(seed: number) {
  return canvasMap(256, 166, c => {
    const r = random(seed + 1)
    c.fillStyle = '#8d7048'; c.fillRect(0, 0, 256, 166)
    for (let x = 0; x < 256; x += 8) { c.fillStyle = '#4a34182a'; c.fillRect(x, 0, 3, 166) }
    fibres(c, 256, 166, r)
    wear(c, 256, 166, r)
  })
}

// The torn edge seen end on: two liners, the wavy paper between them and the dark of the flutes.
function flutes() {
  return canvasMap(128, 32, c => {
    c.fillStyle = '#35271a'; c.fillRect(0, 0, 128, 32)
    c.strokeStyle = '#a5855a'; c.lineWidth = 4
    c.beginPath()
    for (let x = 0; x <= 128; x += 2) c.lineTo(x, 16 - Math.cos(x / 64 * Math.PI * 2) * 11)
    c.stroke()
    c.fillStyle = '#bd9d6c'; c.fillRect(0, 0, 128, 5); c.fillRect(0, 27, 128, 5)
  })
}

export function cartonCard(url: string, width = .2, height = .13, seed = 7) {
  const g = new T.Group(), r = random(seed), thick = .0036
  // Torn edges only bite inward, so the picture always covers them.
  const bite = (deep: number) => r() * deep + (r() < .12 ? deep : 0)
  const bottom = Array.from({ length: across + 1 }, () => bite(.0022))
  const top = Array.from({ length: across + 1 }, (_, i) => bite(.0026) + .004 * (i / across) ** 3)
  const left = Array.from({ length: up + 1 }, () => bite(.0025))
  const right = Array.from({ length: up + 1 }, () => bite(.0018))

  // Damp bows the sides back, and the lower corner at +x has curled forward.
  const bend = (x: number, y: number) =>
    -.007 * (2 * x / width) ** 2 + .016 * Math.max(0, x / width - y / height - .66) ** 1.3 * 2
  const grid: T.Vector3[] = []
  const uv: number[] = []
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
    const u = i / across, v = j / up
    const x = T.MathUtils.lerp(-width / 2 + left[j], width / 2 - right[j], u)
    const y = T.MathUtils.lerp(-height / 2 + bottom[i], height / 2 - top[i], v)
    grid.push(new T.Vector3(x, y, bend(x, y)))
    uv.push(x / width + .5, y / height + .5)
  }

  // Leave two small windows in the grid. Triangulate just these patches around
  // the punctures so the rest of the sheet keeps its regular bending grid.
  const at = (i: number, j: number) => j * (across + 1) + i
  const starts = [3, across - 7]
  const index: number[] = []
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    if (j >= 11 && j < 13 && starts.some(k => i >= k && i < k + 4)) continue
    const a = at(i, j), b = a + 1, d = at(i, j + 1), e = d + 1
    index.push(a, b, e, a, e, d)
  }
  const cuts: number[][] = []
  const holes = starts.map((k, side) => {
    const x = (side ? 1 : -1) * width * .36, y = height * .36
    const patch = [at(k, 11), at(k + 1, 11), at(k + 2, 11), at(k + 3, 11), at(k + 4, 11), at(k + 4, 12),
      at(k + 4, 13), at(k + 3, 13), at(k + 2, 13), at(k + 1, 13), at(k, 13), at(k, 12)]
    // The cord pulls the torn paper up. Lift the ragged lip towards the viewer.
    const cut = Array.from({ length: 12 }, (_, n) => {
      const angle = -n * Math.PI / 6, radius = .0031 + r() * .00045
      const px = x + radius * Math.cos(angle), py = y + radius * 1.14 * Math.sin(angle)
      uv.push(px / width + .5, py / height + .5)
      return grid.push(new T.Vector3(px, py, bend(px, py) + r() * .00065)) - 1
    })
    cuts.push(cut)
    const xy = (i: number) => new T.Vector2(grid[i].x, grid[i].y)
    const ids = [...patch, ...cut]
    for (const triangle of T.ShapeUtils.triangulateShape(patch.map(xy), [cut.map(xy)]))
      index.push(...triangle.map(i => ids[i]))
    return new T.Vector3(x, y, bend(x, y))
  })

  const sheet = (side: 1 | -1, map: T.Texture, material: T.MeshLambertMaterialParameters) => {
    const geo = new T.BufferGeometry().setFromPoints(grid.map(p => new T.Vector3(p.x, p.y, p.z + side * thick / 2)))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(side > 0 ? index : index.slice().reverse())
    geo.computeVertexNormals()
    g.add(new T.Mesh(geo, new T.MeshLambertMaterial({ map, ...material })))
  }
  const front = face(url, seed)
  // A little of its own colour so it reads in a dim corner.
  sheet(1, front, { color: '#d6c29c', emissive: '#ffffff', emissiveMap: front, emissiveIntensity: .08 })
  sheet(-1, reverse(seed), {})

  // The cut edge, walked anticlockwise as seen from the front.
  const rim = [
    ...Array.from({ length: across }, (_, i) => at(i, 0)),
    ...Array.from({ length: up }, (_, j) => at(across, j)),
    ...Array.from({ length: across }, (_, i) => at(across - i, up)),
    ...Array.from({ length: up }, (_, j) => at(0, up - j)),
  ]
  const points: number[] = [], wrap: number[] = []
  let along = 0
  for (const loop of [rim, ...cuts]) loop.forEach((id, i) => {
    const a = grid[id], b = grid[loop[(i + 1) % loop.length]], next = along + a.distanceTo(b) / .012
    const corner = (p: T.Vector3, u: number, v: number) => {
      points.push(p.x, p.y, p.z + (v - .5) * thick)
      wrap.push(u, v)
    }
    corner(a, along, 1); corner(a, along, 0); corner(b, next, 1)
    corner(b, next, 1); corner(a, along, 0); corner(b, next, 0)
    along = next
  })
  const edge = new T.BufferGeometry()
  edge.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  edge.setAttribute('uv', new T.Float32BufferAttribute(wrap, 2))
  edge.computeVertexNormals()
  g.add(new T.Mesh(edge, new T.MeshLambertMaterial({ map: flutes() })))

  // Hole centres are on the middle of the board, for whatever string goes through them.
  return { card: g, holes, thick }
}
