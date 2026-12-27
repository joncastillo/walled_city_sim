import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// What shows through the broken lights: a faded cloth hung on a cord just inside, pushed to one side, so a hole
// opens on folds and shadow and not on a flat black shape. Inferred; no source records what hung inside.
// It fills from x0 to x1 below 'top', its folds staying between z - .007 and z + .007.
export function innerCurtain(o: T.Object3D, x0: number, x1: number, top: number, long: number, z: number, cord: T.Material, r: () => number) {
  const w = x1 - x0, g = new T.PlaneGeometry(w, long, 48, 30), p = g.attributes.position, phase = r() * 6
  const hem = Array.from({ length: 49 }, (_, i) => Math.sin(i * .37 + phase) * .006 + r() * .007)
  // Where the folds stand, for the shape and for the shading painted into them.
  const foldAt = (u: number, down: number) => Math.sin(u * 31 + phase + Math.sin(down * 3 + u * 4) * .9)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + .5, down = .5 - p.getY(i) / long, col = Math.round(u * 48)
    // Drawn back towards the foot of its inner edge.
    const x = x0 + u * w * (1 - Math.sin(Math.min(1, down * 1.3) * Math.PI / 2) ** 3 * .5 * u)
    // Scooped between the loops it hangs from.
    const scoop = Math.sin(u * Math.PI * 5) ** 2 * .014 * Math.max(0, 1 - down * 4)
    p.setXYZ(i, x, top - down * long - scoop - (down > .99 ? hem[col] : 0), z + foldAt(u, down) * .0072 * (.5 + down * .5))
  }
  g.computeVertexNormals()
  const cloth = canvasMap(256, 384, c => {
    // Cotton once blue, washed and sunned to a dead grey.
    c.fillStyle = '#62707a'; c.fillRect(0, 0, 256, 384)
    for (let y = 0; y < 384; y += 3) { c.fillStyle = 'rgba(22,26,30,.2)'; c.fillRect(0, y, 256, 1) }
    for (let x = 0; x < 256; x += 3) { c.fillStyle = 'rgba(196,200,196,.1)'; c.fillRect(x, 0, 1, 384) }
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = 384 - r() * r() * 384, R = 8 + r() * 36, s = c.createRadialGradient(x, y, 0, x, y, R)
      s.addColorStop(0, 'rgba(70,52,30,' + (.15 + r() * .35) + ')'); s.addColorStop(1, 'rgba(70,52,30,0)')
      c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // Deep troughs and dust-pale crests.
    for (let row = 0; row < 48; row++) for (let col = 0; col < 128; col++) {
      const f = foldAt(col / 128, row / 48)
      c.fillStyle = f < 0 ? 'rgba(6,8,12,' + -f * .65 + ')' : 'rgba(214,206,188,' + f * f * .2 + ')'
      c.fillRect(col * 2, row * 8, 2, 8)
    }
  })
  o.add(new T.Mesh(g, new T.MeshStandardMaterial({ map: cloth, bumpMap: cloth, roughness: 1, side: T.DoubleSide })))
  rod(o, [x0, top + .005, z], [x1 + .02, top - .001, z], .0022, cord, 6)
}
