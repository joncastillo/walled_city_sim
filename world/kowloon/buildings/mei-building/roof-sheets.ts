// The screen's corrugated sheets with their rust, the nails that hold them and the passage's patched screed.
import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import type { Placed } from './layout'

function add(g: T.Object3D, geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, finish)
  mesh.position.set(x, y, z)
  mesh.userData.excludeFromBake = true
  mesh.receiveShadow = mesh.castShadow = true
  g.add(mesh)
  return mesh
}

// Galvanised zinc gone dull, with orange rust bleeding down from each nail line and eating up from the floor.
function zinc(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 1024, c => {
    c.fillStyle = ['#7f8a84', '#77776b', '#848d8b'][seed % 3]
    c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = r() < .5 ? '#c9d2cc14' : '#1c201c1c'
      c.beginPath(); c.ellipse(r() * 256, r() * 1024, 3 + r() * 26, 4 + r() * 60, 0, 0, 7); c.fill()
    }
    const foot = c.createLinearGradient(0, 1024, 0, 760)
    foot.addColorStop(0, '#5a2a0cf0'); foot.addColorStop(.45, '#8a4a1a90'); foot.addColorStop(1, '#8a4a1a00')
    c.fillStyle = foot
    c.fillRect(0, 760, 256, 264)
    for (const at of [70, 520, 945]) for (let x = 14; x < 256; x += 39) {
      const long = 30 + r() ** 2 * 300, run = c.createLinearGradient(0, at, 0, at + long)
      run.addColorStop(0, '#76350fcc'); run.addColorStop(1, '#76350f00')
      c.fillStyle = run
      c.fillRect(x + r() * 6 - 3, at, 3 + r() * 7, long)
    }
    for (let i = 0; i < (seed % 3 === 1 ? 2400 : 800); i++) {
      c.fillStyle = r() < .6 ? '#6b2f0caa' : '#b0682e88'
      c.beginPath(); c.arc(r() * 256, 1024 - r() ** (seed % 3 === 1 ? 1 : 2.4) * 1024, .5 + r() * r() * 3, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .6, metalness: .35, side: T.DoubleSide })
}

// One sheet from west to east, its ridges upright and its foot bent where it has been kicked.
export function corrugated(g: T.Object3D, west: number, east: number, y: number, z: number, seed: number) {
  const wide = east - west + .03, tall = 2.5, r = random(seed + 40)
  const shape = new T.PlaneGeometry(wide, tall, Math.round(wide / .0095), 24), at = shape.attributes.position
  const kick = (r() - .5) * wide * .6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), up = at.getY(i) + tall / 2
    const dent = Math.exp(-(((x - kick) / .11) ** 2) - ((up - .28) / .16) ** 2) * .016
    at.setZ(i, Math.sin(x / .076 * Math.PI * 2) * .0085 - dent)
  }
  shape.computeVertexNormals()
  add(g, shape, zinc(seed + 1), (west + east) / 2, y + tall / 2, z)
}

// Dome-headed roofing nails through every other ridge, and the bolts in the rails.
export function fixings(g: T.Object3D, start: number, bay: number, y: number, z: number) {
  const iron = new T.MeshStandardMaterial({ color: '#4a3426', roughness: .55, metalness: .6 })
  const cap = new T.SphereGeometry(.0085, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2)
  const bolt = new T.CylinderGeometry(.011, .011, .008, 6).rotateX(Math.PI / 2)
  for (let i = 0; i < 3; i++) {
    const west = start + .09 + bay * i
    for (const h of [.19, 1.27, 2.12]) {
      for (let x = west + .03; x < west + bay - .11; x += .152) add(g, cap, iron, x, y + h + .052, z - .028)
      for (const x of [west - .045, west + bay - .045]) add(g, bolt, iron, x, y + h, z - .103)
    }
  }
}

// The floor was screeded in two goes and patched since: a float-marked skin over the slab.
export function screed(g: T.Object3D, landing: Placed, y: number) {
  const { x, z } = landing, wide = landing.room.width, deep = landing.room.depth, r = random(77)
  const w = Math.round(wide * 260), h = Math.round(deep * 260)
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#6d665a'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = r() < .5 ? '#a9a49420' : '#211d1730'
      c.lineWidth = 4 + r() * 16
      c.beginPath(); c.arc(r() * w, r() * h, 20 + r() * 70, r() * 6, r() * 6 + 1.2); c.stroke()
    }
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = r() < .6 ? '#17130e80' : '#c4bca855'
      c.fillRect(r() * w, r() * h, 1 + r() * r() * 4, 1 + r() * 2)
    }
    // Two newer patches, paler, with a ridge of dirt round each.
    for (const [px, py, rx, ry] of [[w * .28, h * .55, 62, 40], [w * .71, h * .34, 46, 52]]) {
      const path = new Path2D()
      for (let i = 0; i <= 30; i++) {
        const a = i / 30 * Math.PI * 2, k = .8 + r() * .35
        path.lineTo(px + Math.cos(a) * rx * k, py + Math.sin(a) * ry * k)
      }
      c.fillStyle = '#857e6e70'
      c.fill(path)
      c.strokeStyle = '#2a241c70'
      c.lineWidth = 2
      c.stroke(path)
      c.save()
      c.clip(path)
      for (let i = 0; i < 260; i++) {
        c.fillStyle = r() < .5 ? '#19140d80' : '#bdb5a060'
        c.fillRect(px + (r() - .5) * rx * 2.3, py + (r() - .5) * ry * 2.3, 1 + r() * 3, 1 + r() * 2)
      }
      c.restore()
    }
    // Feet polish the middle; muck banks along the walls.
    for (const [edge, in_] of [[0, 46], [h, h - 46]]) {
      const bank = c.createLinearGradient(0, edge, 0, in_)
      bank.addColorStop(0, '#0f0b07d0'); bank.addColorStop(1, '#0f0b0700')
      c.fillStyle = bank
      c.fillRect(0, Math.min(edge, in_), w, 46)
    }
    c.strokeStyle = '#14100bb0'
    c.lineWidth = 1.5
    for (const [px, py] of [[w * .12, 0], [w * .55, h], [w * .86, 0]]) {
      let cx = px, cy = py
      c.beginPath(); c.moveTo(cx, cy)
      for (let i = 0; i < 16; i++) { cx += (r() - .5) * 26; cy += (py ? -1 : 1) * r() * 11; c.lineTo(cx, cy) }
      c.stroke()
    }
  })
  const finish = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.8, roughness: .82 })
  add(g, new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), finish, x + wide / 2, y + .003, z + deep / 2)
  // Grit and lumps of dropped mortar against the brick.
  const lump = painted('barecement', '#8a8478', .4)
  for (let i = 0; i < 46; i++) {
    const at = x + r() * 1.6, size = .006 + r() ** 3 * .022
    add(g, new T.IcosahedronGeometry(size, 0).scale(1, .55, 1), lump, at, y + .003 + size * .3, z + .035 + r() ** 2 * .09)
  }
  // A basin would be in the way: a rag is stuffed where the sheet meets the floor.
  rod(g, [x + wide - .34, y + .025, z + deep - .14], [x + wide - .1, y + .02, z + deep - .12], .022, '#6a5a48', 7)
}
