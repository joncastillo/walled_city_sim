import * as T from 'three'
import { random } from '../../../../engine/objects'
import { coilEnd, joined, sweep, tinted } from './stick'

// Keep the ash on the flat middle of the lid. Use the same footprints for dust and contact shade.
export function fallenAsh(r: () => number, floor: number) {
  const parts: T.BufferGeometry[] = []
  const chips: { x: number, z: number, radius: number }[] = []
  const arcs = [[.5, .67], [.69, .98], [1.32, 1.49], [2.1, 2.18], [2.215, 2.53], [2.55, 2.69], [2.74, 2.85]]
  const reach = (a: number) => .056 + .00065 * Math.sin(a * 18)
  const dark = new T.Color('#443930'), pale = new T.Color('#cdc9bf')
  for (const [from, to] of arcs) {
    const steps = Math.ceil((to - from) * 55)
    const angle = (t: number) => T.MathUtils.lerp(from, to, t)
    const section = Array.from({ length: steps + 1 }, (_, i) => {
      const broken = i === 0 || i === steps
      const scale = broken ? .38 + r() * .32 : .72 + r() * .28
      return { width: scale * .0056, height: scale * (.002 + r() * .0014), char: broken ? .45 : .15 }
    })
    const slice = (t: number) => section[Math.round(t * steps)]
    parts.push(sweep(steps, t => {
      const a = angle(t), d = reach(a)
      return new T.Vector3(Math.cos(coilEnd + a) * d, floor + .00007 + slice(t).height / 2, Math.sin(coilEnd + a) * d)
    }, t => [slice(t).width, slice(t).height], (t, j) => {
      const underside = j > 7 ? .3 : 0
      return pale.clone().lerp(dark, slice(t).char + underside + r() * .24)
    }))
  }

  function scatter(a: number, d: number, size: number, outside: boolean) {
    const x = Math.cos(coilEnd + a) * d, z = Math.sin(coilEnd + a) * d
    const radius = size * 1.4
    if (outside) {
      if (Math.hypot(x + .098, z - .028) < .05 || (x < -.03 && z < -.03)) return
    } else {
      if (d + radius > .0598 || d - radius < .019) return
      if (d + radius > .052 && arcs.some(([start, end]) => a > start - .07 && a < end + .07)) return
      if (z > .04 && z < .058 && x > -.035 && x < .019) return
    }
    if (chips.some(c => Math.hypot(x - c.x, z - c.z) < radius + c.radius)) return
    chips.push({ x, z, radius })
    const flake = new T.IcosahedronGeometry(size, 0).scale(1, .22 + r() * .28, .55 + r() * .85).rotateY(r() * 6.28)
    flake.computeBoundingBox()
    const y = (outside ? .0005 : floor + .00006) - flake.boundingBox!.min.y
    parts.push(tinted(flake.translate(x, y, z), pale.clone().lerp(dark, r() ** 2)))
  }
  for (let i = 0; i < 120; i++) scatter(r() * 4.6 - .9, .022 + r() ** .5 * .037, .00035 + r() ** 2 * .0016, false)
  for (let i = 0; i < 46; i++) scatter((r() - .3) * 3.6, .076 + r() ** 2 * .036, .0004 + r() ** 2 * .0012, true)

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
      for (const width of [.007, .0055, .004]) {
        c.strokeStyle = '#21180e45'
        c.lineWidth = width
        c.stroke()
      }
      for (let i = 0; i < 65; i++) {
        const a = T.MathUtils.lerp(from - .03, to + .03, dust()), d = reach(a) + (dust() - .5) * .011
        c.fillStyle = dust() < .5 ? '#ddd6c890' : '#31292380'
        c.fillRect(Math.cos(coilEnd + a) * d, Math.sin(coilEnd + a) * d, .0007, .0006)
      }
    }
    for (const { x, z, radius } of chips) {
      if (Math.hypot(x, z) > .06) continue
      const fade = c.createRadialGradient(x, z, 0, x, z, radius * 1.55)
      fade.addColorStop(0, '#160f09cc')
      fade.addColorStop(1, '#160f0900')
      c.fillStyle = fade
      c.fillRect(x - radius * 2, z - radius * 2, radius * 4, radius * 4)
    }
    c.restore()
  }
  const mesh = joined(parts, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
  return { mesh, shade }
}
