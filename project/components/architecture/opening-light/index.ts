import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Painted depth and soft light for an opening, costing one flat sheet each and no lamp.

/** A dim room seen through bars: dark at the head and jambs, a paler patch of light, faint shapes. It is lit
 *  by the scene like any painted surface, so it gives off nothing of its own. */
export function roomGlow(o: T.Object3D, w: number, h: number, { x = 0, y = 0, z = .008, seed = 3, tone = [150, 112, 68], lampAt = [.62, .34], floor = 0 } = {}) {
  const r = random(seed)
  const map = canvasMap(128, 256, c => {
    const rgb = (k: number, a: number) => 'rgba(' + tone.map(v => v * k | 0).join(',') + ',' + a + ')'
    c.fillStyle = '#070607'; c.fillRect(0, 0, 128, 256)
    const lamp = c.createRadialGradient(lampAt[0] * 128, lampAt[1] * 256, 3, lampAt[0] * 128, lampAt[1] * 256, 120)
    lamp.addColorStop(0, rgb(.85, .85)); lamp.addColorStop(.35, rgb(.55, .65)); lamp.addColorStop(1, rgb(.1, 0))
    c.fillStyle = lamp; c.fillRect(0, 0, 128, 256)
    c.filter = 'blur(3px)'
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(8,6,6,' + (.3 + r() * .5) + ')'; c.fillRect(r() * 128, 90 + r() * 160, 8 + r() * 34, 14 + r() * 70) }
    if (floor) { const g = c.createLinearGradient(0, 160, 0, 256); g.addColorStop(0, rgb(.4, 0)); g.addColorStop(1, rgb(floor, .85)); c.fillStyle = g; c.fillRect(0, 160, 128, 96) }
    // a shelf, hung cloth and a near sill, so the light has something to stand behind
    c.filter = 'blur(1.5px)'
    c.fillStyle = 'rgba(6,4,4,.75)'
    c.fillRect(0, 118 + r() * 24, 128, 4)
    for (let i = 0; i < 5; i++) { const x = 6 + r() * 112; c.fillRect(x, 96 + r() * 20, 6 + r() * 9, 22 + r() * 14) }
    for (let i = 0; i < 3; i++) { const x = r() * 110, y = r() * 60; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12 + r() * 16, y + 6); c.lineTo(x + 8 + r() * 14, y + 60 + r() * 60); c.lineTo(x - 2, y + 50 + r() * 50); c.fill() }
    c.filter = 'none'
    // the shadow of the head and the near jamb falling into the room
    const top = c.createLinearGradient(0, 0, 0, 80); top.addColorStop(0, 'rgba(0,0,0,.92)'); top.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = top; c.fillRect(0, 0, 128, 80)
    const side = c.createLinearGradient(0, 0, 36, 0); side.addColorStop(0, 'rgba(0,0,0,.85)'); side.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = side; c.fillRect(0, 0, 36, 256)
  })
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 1 }))
  m.position.set(x, y, z)
  o.add(m)
  return m
}

/** The soft shadow a proud surround throws on its wall, heavier below the sill. */
export function wallShade(o: T.Object3D, w: number, h: number, { x = 0, y = 0, z = .003, strength = .75 } = {}) {
  const W = w + .36, H = h + .56
  const map = canvasMap(128, 256, c => {
    c.clearRect(0, 0, 128, 256)
    const px = 128 / W, py = 256 / H
    c.filter = 'blur(9px)'
    c.fillStyle = 'rgba(0,0,0,' + strength + ')'
    c.fillRect(.15 * px, .15 * py, (w + .08) * px, (h + .2) * py)
    c.filter = 'none'
  })
  const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  m.position.set(x, y - .08, z)
  o.add(m)
}

/** Broken render and stone standing round an opening, in the given finish. */
export function brokenEdge(o: T.Object3D, w: number, h: number, finish: T.Material, { seed = 9, count = 90, proud = .06 } = {}) {
  const r = random(seed), lump = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < count; i++) {
    const side = i % 4, t = r() - .5, off = r() * r() * .05
    const m = new T.Mesh(lump, finish)
    m.position.set(side < 2 ? (side ? 1 : -1) * (w / 2 + off) : t * w, side < 2 ? t * h : (side === 2 ? 1 : -1) * (h / 2 + off), proud * (.3 + r() * .7))
    m.scale.set(.012 + r() * .032, .015 + r() * .045, .008 + r() * .018)
    m.rotation.set(r() * 3, r() * 3, r() * 3)
    o.add(m)
  }
}
