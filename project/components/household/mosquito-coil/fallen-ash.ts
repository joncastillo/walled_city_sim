import * as T from 'three'
import { random } from '../../../../engine/objects'
import { coilEnd, joined, tinted } from './stick'

// A collapsed shell of ash. The underside stays level even where the crust has split.
function fragment(r: () => number, floor: number, from: number, to: number, reach: (a: number) => number) {
  const steps = Math.ceil((to - from) * 85)
  const positions: number[] = [], colours: number[] = [], faces: number[] = []
  const soot = new T.Color('#302822'), chalk = new T.Color('#c8c3b8')
  const row = 9
  const height = .0014 + r() * .0013
  const split = Math.floor(steps * (.3 + r() * .4))
  for (let i = 0; i <= steps; i++) {
    const end = i === 0 || i === steps
    const crack = steps > 6 && i === split
    const width = (.0019 + r() * .0006) * (end ? .8 : 1)
    const peak = height * (crack ? .35 : end ? .65 : .85 + r() * .15)
    for (let j = 0; j < row; j++) {
      const bottom = j === 0 || j === row - 1
      const u = bottom ? (j ? .68 : -.68) : (j - 4) / 3
      const a = T.MathUtils.lerp(from, to, (i + (end ? 0 : (r() - .5) * .52)) / steps)
      const d = reach(a) + width * u
      const h = bottom ? 0 : peak * (1 - .64 * u * u) * (end ? 1 : .65 + r() * .45)
      positions.push(Math.cos(coilEnd + a) * d, floor + .00005 + h, Math.sin(coilEnd + a) * d)
      const char = bottom ? .96 : crack ? .78 : .08 + .3 * u * u + r() ** 2 * .48
      const colour = chalk.clone().lerp(soot, char)
      colours.push(colour.r, colour.g, colour.b)
      if (i === steps) continue
      const k = i * row + j, next = i * row + (j + 1) % row
      faces.push(k, k + row, next, next, k + row, next + row)
    }
  }
  const last = steps * row
  for (let j = 1; j < row - 1; j++) {
    faces.push(0, j, j + 1, last, last + j + 1, last + j)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(colours.length / 3 * 2), 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

// Keep the ash on the flat middle of the lid. Use the same footprints for dust and contact shade.
export function fallenAsh(r: () => number, floor: number) {
  const parts: T.BufferGeometry[] = []
  const chips: { x: number, z: number, radius: number, turn: number, breadth: number, outside: boolean }[] = []
  const arcs = [
    [.5, .64], [.665, .72], [.736, .97], [1.32, 1.49], [2.1, 2.18],
    [2.215, 2.43], [2.45, 2.53], [2.55, 2.69], [2.74, 2.85],
  ]
  const reach = (a: number) => .0556 + .00085 * Math.sin(a * 18)
  const dark = new T.Color('#362f2a'), pale = new T.Color('#bdb8ae')
  for (const [from, to] of arcs) parts.push(fragment(r, floor, from, to, reach))

  function scatter(a: number, d: number, size: number, outside: boolean) {
    const x = Math.cos(coilEnd + a) * d, z = Math.sin(coilEnd + a) * d
    const radius = size
    if (outside) {
      if (Math.hypot(x + .098, z - .028) < .05 || (x < -.026 && z < -.025) || (z < -.083 && x < .018)) return
    } else {
      if (d + radius > .0598 || d - radius < .019) return
      if (d + radius > .052 && arcs.some(([start, end]) => a > start - .07 && a < end + .07)) return
      if (z > .04 && z < .058 && x > -.035 && x < .019) return
    }
    if (chips.some(c => Math.hypot(x - c.x, z - c.z) < radius + c.radius)) return
    const turn = r() * Math.PI, breadth = .28 + r() * .53
    chips.push({ x, z, radius, turn, breadth, outside })
    const h = size * (.16 + r() * .46)
    const flake = new T.CylinderGeometry(.3 + r() * .56, 1, 1, 5)
    const at = flake.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i), v = at.getZ(i)
      const top = at.getY(i) > 0
      at.setXYZ(i, u + (top ? .11 : 0), top ? .8 + u * .35 - v * .2 : 0, v)
    }
    flake.scale(size, h, size * breadth).rotateY(-turn)
    flake.translate(x, outside ? .00032 : floor + .00006, z)
    parts.push(tinted(flake, pale.clone().lerp(dark, r() ** 1.4)))
  }
  for (let i = 0; i < 135; i++) scatter(r() * 4.6 - .9, .022 + r() ** .5 * .037, .0003 + r() ** 2 * .0016, false)
  for (let i = 0; i < 42; i++) scatter((r() - .3) * 3.6, .076 + r() ** 2 * .036, .00035 + r() ** 2 * .0012, true)

  // Paint in the receiving surface's coordinates so the shadow follows each splinter.
  function contacts(c: CanvasRenderingContext2D, outside: boolean) {
    for (const chip of chips) {
      if (chip.outside !== outside) continue
      c.save()
      c.translate(chip.x, chip.z)
      c.rotate(chip.turn)
      c.scale(chip.radius, chip.radius * chip.breadth)
      const fade = c.createRadialGradient(0, 0, .28, 0, 0, 1.58)
      fade.addColorStop(0, '#160f0990')
      fade.addColorStop(1, '#160f0900')
      c.fillStyle = fade
      c.fillRect(-2, -2, 4, 4)
      c.restore()
    }
  }

  function shade(c: CanvasRenderingContext2D, px: number) {
    const dust = random(238)
    c.save()
    c.translate(128, 128)
    c.scale(px, px)
    c.lineCap = 'round'
    for (const [from, to] of arcs) {
      c.beginPath()
      for (let i = 0; i <= 16; i++) {
        const a = T.MathUtils.lerp(from, to, i / 16), d = reach(a)
        c.lineTo(Math.cos(coilEnd + a) * d, Math.sin(coilEnd + a) * d)
      }
      for (const width of [.006, .0048, .0035]) {
        c.strokeStyle = '#21180e38'
        c.lineWidth = width
        c.stroke()
      }
      for (let i = 0; i < 65; i++) {
        const a = T.MathUtils.lerp(from - .03, to + .03, dust()), d = reach(a) + (dust() - .5) * .011
        c.fillStyle = dust() < .5 ? '#ddd6c890' : '#31292380'
        c.fillRect(Math.cos(coilEnd + a) * d, Math.sin(coilEnd + a) * d, .0007, .0006)
      }
    }
    contacts(c, false)
    c.restore()
  }
  const mesh = joined(parts, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }))
  return { mesh, shade, contacts }
}
