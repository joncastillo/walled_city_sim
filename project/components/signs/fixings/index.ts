// What an old sign collects: a moulded frame standing round its face, domed screws that hold it, rust weeping
// from each, grime settled along the foot and flakes knocked off the edges.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

export type Fixings = {
  // The face this goes on: its size and the depth of its picture. The face looks along +z.
  w: number, h: number, x?: number, y?: number, z: number,
  // Width of the moulding (none when 0) and its paint.
  frame?: number, tone?: string, seed?: number, glow?: number,
  // Where the screws sit, as fractions of the half width and half height.
  screws?: [number, number][],
}

export function signFixings(o: T.Object3D, { w, h, x = 0, y = 0, z, frame = .012, tone = '#3a3530', seed = 5, glow = 0, screws = [[-1, 1], [1, 1], [-1, -1], [1, -1]] }: Fixings) {
  const r = random(seed), g = new T.Group()
  g.position.set(x, y, z)
  o.add(g)
  const inset = Math.max(.012, frame * 1.6)
  const at = screws.map(([a, b]) => [a * (w / 2 - inset), b * (h / 2 - inset)])
  const scale = 512 / Math.max(w, h), W = Math.max(64, Math.round(w * scale)), H = Math.max(64, Math.round(h * scale))
  const wear = canvasMap(W, H, c => {
    for (const [sx, sy] of at) {
      const px = (sx / w + .5) * W, py = (.5 - sy / h) * H
      for (let i = 0; i < 7; i++) {
        const long = (.02 + r() * r() * .16) * scale, run = c.createLinearGradient(0, py, 0, py + long)
        run.addColorStop(0, `rgba(122,58,20,${.35 + r() * .45})`)
        run.addColorStop(1, 'rgba(122,58,20,0)')
        c.fillStyle = run
        c.fillRect(px + (r() - .5) * .012 * scale, py, 1 + r() * .004 * scale, long)
      }
      const halo = c.createRadialGradient(px, py, 0, px, py, .018 * scale)
      halo.addColorStop(0, 'rgba(96,46,18,.85)')
      halo.addColorStop(1, 'rgba(96,46,18,0)')
      c.fillStyle = halo
      c.fillRect(px - .02 * scale, py - .02 * scale, .04 * scale, .04 * scale)
    }
    // Chips through to rusty iron, thickest along the edges.
    for (let i = 0; i < 46; i++) {
      const along = r(), side = Math.floor(r() * 4), deep = r() * r() * .02 * scale
      const px = side < 2 ? along * W : side === 2 ? deep : W - deep, py = side >= 2 ? along * H : side === 0 ? deep : H - deep
      c.fillStyle = r() < .6 ? `rgba(84,44,22,${.5 + r() * .5})` : `rgba(30,22,16,${.4 + r() * .5})`
      c.beginPath()
      c.ellipse(px, py, 1 + r() * r() * .012 * scale, 1 + r() * r() * .009 * scale, r() * 3, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(52,38,22,${r() * .4})`
      c.fillRect(r() * W, H - r() * r() * H, 1 + r() * 3, 1 + r() * 3)
    }
    const foot = c.createLinearGradient(0, H, 0, H - .12 * scale)
    foot.addColorStop(0, 'rgba(40,28,16,.55)')
    foot.addColorStop(1, 'rgba(40,28,16,0)')
    c.fillStyle = foot
    c.fillRect(0, H - .12 * scale, W, .12 * scale)
  })
  const skin = new T.MeshStandardMaterial({ map: wear, transparent: true, depthWrite: false, roughness: .7, emissive: '#ffffff', emissiveMap: wear, emissiveIntensity: glow })
  const face = new T.Mesh(new T.PlaneGeometry(w, h), skin)
  face.position.z = .0008
  g.add(face)
  const add = (geometry: T.BufferGeometry, material: T.Material, px: number, py: number, pz: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(px, py, pz)
    g.add(mesh)
  }
  if (frame) {
    const paint = new T.MeshStandardMaterial({ color: tone, roughness: .5, metalness: .25 })
    const bar = (long: number) => new T.CylinderGeometry(frame / 2, frame / 2, long, 8)
    for (const side of [-1, 1]) {
      add(bar(h + frame), paint, side * (w / 2 + frame * .2), 0, frame * .12)
      add(bar(w + frame).rotateZ(Math.PI / 2), paint, 0, side * (h / 2 + frame * .2), frame * .12)
    }
  }
  const iron = new T.MeshStandardMaterial({ color: '#6a5646', roughness: .42, metalness: .75 })
  const slot = new T.MeshStandardMaterial({ color: '#1c130d', roughness: .9 })
  for (const [sx, sy] of at) {
    add(new T.SphereGeometry(.0062, 10, 6).scale(1, 1, .55), iron, sx, sy, .0012)
    const cut = new T.BoxGeometry(.009, .0016, .0012)
    cut.rotateZ(r() * 3)
    add(cut, slot, sx, sy, .0046)
  }
  return g
}
