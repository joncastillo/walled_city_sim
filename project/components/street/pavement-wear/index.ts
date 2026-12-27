import * as T from 'three'
import { random } from '../../../../engine/objects'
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
    for (let i = 0; i < 130; i++) {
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
// against the buildings, which collects the dirt. The group's origin is the slab surface. Covers are set only east of
// `coversFrom`: west of it the caller lays its own (components/street/road-wear).
export function pavementWear(west: number, east: number, near: number, far: number, shopSide: number, seed: number, coversFrom = west) {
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
    if (at >= coversFrom) g.add(lid)
  }
  details(g, west, east, near, far, shopSide, random(2400 + seed))
  return g
}

// Things that stand or shine on the slabs: rain left in the low ones, cigarette ends and bottle caps, and
// weeds that have found the joint against the buildings.
let small: { wet: T.Material, butt: T.Material, cork: T.Material, cap: T.Material, weed: T.Material } | undefined
function details(g: T.Group, west: number, east: number, near: number, far: number, shopSide: number, r: () => number) {
  if (!small) {
    const blot = canvasMap(128, 128, c => {
      const q = random(2401)
      for (let i = 0; i < 14; i++) {
        const x = 40 + q() * 48, y = 40 + q() * 48, size = 14 + q() * 24, f = c.createRadialGradient(x, y, size * .5, x, y, size)
        f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = f; c.fillRect(x - size, y - size, size * 2, size * 2)
      }
    })
    small = {
      wet: new T.MeshStandardMaterial({ color: '#3c3f40', alphaMap: blot, transparent: true, opacity: .62, depthWrite: false, roughness: .06, metalness: .5, polygonOffset: true, polygonOffsetFactor: -2 }),
      butt: new T.MeshStandardMaterial({ color: '#e4ddca', roughness: .9 }),
      cork: new T.MeshStandardMaterial({ color: '#b07a3c', roughness: .9 }),
      cap: new T.MeshStandardMaterial({ color: '#a8a49a', roughness: .3, metalness: .8 }),
      weed: new T.MeshStandardMaterial({ color: '#56713a', roughness: .8, side: T.DoubleSide }),
    }
  }
  const depth = far - near, width = east - west
  for (let i = 0; i < width / 2.6; i++) {
    const pool = new T.Mesh(new T.PlaneGeometry(.35 + r() * .9, .2 + r() * .45), small.wet)
    pool.rotation.set(-Math.PI / 2, 0, r() * .6 - .3)
    pool.position.set(west + r() * width, .006 + r() * .0004, near + .25 + r() * Math.max(0, depth - .5))
    g.add(pool)
  }
  const paper = new T.CylinderGeometry(.0042, .0042, .028, 6), tip = new T.CylinderGeometry(.0044, .0044, .012, 6)
  const crown = new T.CylinderGeometry(.013, .0145, .005, 12)
  for (let i = 0; i < width * 3; i++) {
    // Most are swept toward the edges.
    const x = west + r() * width, side = r() < .5 ? near : far, z = side + (side === near ? 1 : -1) * (.03 + r() * r() * (depth - .1))
    if (i % 7 === 0) { const c = new T.Mesh(crown, small.cap); c.position.set(x, .0045, z); g.add(c); continue }
    const turn = r() * 6.3
    for (const [geo, mat, off] of [[paper, small.butt, 0], [tip, small.cork, .02]] as const) {
      const m = new T.Mesh(geo, mat)
      m.position.set(x + Math.cos(turn) * off, .006, z - Math.sin(turn) * off)
      m.rotation.set(0, turn, Math.PI / 2)
      g.add(m)
    }
  }
  const blade = new T.ConeGeometry(.007, .075, 4)
  blade.translate(0, .037, 0)
  const wall = shopSide === near ? near : far, inward = shopSide === near ? 1 : -1
  for (let x = west + r() * 2; x < east; x += .7 + r() * 2.6) for (let k = 0, n = 6 + r() * 14; k < n; k++) {
    const m = new T.Mesh(blade, small.weed)
    m.position.set(x + (r() - .5) * .16, 0, wall + inward * (.02 + r() * .05))
    m.rotation.set((r() - .5) * 1.1, r() * 3, (r() - .5) * 1.1)
    m.scale.setScalar(.45 + r() * .9)
    g.add(m)
  }
}
