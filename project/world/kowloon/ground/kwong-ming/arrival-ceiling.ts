import * as T from 'three'
import { box, rod, random, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'

const under = 3.18

// What an old soffit in the city carries: downstand beams, damp, lifted paint, a spall down to the bars
// and surface conduit. Inferred; no photograph shows this ceiling. Spans x from..to about centre line z.
export function soffit(from: number, to: number, z: number, half: number, seed = 57) {
  const g = new T.Group(), r = random(seed)
  const concrete = wallFinish('plaster', 58, '#bdb29c', .95)
  for (let x = from + 1.5; x < to - .4; x += 2.15) box(g, [x, under - .045, z], [.17, .09, 2 * half], concrete)
  const damp = canvasMap(1024, 256, c => {
    for (let i = 0; i < 26; i++) {
      const x = r() * 1024, y = r() < .6 ? (r() < .5 ? 0 : 256) + (r() - .5) * 80 : r() * 256, size = 20 + r() * r() * 110
      const tone = i % 3 ? '74,56,30' : '34,30,22'
      for (const [scale, alpha] of [[1, .2], [.7, .14], [.4, .12]]) {
        c.fillStyle = `rgba(${tone},${alpha})`
        c.beginPath()
        for (let a = 0; a < 6.28; a += .35) c.lineTo(x + Math.cos(a) * size * scale * (.75 + .4 * r()), y + Math.sin(a) * size * scale * (.6 + .4 * r()))
        c.fill()
      }
    }
  })
  const stain = new T.Mesh(new T.PlaneGeometry(to - from, 2 * half), new T.MeshStandardMaterial({ map: damp, transparent: true, depthWrite: false, roughness: .7 }))
  stain.rotation.x = Math.PI / 2
  stain.position.set((from + to) / 2, under - .002, z)
  g.add(stain)
  // Flakes of distemper hang by one edge and curl down.
  const paints = ['#d8d0bc', '#c6bba2', '#a99d86'].map(color => new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide }))
  for (let patch = 0; patch < 9; patch++) {
    const cx = from + .3 + r() * (to - from - .6), cz = z + (r() - .5) * 1.6 * half
    for (let n = 0; n < 16; n++) {
      const size = .018 + r() * r() * .075
      const shape = new T.Shape(Array.from({ length: 7 }, (_, i) => {
        const a = i / 7 * Math.PI * 2, reach = size * (.5 + .7 * r())
        return new T.Vector2(Math.cos(a) * reach, Math.sin(a) * reach)
      }))
      const flake = new T.ShapeGeometry(shape)
      const p = flake.attributes.position, curl = r() < .5 ? .4 + r() * .7 : .06
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(0, p.getX(i) + size * .4) * curl)
      flake.rotateZ(r() * 6.3)
      flake.rotateX(Math.PI / 2)
      flake.computeVertexNormals()
      const m = new T.Mesh(flake, paints[n % 3])
      m.position.set(cx + (r() - .5) * .34 * r(), under - .004 - r() * .002, cz + (r() - .5) * .3 * r())
      g.add(m)
    }
  }
  // Where the cover has fallen the bars show, swollen with rust.
  const rust = new T.MeshStandardMaterial({ color: '#6e3b1f', roughness: .85, metalness: .3 })
  for (const [x, dz] of [[from + 2.6, .25], [to - 1.9, -.4]]) {
    const hole = new T.Mesh(new T.CircleGeometry(.19, 11), new T.MeshStandardMaterial({ color: '#4d463b', roughness: 1 }))
    const p = hole.geometry.attributes.position
    for (let i = 1; i < p.count; i++) { const k = .6 + r() * .6; p.setXY(i, p.getX(i) * k * 1.5, p.getY(i) * k) }
    hole.rotation.x = Math.PI / 2
    hole.position.set(x, under - .004, z + dz)
    g.add(hole)
    for (let k = -1; k <= 1; k++) rod(g, [x + k * .11 + .03 * r(), under - .006, z + dz - .1 - .04 * r()], [x + k * .11 + .05 * r(), under - .009, z + dz + .09 + .04 * r()], .0055, rust, 8)
    rod(g, [x - .2, under - .014, z + dz + .02], [x + .2, under - .014, z + dz - .01], .005, rust, 8)
  }
  // One conduit feeds a round junction box, with flex looped on to the next.
  const steel = new T.MeshStandardMaterial({ color: '#6c6a5f', roughness: .5, metalness: .6 })
  const run = z + half * .46
  rod(g, [from, under - .108, run], [to, under - .108, run], .014, steel, 10)
  for (let x = from + .425; x < to; x += 2.15) {
    rod(g, [x, under - .108, run], [x, under, run], .006, steel, 6)
    box(g, [x, under - .112, run], [.022, .03, .056], steel)
  }
  const at = from + 3.1
  rod(g, [at, under - .14, run], [at, under, run], .058, steel, 20)
  rod(g, [at, under - .148, run], [at, under - .138, run], .048, steel, 20)
  for (const s of [-1, 1]) rod(g, [at + s * .03, under - .152, run], [at + s * .03, under - .146, run], .006, rust, 8)
  wire(g, [[at, under - .12, run], [at + .5, under - .17, run - .1], [at + 1.15, under - .12, run - .02]], .006, '#22201c')
  return g
}
