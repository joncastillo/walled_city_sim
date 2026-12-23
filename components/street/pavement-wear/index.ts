import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A busy pavement's marks, laid just above the slabs: trodden gum, spills, the dark line where the
// shop wash water sits, and cast utility covers.
type Decals = { marks: T.Texture, edge: T.Texture, cover: T.Material }
let shared: Decals | undefined

function pictures(): Decals {
  if (shared) return shared
  const marks = canvasMap(1024, 1024, c => {
    const r = random(2203)
    c.clearRect(0, 0, 1024, 1024)
    // Keep each blot inside the tile so the repeat has no cut edges.
    for (let i = 0; i < 34; i++) {
      const size = 30 + r() * 110, x = size + r() * (1024 - size * 2), y = size + r() * (1024 - size * 2)
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, 'rgba(52,44,30,' + (.2 + r() * .34) + ')')
      blot.addColorStop(1, 'rgba(52,44,30,0)')
      c.fillStyle = blot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .93 ? 'rgba(34,32,28,' + (.35 + r() * .5) + ')' : 'rgba(196,190,178,.4)'
      c.beginPath()
      c.ellipse(8 + r() * 1008, 8 + r() * 1008, 2 + r() * 6, 2 + r() * 5, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = 'rgba(70,60,42,' + r() * .45 + ')'
      c.fillRect(r() * 1024, r() * 1024, 1 + r() * 4, 1 + r() * 3)
    }
  })
  const edge = canvasMap(512, 128, c => {
    const r = random(2204)
    const fade = c.createLinearGradient(0, 0, 0, 128)
    fade.addColorStop(0, 'rgba(32,28,18,0)')
    fade.addColorStop(1, 'rgba(32,28,18,.6)')
    c.fillStyle = fade
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = 'rgba(30,26,16,' + r() * .5 + ')'
      c.fillRect(r() * 512, 128 - r() ** 2 * 100, 2 + r() * 9, 1 + r() * 4)
    }
  })
  edge.wrapT = T.ClampToEdgeWrapping
  const iron = canvasMap(256, 256, c => {
    c.fillStyle = '#4d473d'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#27241f'
    c.lineWidth = 14
    c.strokeRect(7, 7, 242, 242)
    c.fillStyle = '#726a5b'
    for (let x = 28; x < 232; x += 26) for (let y = 28; y < 232; y += 26) c.fillRect(x, y, (x + y) % 52 ? 18 : 7, (x + y) % 52 ? 7 : 18)
    c.fillStyle = '#17150f'
    c.fillRect(40, 122, 30, 10)
    c.fillRect(186, 122, 30, 10)
  })
  return shared = { marks, edge, cover: new T.MeshStandardMaterial({ map: iron, roughness: .6, metalness: .3 }) }
}

function sheet(map: T.Texture, width: number, depth: number, repeatU: number, repeatV: number) {
  const geometry = new T.PlaneGeometry(width, depth), uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * repeatU, uv.getY(i) * repeatV)
  const material = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  const mesh = new T.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

// Covers x from `west` to `east` and z from `near` to `far` (near < far). `shopSide` is the z edge
// against the buildings, which collects the dirt. The group's origin is the slab surface.
export function pavementWear(west: number, east: number, near: number, far: number, shopSide: number, seed: number) {
  const { marks, edge, cover } = pictures(), r = random(2300 + seed), g = new T.Group()
  const width = east - west, depth = far - near, x = (west + east) / 2
  const spots = sheet(marks, width, depth, width / 3.4, depth / 3.4)
  spots.position.set(x, .002, (near + far) / 2)
  const grime = sheet(edge, width, .55, width / 2.6, 1)
  // The texture's dark edge is at local -Y, which lies toward +Z once the plane is flat.
  if (shopSide === near) grime.rotation.z = Math.PI
  grime.position.set(x, .0035, shopSide === near ? near + .275 : far - .275)
  g.add(spots, grime)
  for (let at = west + 3 + r() * 3; at < east - 1; at += 5 + r() * 5) {
    const size = .34 + r() * .26
    const lid = new T.Mesh(new T.PlaneGeometry(size * (r() < .4 ? 1.7 : 1), size), cover)
    lid.rotation.x = -Math.PI / 2
    lid.position.set(at, .005, near + .4 + r() * Math.max(0, depth - .8))
    g.add(lid)
  }
  return g
}
