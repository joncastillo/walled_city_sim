import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Damage and repair on rendered brickwork. Each piece is flat in X and Y, faces +Z and stands just off its wall.
type Edge = [number, number][]

// A ragged closed outline within a half-width and half-height.
function ragged(r: () => number, w: number, h: number, points = 34): Edge {
  let swell = 0
  return Array.from({ length: points }, (_, i) => {
    const a = i / points * Math.PI * 2
    swell = swell * .55 + (r() - .5) * .34
    const out = .8 + swell + .12 * Math.sin(a * 3 + w * 20)
    return [Math.cos(a) * w / 2 * out, Math.sin(a) * h / 2 * out]
  })
}

const trace = (c: CanvasRenderingContext2D, edge: Edge, px: number, width: number, height: number) => {
  c.beginPath()
  edge.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](width / 2 + x * px, height / 2 - y * px))
  c.closePath()
}

// Render knocked off to the brick: courses in lime mortar, shaded under the broken upper lip.
export function brickHole(wide: number, tall: number, seed: number) {
  const r = random(seed), edge = ragged(r, wide, tall), px = 640
  const W = Math.ceil(wide * px * 1.3), H = Math.ceil(tall * px * 1.3)
  const map = canvasMap(W, H, c => {
    c.clearRect(0, 0, W, H)
    c.save()
    trace(c, edge, px, W, H)
    c.clip()
    c.fillStyle = '#8d877a'
    c.fillRect(0, 0, W, H)
    const long = .23 * px, high = .065 * px, gap = .012 * px
    for (let row = 0; row * high < H; row++) for (let x = -(row % 2) * long / 2; x < W; x += long) {
      const tone = .75 + r() * .35
      c.fillStyle = 'rgb(' + [120, 82, 66].map(v => v * tone | 0) + ')'
      c.fillRect(x + gap / 2 + r() * 2, row * high + gap / 2, long - gap - r() * 3, high - gap)
    }
    for (let i = 0; i < W * H / 22; i++) {
      c.fillStyle = r() < .5 ? 'rgba(215,205,185,.28)' : 'rgba(25,18,12,.3)'
      c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
    }
    // The lip's shadow falls inside the top of the hole.
    c.strokeStyle = 'rgba(12,9,6,.6)'
    c.lineWidth = 14
    c.shadowColor = 'rgba(12,9,6,.8)'
    c.shadowBlur = 14
    c.shadowOffsetY = 9
    trace(c, edge, px, W, H)
    c.stroke()
    c.restore()
    // The broken edge of the coat shows as a pale lip.
    c.strokeStyle = 'rgba(150,144,128,.6)'
    c.lineWidth = 6
    c.filter = 'blur(1.5px)'
    trace(c, edge, px, W, H)
    c.stroke()
    c.filter = 'none'
    // Grime washed down over brick and lip alike.
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 14; i++) {
      c.fillStyle = 'rgba(30,26,18,' + (.08 + r() * .14) + ')'
      c.fillRect(r() * W, r() * H * .6, 3 + r() * 18, H)
    }
    c.globalCompositeOperation = 'source-over'
  })
  const g = new T.Group()
  const face = new T.Mesh(new T.PlaneGeometry(W / px, H / px),
    new T.MeshStandardMaterial({ map, transparent: true, alphaTest: .05, roughness: .95, depthWrite: false }))
  face.position.z = .004
  g.add(face)
  // Flakes of the old render still lifting from the lower and side edges.
  const flake = new T.MeshStandardMaterial({ color: '#8e8c82', roughness: .97 })
  for (let i = 0; i < 7; i++) {
    const [x, y] = edge[Math.floor(edge.length * (.45 + r() * .6)) % edge.length]
    const size = .025 + r() * .04
    const shape = new T.Shape(ragged(r, size * 1.4, size, 7).map(([a, b]) => new T.Vector2(a, b)))
    const chip = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .007, bevelEnabled: false }), flake)
    chip.position.set(x, y, .006)
    chip.rotation.set((r() - .5) * .35, (r() - .5) * .35, r() * 6)
    g.add(chip)
  }
  return g
}

// A later patch in fresher cement, its edge feathered by a trowel.
export function cementPatch(wide: number, tall: number, seed: number, tone = '#929186') {
  const r = random(seed), edge = ragged(r, wide, tall, 22), px = 400
  const W = Math.ceil(wide * px * 1.3), H = Math.ceil(tall * px * 1.3)
  const map = canvasMap(W, H, c => {
    c.clearRect(0, 0, W, H)
    c.save()
    c.filter = 'blur(3px)'
    trace(c, edge, px, W, H)
    c.fillStyle = tone
    c.fill()
    c.restore()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = r() < .5 ? 'rgba(230,228,215,.1)' : 'rgba(30,30,24,.1)'
      c.lineWidth = 3 + r() * 14
      const x = r() * W, y = r() * H
      c.beginPath()
      c.arc(x, y, 30 + r() * 60, r() * 6, r() * 6 + .9)
      c.stroke()
    }
    for (let i = 0; i < W * H / 30; i++) {
      c.fillStyle = r() < .5 ? 'rgba(220,215,200,.2)' : 'rgba(20,18,14,.22)'
      c.fillRect(r() * W, r() * H, 2, 2)
    }
  })
  const face = new T.Mesh(new T.PlaneGeometry(W / px, H / px),
    new T.MeshStandardMaterial({ map, transparent: true, alphaTest: .02, roughness: .96, depthWrite: false }))
  face.position.z = .003
  const g = new T.Group()
  g.add(face)
  return g
}
