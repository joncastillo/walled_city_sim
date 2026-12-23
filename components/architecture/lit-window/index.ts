import * as T from 'three'
import { box, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// An upper window with a lamp on behind it: a painted timber casement over a picture of the room,
// with a concrete hood. It faces -z and is centred on the origin, the wall face at z = 0.
// Its own light is in the picture, so it needs no lamp and costs the same by day or night.
type Variant = { glass: T.MeshBasicMaterial, frame: string }
const variants = new Map<number, Variant>()

function room(seed: number) {
  const r = random(seed * 431 + 7)
  return canvasMap(256, 288, c => {
    const wall = c.createRadialGradient(150, 70, 10, 140, 110, 250)
    wall.addColorStop(0, '#d9b878'); wall.addColorStop(.35, '#8d7249'); wall.addColorStop(1, '#2c241b')
    c.fillStyle = wall; c.fillRect(0, 0, 256, 288)
    // A shelf of tins and jars, and washing hung up indoors.
    c.fillStyle = '#2f251a'; c.fillRect(90, 150, 166, 7)
    for (let x = 98; x < 246; x += 14 + r() * 16) {
      const h = 12 + r() * 30
      c.fillStyle = ['#4a3a28', '#5c4a30', '#35402f', '#6b4a32'][Math.floor(r() * 4)]
      c.fillRect(x, 150 - h, 9 + r() * 9, h)
    }
    c.strokeStyle = '#2a2117'; c.lineWidth = 2
    c.beginPath(); c.moveTo(0, 44); c.quadraticCurveTo(128, 62, 256, 40); c.stroke()
    for (let i = 0; i < 3; i++) {
      const x = 96 + i * 46 + r() * 14, w = 24 + r() * 14, h = 40 + r() * 40
      c.fillStyle = ['rgba(196,190,170,.8)', 'rgba(70,86,96,.85)', 'rgba(128,66,52,.85)'][(i + seed) % 3]
      c.beginPath(); c.moveTo(x, 52); c.lineTo(x + w, 52); c.lineTo(x + w - 3, 52 + h); c.lineTo(x + 4, 56 + h); c.fill()
    }
    // The curtain is drawn part way, in soft folds that the lamp comes through.
    const reach = 64 + r() * 60, left = seed % 2 === 0
    const cloth = ['#9a5a3c', '#6f7a5e', '#a08a58'][seed % 3]
    for (let x = 0; x < reach; x += 2) {
      const at = left ? x : 254 - x
      c.fillStyle = cloth; c.fillRect(at, 0, 2, 288)
      c.fillStyle = 'rgba(20,12,6,' + (.28 + .26 * Math.sin(x * .33 + seed)).toFixed(3) + ')'; c.fillRect(at, 0, 2, 288)
    }
    // Dust and drips on the glass.
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(190,180,160,' + (.03 + r() * .08) + ')'; c.fillRect(r() * 256, r() * 288, 1 + r() * 2, 4 + r() * 30) }
    const sill = c.createLinearGradient(0, 210, 0, 288)
    sill.addColorStop(0, 'rgba(12,9,6,0)'); sill.addColorStop(1, 'rgba(12,9,6,.6)')
    c.fillStyle = sill; c.fillRect(0, 210, 256, 78)
  })
}

export function litWindow(width = 1.03, height = 1.15, seed = 0) {
  const kind = seed % 3
  if (!variants.has(kind)) variants.set(kind, {
    glass: new T.MeshBasicMaterial({ map: room(kind), color: '#b4ab98' }),
    frame: ['#4d5a4c', '#6a4936', '#8a8676'][kind],
  })
  const { glass, frame } = variants.get(kind)!
  const g = new T.Group()
  const pane = new T.Mesh(new T.PlaneGeometry(width - .06, height - .06), glass)
  pane.rotation.y = Math.PI
  pane.position.z = -.012
  g.add(pane)
  const w = width / 2, h = height / 2
  for (const x of [-w + .03, 0, w - .03]) box(g, [x, 0, -.026], [x ? .06 : .045, height, .032], frame)
  for (const y of [-h + .03, h * .42, h - .03]) box(g, [0, y, -.028], [width, y === h * .42 ? .036 : .06, .032], frame)
  box(g, [0, h + .045, -.07], [width + .16, .055, .14], '#807d70')
  return g
}
