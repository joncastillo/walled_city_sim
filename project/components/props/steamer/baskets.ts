import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Single bamboo steamer baskets and their woven lids, to stack on any pot. Metres, origin at the underside.
let wall: T.MeshStandardMaterial | undefined, hoop: T.MeshStandardMaterial | undefined, weave: T.MeshStandardMaterial | undefined

function materials() {
  if (wall) return
  wall = new T.MeshStandardMaterial({ roughness: .82, side: T.DoubleSide, map: canvasMap(512, 64, c => {
    const r = random(881)
    c.fillStyle = '#b39055'; c.fillRect(0, 0, 512, 64)
    // Upright grain of the bent splint, browned by years of steam toward the foot.
    for (let i = 0; i < 700; i++) { c.fillStyle = r() < .55 ? 'rgba(74,48,18,.22)' : 'rgba(236,208,150,.24)'; c.fillRect(r() * 512, r() * 64, 1, 4 + r() * 22) }
    const damp = c.createLinearGradient(0, 0, 0, 64)
    damp.addColorStop(0, 'rgba(80,50,20,0)'); damp.addColorStop(1, 'rgba(66,40,14,.62)')
    c.fillStyle = damp; c.fillRect(0, 0, 512, 64)
    // The lap of the splint, stitched with split rattan.
    c.fillStyle = 'rgba(45,28,10,.6)'; c.fillRect(120, 0, 2, 64)
    c.fillStyle = '#d8bc80'; for (let y = 8; y < 60; y += 11) c.fillRect(108, y, 24, 4)
  }) })
  hoop = new T.MeshStandardMaterial({ color: '#8d6b37', roughness: .7 })
  weave = new T.MeshStandardMaterial({ roughness: .85, map: canvasMap(256, 256, c => {
    const r = random(882), s = 16
    c.fillStyle = '#7d5d2e'; c.fillRect(0, 0, 256, 256)
    // Twill: split strips passing over two and under two.
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const over = (i + j) % 4 < 2, light = 150 + Math.floor(r() * 44)
      c.fillStyle = 'rgb(' + light + ',' + Math.floor(light * .76) + ',' + Math.floor(light * .43) + ')'
      if (over) c.fillRect(i * s + 2, j * s, s - 4, s)
      else c.fillRect(i * s, j * s + 2, s, s - 4)
    }
    const steam = c.createRadialGradient(128, 128, 10, 128, 128, 128)
    steam.addColorStop(0, 'rgba(70,42,14,.5)'); steam.addColorStop(1, 'rgba(70,42,14,0)')
    c.fillStyle = steam; c.fillRect(0, 0, 256, 256)
  }) })
}

const ring = (g: T.Object3D, radius: number, thick: number, y: number) => {
  const m = new T.Mesh(new T.TorusGeometry(radius, thick, 6, 36), hoop!)
  m.rotation.x = Math.PI / 2
  m.position.y = y
  g.add(m)
}

export function basket(radius = .3, height = .11, turn = 0) {
  materials()
  const g = new T.Group()
  const side = new T.Mesh(new T.CylinderGeometry(radius, radius, height - .012, 36, 1, true), wall!)
  side.position.y = height / 2
  g.add(side)
  ring(g, radius + .002, .0085, .012)
  ring(g, radius + .003, .0095, height - .012)
  g.rotation.y = turn
  return g
}

export function basketLid(radius = .3) {
  materials()
  const g = new T.Group()
  const profile = [[radius, 0], [radius, .034], [radius - .02, .04], [radius * .72, .066], [radius * .38, .086], [0, .093]]
  const dome = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 36)
  // Lay the weave flat over the dome from above, not wound round the axis.
  const p = dome.attributes.position, uv = dome.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (radius * 2), .5 + p.getZ(i) / (radius * 2))
  g.add(new T.Mesh(dome, weave!))
  ring(g, radius + .002, .009, .006)
  ring(g, radius - .004, .007, .036)
  ring(g, radius * .56, .0045, .075)
  const loop = new T.Mesh(new T.TorusGeometry(.045, .007, 6, 16, Math.PI), hoop!)
  loop.position.y = .088
  g.add(loop)
  return g
}
