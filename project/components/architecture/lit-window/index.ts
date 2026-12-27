import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// An upper window with a lamp on behind it: a painted timber casement over a picture of the room,
// with a concrete hood. It faces -z and is centred on the origin, the wall face at z = 0.
// Its own light is in the picture, so it needs no lamp and costs the same by day or night.
type Variant = { glass: T.MeshBasicMaterial, frame: string }
const variants = new Map<number, Variant>()
let spill: T.MeshBasicMaterial | undefined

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
    // The lamp itself: a bare bulb on its flex and brass holder, with its bloom on the plaster.
    const bx = 148 + (seed % 3 - 1) * 30
    c.strokeStyle = '#1c140c'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx + 2, 62); c.stroke()
    c.fillStyle = '#8a6a34'; c.fillRect(bx - 4, 60, 12, 11)
    const bloom = c.createRadialGradient(bx + 2, 80, 2, bx + 2, 80, 52)
    bloom.addColorStop(0, 'rgba(255,250,225,1)'); bloom.addColorStop(.18, 'rgba(255,224,150,.85)'); bloom.addColorStop(1, 'rgba(255,200,110,0)')
    c.fillStyle = bloom; c.fillRect(bx - 50, 28, 104, 104)
    c.fillStyle = '#fffbe6'; c.beginPath(); c.ellipse(bx + 2, 80, 7, 10, 0, 0, 7); c.fill()
    // A tear-off calendar, a flask and the shoulder of a cupboard give the room its depth.
    c.fillStyle = '#d8d0b8'; c.fillRect(204, 82, 30, 40); c.fillStyle = '#9a2a1e'; c.fillRect(204, 82, 30, 11); c.font = 'bold 20px serif'; c.textAlign = 'center'; c.fillText(String(3 + seed * 7 % 26), 219, 115)
    c.fillStyle = '#241a10'; c.fillRect(0, 196, 96, 92); c.fillStyle = 'rgba(255,214,140,.3)'; c.fillRect(0, 196, 96, 3); c.fillRect(46, 204, 2, 84)
    c.fillStyle = '#7a3428'; c.fillRect(58, 160, 20, 36); c.fillStyle = '#b9b2a0'; c.fillRect(61, 154, 14, 7)
    const sill = c.createLinearGradient(0, 210, 0, 288)
    sill.addColorStop(0, 'rgba(12,9,6,0)'); sill.addColorStop(1, 'rgba(12,9,6,.6)')
    c.fillStyle = sill; c.fillRect(0, 210, 256, 78)
  })
}

export function litWindow(width = 1.03, height = 1.15, seed = 0) {
  const kind = seed % 3
  if (!variants.has(kind)) variants.set(kind, {
    glass: new T.MeshBasicMaterial({ map: room(kind), color: '#bcb29c' }),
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
  // Rendered reveals either side, so the casement sits in the wall and not on it.
  for (const s of [-1, 1]) box(g, [s * (w + .045), 0, -.038], [.09, height + .04, .076], '#8b867a')
  // Lamplight spills over the reveals and the wall round the opening.
  spill ||= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 128, c => {
    const f = c.createRadialGradient(64, 60, 8, 64, 64, 64)
    f.addColorStop(0, 'rgba(70,46,20,.2)'); f.addColorStop(.45, 'rgba(130,88,40,.6)'); f.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = f; c.fillRect(0, 0, 128, 128)
  }) })
  const halo = new T.Mesh(new T.PlaneGeometry(width * 2.1, height * 2), spill)
  halo.rotation.y = Math.PI
  halo.position.set(0, -.08, -.079)
  g.add(halo)
  return g
}
