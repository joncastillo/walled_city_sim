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
    // Fine lengthwise threads catch the light across the folds.
    for (let x = 0; x < 64; x += 2) {
      c.fillStyle = r() < .5 ? 'rgba(255,191,154,.13)' : 'rgba(54,9,5,.16)'
      c.fillRect(x, 0, 1, 512)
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

// Each row gives the centre and the vector from the centre to the right edge.
// Gather the weave into pleats at the wire, letting it open out below the tie.
type Row = [x: number, y: number, z: number, dx: number, dy: number, dz: number, fold: number]

function clothStrip(g: T.Group, rows: Row[], start: number, end: number, notch = 0) {
  const across = 8
  const strip = new T.PlaneGeometry(1, 1, across, rows.length - 1)
  const { position, uv } = strip.attributes
  rows.forEach(([x, y, z, dx, dy, dz, fold], i) => {
    const v = T.MathUtils.lerp(start, end, i / (rows.length - 1))
    const turn = Math.atan2(dz, dx)
    // Taper the cut across four rows so the centre never folds over the previous row.
    const cut = notch * Math.max(0, 1 - (rows.length - 1 - i) / 4)
    for (let j = 0; j <= across; j++) {
      const u = j / across, t = 2 * u - 1, k = i * (across + 1) + j
      const ridge = fold * (Math.cos(4 * Math.PI * u + v * 6) + .5 * t * t)
      position.setXYZ(k, x + dx * t - ridge * Math.sin(turn), y + dy * t + cut * (1 - Math.abs(t)), z + dz * t + ridge * Math.cos(turn))
      uv.setXY(k, u, v)
    }
  })
  strip.computeVertexNormals()
  g.add(new T.Mesh(strip, ribbonCloth()))
}

// A gathered loop runs behind the wire. Both ends come forward through a narrow binding.
function tie(g: T.Group, angle: number, neck: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const loop: Row[] = []
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * i / 12, d = .0027 * Math.cos(a)
    loop.push([c * d, s * d, -.0027 * Math.sin(a), s * .003, -c * .003, 0, .00023])
  }
  loop.push([-.003 * c, -.003 * s, .004, s * .003, -c * .003, 0, .00025])
  loop.push([0, -.006, neck, .0027, 0, 0, .00032])
  loop.unshift(
    [0, -.006, neck + .003, .0027, 0, 0, .00032],
    [.003 * c, .003 * s, .004, s * .003, -c * .003, 0, .00025],
  )
  clothStrip(g, loop, .96, .94)

  const band: Row[] = []
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * i / 12
    const x = .0042 * Math.cos(a), z = .0034 * Math.sin(a)
    band.push([x, -.008 + .19 * x, neck + .0015 + z, 0, .0019 + .0003 * Math.sin(3 * a), 0, 0])
  }
  clothStrip(g, band, .86, .95)
}

// Hang from the furthest obstruction below the tie. Allow for the full width of a twisted edge.
function tail(g: T.Group, size: number, x: number, rise: number, z: number, long: number, short: boolean, neck: number) {
  const rows: Row[] = [], count = short ? 10 : 36
  const side = Math.sign(x) || 1
  let reach = neck + (short ? .003 : 0)
  for (let i = 0; i <= count; i++) {
    const t = i / count, down = .01 + (long - .01) * t
    const open = T.MathUtils.smoothstep(down, .01, .032)
    const shift = short ? side * .016 * t ** 1.4 : .009 * t * Math.sin(t * 5 + x * 60)
    const turn = short ? side * t * .54 : t * t * (3.4 - x * 20)
    const width = .0027 + open * (short ? .003 : .0043)
    const dz = width * Math.sin(turn)
    const fold = .00032 + open * (.00042 + .00025 * Math.sin(12 * t + x * 30))
    if (short) reach = neck + .003 + .011 * t
    else {
      const d = Math.hypot(x + shift, rise - down) - width - .002
      reach = Math.max(reach, guardFront(size, d) - z + .004 + Math.abs(dz))
    }
    rows.push([shift, -down, reach, width * Math.cos(turn), short ? side * .003 * t : 0, dz, fold])
  }
  if (!short) {
    // Ease out over the centre badge before the cloth reaches it.
    for (let i = count - 1; i > 0; i--) rows[i][2] = Math.max(rows[i][2], rows[i + 1][2] - .0014)
  }
  rows.unshift([0, -.006, neck + (short ? .003 : 0), .0027, 0, 0, .00032])
  clothStrip(g, rows, short ? .96 : .94, short ? .82 : .01, short ? 0 : Math.min(.009, long * .05))
}

// Each tie gives x from the hub, the drop in metres and the ring on the upper half of the guard.
export function guardRibbons(size: number, ties: readonly (readonly [x: number, long: number, ring: number])[]) {
  const g = new T.Group()
  for (const [x, long, ring] of ties) {
    const radius = ringRadius(guardRadius(size), ring, frontRings)
    const rise = Math.sqrt(Math.max(0, radius ** 2 - x * x))
    const z = guardFront(size, radius)
    const knot = new T.Group()
    knot.position.set(x, size / 2 + rise, z)
    const neck = Math.max(.009, guardFront(size, radius - .022) - z + .0045)
    tie(knot, Math.atan2(rise, x), neck)
    tail(knot, size, x, rise, z, long, false, neck)
    tail(knot, size, x, rise, z, .029 + .05 * Math.abs(x), true, neck)
    g.add(knot)
  }
  return g
}
