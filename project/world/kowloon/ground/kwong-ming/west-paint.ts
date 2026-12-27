import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The wall paint round the doorway of the west recess, after moma96. Each face is painted to its size in metres.
const density = 360

function face(width: number, height: number, glow: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const w = Math.round(width * density), h = Math.round(height * density)
  const map = canvasMap(w, h, c => paint(c, w, h))
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: 1.2, roughness: .9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow }))
}

function mottle(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, count: number, colour: string, size: number) {
  c.fillStyle = colour
  for (let i = 0; i < count; i++) {
    c.beginPath(); c.ellipse(r() * w, r() * h, .6 + r() * r() * size, .6 + r() * r() * size * 1.6, r() * 3, 0, 7); c.fill()
  }
}

// Clusters of black mould specks, thickest low down where hands and splashes reach. Each cluster has a soft stain
// under it, and its specks are ragged and thin out from the middle.
function speckle(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, clusters: number) {
  for (let i = 0; i < clusters; i++) {
    const x = r() * w, y = h * (i % 3 ? 1 - r() * r() : r()), spread = 6 + r() * 30
    const stain = c.createRadialGradient(x, y, 0, x, y, spread * 1.5)
    stain.addColorStop(0, 'rgba(52,44,32,.22)'); stain.addColorStop(1, 'rgba(52,44,32,0)')
    c.fillStyle = stain; c.fillRect(x - spread * 1.5, y - spread * 1.5, spread * 3, spread * 3)
    for (let k = 0; k < 60; k++) {
      const a = r() * Math.PI * 2, d = r() * r() * spread * 1.7, size = .4 + r() * r() * r() * 3.2
      c.fillStyle = `rgba(24,20,18,${.3 + r() * .6})`
      c.beginPath()
      for (let n = 0; n < 6; n++) {
        const t = n / 6 * Math.PI * 2, far = size * (.4 + r())
        c.lineTo(x + Math.cos(a) * d + Math.cos(t) * far, y + Math.sin(a) * d * 1.3 + Math.sin(t) * far)
      }
      c.fill()
    }
  }
}

// A flake of lost paint: grey cement in the hole, a shadow under its top lip and a lit edge at its foot.
function flake(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, size: number, base: string) {
  const edge = Array.from({ length: 14 }, (_, k) => {
    const a = k / 14 * Math.PI * 2, d = size * (.45 + r() * .65)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5]
  })
  for (const [dx, dy, colour] of [[0, 2.5, 'rgba(232,224,200,.8)'], [0, -2.5, 'rgba(28,24,20,.85)'], [0, 0, base]] as const) {
    c.fillStyle = colour; c.beginPath(); edge.forEach(([u, v]) => c.lineTo(u + dx, v + dy)); c.fill()
  }
}

function runs(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h * .8, long = 40 + r() * 300
    const g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, 'rgba(40,30,20,0)'); g.addColorStop(.25, 'rgba(40,30,20,.34)'); g.addColorStop(1, 'rgba(40,30,20,0)')
    c.fillStyle = g; c.fillRect(x, y, 1.5 + r() * 7, long)
  }
}

function foot(c: CanvasRenderingContext2D, w: number, h: number, reach: number) {
  const g = c.createLinearGradient(0, h - reach * density, 0, h)
  g.addColorStop(0, 'rgba(24,18,12,0)'); g.addColorStop(1, 'rgba(18,14,10,.86)')
  c.fillStyle = g; c.fillRect(0, 0, w, h)
}

// Dirty cream paint over concrete, heavy black speckled grime, flaking.
export function creamPillar(width: number, height: number) {
  return face(width, height, .07, (c, w, h) => {
    const r = random(961)
    c.fillStyle = '#aaa187'; c.fillRect(0, 0, w, h)
    mottle(c, r, w, h, 420, 'rgba(208,200,174,.24)', 30)
    mottle(c, r, w, h, 360, 'rgba(88,76,56,.2)', 34)
    runs(c, r, w, h, 60)
    for (let i = 0; i < 22; i++) flake(c, r, i % 2 ? r() * w : (i % 4 ? 6 : w - 8), h * r(), 6 + r() * r() * 30, i % 3 ? '#6d6a60' : '#545048')
    speckle(c, r, w, h, 170)
    mottle(c, r, w, h, 1500, 'rgba(30,24,20,.4)', 2.4)
    foot(c, w, h, .75)
  })
}

// Grey-green stained plaster behind the cables.
export function greenStrip(width: number, height: number) {
  return face(width, height, .06, (c, w, h) => {
    const r = random(523)
    c.fillStyle = '#7d8679'; c.fillRect(0, 0, w, h)
    mottle(c, r, w, h, 300, 'rgba(174,180,160,.22)', 22)
    mottle(c, r, w, h, 260, 'rgba(48,52,40,.26)', 30)
    runs(c, r, w, h, 70)
    for (let i = 0; i < 9; i++) flake(c, r, r() * w, r() * h, 6 + r() * 20, '#57554b')
    speckle(c, r, w, h, 60)
    foot(c, w, h, .9)
  })
}

// Rough white render over the door, lit hard by the tube and dirty towards the edges. `at` is the tube's place as
// shares of the face, from the left and the top.
export function litRender(width: number, height: number, at: [number, number]) {
  const mesh = face(width, height, 0, (c, w, h) => {
    const r = random(718)
    c.fillStyle = '#c9c7ba'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, s = 1 + r() * r() * 6
      c.fillStyle = 'rgba(70,66,54,.3)'; c.beginPath(); c.ellipse(x, y + s * .6, s, s * .6, 0, 0, 7); c.fill()
      c.fillStyle = 'rgba(244,242,230,.55)'; c.beginPath(); c.ellipse(x, y - s * .2, s, s * .65, 0, 0, 7); c.fill()
    }
    runs(c, r, w, h, 22)
    speckle(c, r, w, h, 24)
  })
  // The tube's own wash, as a second picture used only for what the wall gives out.
  const w = Math.round(width * 128), h = Math.round(height * 128)
  const wash = canvasMap(w, h, c => {
    c.fillStyle = '#111316'; c.fillRect(0, 0, w, h)
    const g = c.createRadialGradient(at[0] * w, at[1] * h, 2, at[0] * w, at[1] * h, w * .62)
    g.addColorStop(0, '#e9f0f4'); g.addColorStop(.3, '#848a8c'); g.addColorStop(1, 'rgba(20,22,24,0)')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
  })
  const skin = mesh.material as T.MeshStandardMaterial
  skin.emissiveMap = wash
  skin.emissiveIntensity = .5
  return mesh
}
