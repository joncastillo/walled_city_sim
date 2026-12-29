import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

let balls: T.Material[] | undefined

// Moulded rubber balls: beach stripes, a starry one and a banded one, each with its seam and scuffs.
function rubberBalls() {
  return balls ??= [0, 1, 2].map(look => {
    const r = random(look * 71 + 9)
    const map = canvasMap(512, 256, c => {
      c.scale(2, 2)
      c.fillStyle = ['#efd6b0', '#2f64a8', '#d8b13a'][look]
      c.fillRect(0, 0, 256, 128)
      if (look === 0) for (let i = 0; i < 8; i++) { c.fillStyle = '#c63a28'; c.fillRect(i * 32, 0, 16, 128) }
      if (look === 1) for (let i = 0; i < 14; i++) {
        c.fillStyle = '#e8c44a'
        c.beginPath()
        const x = 14 + (i % 7) * 36 + (i > 6 ? 10 : 0), y = i > 6 ? 84 : 42
        for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, d = k % 2 ? 4 : 11; c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d) }
        c.fill()
      }
      if (look === 2) for (const [y, h, tone] of [[34, 10, '#2f7a4a'], [50, 28, '#b8321f'], [84, 10, '#2f7a4a']] as const) {
        c.fillStyle = tone; c.fillRect(0, y, 256, h)
      }
      c.fillStyle = '#49291144'
      c.fillRect(0, 63.4, 256, 1.2)
      // Fine handling marks dull the rubber where the print has rubbed away.
      for (let i = 0; i < 170; i++) {
        c.strokeStyle = r() < .5 ? '#edd7ad55' : '#512e1928'
        c.lineWidth = .2 + r() * .45
        c.beginPath()
        c.arc(r() * 256, 12 + r() * 104, 2 + r() * 8, i, i + r() * .85)
        c.stroke()
      }
    })
    const relief = canvasMap(512, 256, c => {
      c.fillStyle = '#777'
      c.fillRect(0, 0, 512, 256)
      c.fillStyle = '#bbb'
      c.fillRect(0, 127, 512, 2)
      for (let i = 0; i < 12000; i++) {
        c.fillStyle = r() < .5 ? '#ffffff20' : '#00000020'
        c.fillRect(r() * 512, r() * 256, 1, 1)
      }
    })
    relief.colorSpace = T.NoColorSpace
    return new T.MeshStandardMaterial({
      map, bumpMap: relief, bumpScale: .018, roughnessMap: relief, roughness: .92, envMapIntensity: .5
    })
  })
}

const cord = new T.MeshStandardMaterial({ color: '#509348', roughness: .72 })
const pitch = Math.PI * 2 / 9
const neck = .009

// In section the net follows a circle, then a tangent out to the next gather.
function halfProfile(radius: number, drop: number, gather: number) {
  const distance = Math.hypot(drop, gather)
  const angle = Math.atan2(drop, gather) - Math.acos(radius / distance)
  const join = radius * Math.sin(angle)
  return (h: number) => h < join
    ? Math.sqrt(radius * radius - h * h)
    : gather + (drop - h) * Math.tan(angle)
}

// The origin is the centre of an 8 mm radius rail along X. Dimensions in metres.
export function netBag(count = 3, seed = 1) {
  const group = new T.Group(), r = random(seed * 53 + 3)
  const low = tier === 'low'
  let edge = -.105
  const held = Array.from({ length: count }, (_, i) => {
    const size = .085 + r() * .012
    const y = edge - size
    edge = y - size - .0003
    const ball = new T.Mesh(new T.SphereGeometry(size, low ? 24 : 44, low ? 16 : 32), rubberBalls()[(i + seed) % 3])
    ball.position.y = y
    ball.rotation.set((r() - .5) * .9, r() * 6, (r() - .5) * .9)
    group.add(ball)
    return {
      y, edge,
      above: halfProfile(size + .0034, size + (i ? .00015 : .06), i ? .06 : neck),
      below: halfProfile(size + .0034, size + (i === count - 1 ? .025 : .00015), i === count - 1 ? neck : .06)
    }
  })
  const top = -.045, foot = edge + .0003 - .025
  const height = top - foot
  const diamonds = Math.round(height / .032)
  const steps = Math.ceil(height / .004)
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const h = top - height * i / steps
    const b = held.find(ball => h >= ball.edge + .00015) ?? held[count - 1]
    const radius = h > b.y ? b.above(h - b.y) : b.below(b.y - h)
    return { h, radius, phase: pitch * (.25 + .5 * diamonds * i / steps) }
  })
  // Opposing strands swap inside and outside at successive crossings.
  for (const turn of [-1, 1]) {
    const points = profile.map(({ h, radius, phase }) => {
      const d = radius + turn * .00145 * Math.cos(9 * phase)
      return new T.Vector3(d * Math.cos(phase), h, turn * d * Math.sin(phase))
    })
    const path = new T.CatmullRomCurve3(points)
    const tube = new T.TubeGeometry(path, steps, .00081, low ? 4 : 6)
    // Cut the open tube ends flush just short of the flat binding faces.
    const vertices = tube.attributes.position
    for (let j = 0; j <= tube.parameters.radialSegments; j++) {
      vertices.setY(j, top)
      vertices.setY(vertices.count - 1 - j, foot)
    }
    for (let k = 0; k < 9; k++) {
      const strand = new T.Mesh(tube, cord)
      strand.rotation.y = k * pitch
      group.add(strand)
    }
  }
  const loop = new T.Mesh(new T.TorusGeometry(.0101, .0019, 8, 24), cord)
  loop.rotation.y = Math.PI / 2
  group.add(loop)
  rod(group, [0, -.012, 0], [0, top + .0091, 0], .0019, cord, 8)
  // Four tight turns around the bunched ends, with one continuous surface.
  const binding = [new T.Vector2(0, 0)]
  for (let i = 0; i <= 16; i++) {
    const bulge = .00055 * (1 - Math.cos(i * Math.PI / 2))
    binding.push(new T.Vector2(.0103 + bulge, .0089 * i / 16))
  }
  binding.push(new T.Vector2(0, .0089))
  const wrap = new T.LatheGeometry(binding, 24)
  for (const [y, sign] of [[top, 1], [foot, -1]]) {
    const knot = new T.Mesh(wrap, cord)
    knot.position.y = y + sign * .0001
    if (sign < 0) knot.rotation.x = Math.PI
    group.add(knot)
  }
  return { group, tie: foot - .009 }
}

export function netBalls(count = 3, seed = 1) {
  return netBag(count, seed).group
}
