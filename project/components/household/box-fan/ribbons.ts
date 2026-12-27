import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { frontRings, guardFront, guardRadius, ringRadius } from './guard'

let cloth: T.MeshStandardMaterial | undefined
// Cheap red ribbon: woven, faded in patches by the light and greyed toward the tail by dust.
function ribbonCloth() {
  return cloth ??= new T.MeshStandardMaterial({ roughness: .62, side: T.DoubleSide, map: canvasMap(64, 512, c => {
    const r = random(337)
    c.fillStyle = '#a3241c'
    c.fillRect(0, 0, 64, 512)
    for (let y = 0; y < 512; y += 4) {
      c.fillStyle = r() < .5 ? 'rgba(255,190,160,.1)' : 'rgba(60,0,0,.14)'
      c.fillRect(0, y, 64, 2)
    }
    for (let i = 0; i < 14; i++) {
      c.fillStyle = `rgba(214,128,96,${.05 + r() * .1})`
      c.beginPath(); c.ellipse(r() * 64, r() * 512, 14 + r() * 20, 12 + r() * 40, 0, 0, 7); c.fill()
    }
    // Hemmed selvedges.
    c.fillStyle = 'rgba(70,6,4,.5)'
    c.fillRect(0, 0, 5, 512)
    c.fillRect(59, 0, 5, 512)
    const dust = c.createLinearGradient(0, 300, 0, 512)
    dust.addColorStop(0, 'rgba(84,62,44,0)')
    dust.addColorStop(1, 'rgba(84,62,44,.55)')
    c.fillStyle = dust
    c.fillRect(0, 300, 64, 212)
  }) })
}

// Ribbons knotted to the guard's rings, hanging limp as they do with the fan off. Each is [x, length, ring]:
// x from the hub in the fan's own space, and the ring whose upper half carries the knot. Add the result to the fan.
export function guardRibbons(size: number, ties: readonly (readonly [x: number, long: number, ring: number])[]) {
  const g = new T.Group(), half = size / 2, finish = ribbonCloth(), width = .014, rows = 24
  for (const [x, long, ring] of ties) {
    const rise = Math.sqrt(Math.max(0, ringRadius(guardRadius(size), ring, frontRings) ** 2 - x * x))
    const top = half + rise
    const strip = new T.PlaneGeometry(width, long, 2, rows), at = strip.attributes.position
    const sway = (down: number) => Math.sin(down * 5 + x * 60) * .009 * down
    // Half a turn or so, more toward the frayed end.
    const turn = (down: number) => down * down * (3.4 - x * 20)
    // Where each row must be to clear the wires, the spokes and the medallion under either edge.
    const need = Array.from({ length: rows + 1 }, (_, row) => {
      const down = row / rows
      return Math.max(...[-.5, 0, .5].map(edge => guardFront(size, Math.hypot(x + sway(down) + edge * width, rise - down * long))))
        + .0036 + Math.abs(Math.sin(turn(down))) * width / 2
    })
    // Cloth rides out over the dome and then hangs from the furthest point, never back through the guard.
    let reach = need[0]
    const depth = need.map((_, row) => reach = Math.max(reach, ...need.slice(row).map((z, k) => z - k * .0016)))
    for (let i = 0; i < at.count; i++) {
      const row = Math.floor(i / 3), down = row / rows, across = at.getX(i)
      // A swallowtail cut: the middle of the end stops short of its corners.
      const notch = row === rows && i % 3 === 1 ? .012 : 0
      at.setXYZ(i, x + sway(down) + across * Math.cos(turn(down)), top - down * long + notch, depth[row] + across * Math.sin(turn(down)))
    }
    strip.computeVertexNormals()
    g.add(new T.Mesh(strip, finish))
    // The knot wraps the wire, with its short end sticking out.
    const knot = new T.Mesh(new T.SphereGeometry(.0065, 10, 7), finish)
    knot.scale.set(1.15, .72, .8)
    knot.position.set(x, top, depth[0] - .001)
    g.add(knot)
    const end = new T.Mesh(new T.PlaneGeometry(width * .7, .026), finish)
    end.position.set(x + Math.sign(x) * .01, top - .007, depth[0] + .002)
    end.rotation.z = Math.sign(x) * .95
    g.add(end)
  }
  return g
}
