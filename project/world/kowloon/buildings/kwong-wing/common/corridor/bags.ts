import * as T from 'three'
import { hungBags } from '../../../../../../components/household/hung-bags'
import { contactShadow } from '../../../../../../components/vehicles/contact-shadow'
import { random, rod } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { centres, oranges, radius } from './oranges'

const neck = .204
const strands = 12
const tau = Math.PI * 2

function cotton() {
  const r = random(82)
  const map = canvasMap(512, 32, c => {
    c.fillStyle = '#973425'
    c.fillRect(0, 0, 512, 32)
    for (let i = -32; i < 512; i += 4) {
      c.strokeStyle = i % 8 ? '#541d1599' : '#f39e6c99'
      c.lineWidth = 1.6
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i + 24, 32)
      c.stroke()
    }
    for (let i = 0; i < 800; i++) {
      c.fillStyle = i % 2 ? '#f3cf9570' : '#42171383'
      c.fillRect(r() * 512, r() * 32, r() * 5, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .08, roughness: .88 })
}

// At each bearing, stretch the mesh over planes tangent to the load and the gathered mouth.
// Offset the two runs of twine so one passes outside the other at every crossing.
function net(bag: T.Group, cord: T.Material) {
  const planes = []
  for (let i = 0; i < 36; i++) {
    const a = tau * i / 36
    for (let j = -8; j <= 5; j++) {
      const slope = Math.tan(j * Math.PI / 18)
      const n = new T.Vector3(Math.cos(a), slope, Math.sin(a))
      const edge = Math.max(...centres.map(p => p.dot(n))) + radius * n.length()
      planes.push({ n, edge, length: n.length() })
    }
  }
  for (const way of [-1, 1]) {
    const clearance = way < 0 ? .00155 : .00365
    const bottom = -radius - clearance
    const limits = planes.map(({ n, edge, length }) => ({
      n, d: Math.max(edge + clearance * length, neck * n.y + .007 + clearance)
    }))
    for (let i = 0; i < strands; i++) {
      const path = []
      for (let k = 0; k <= 60; k++) {
        const t = k / 60
        const a = tau * i / strands + way * (3.25 * t - .24 * Math.sin(t * tau) + .08)
        const x = Math.cos(a), z = Math.sin(a)
        // Fan across the underside before turning up the sides.
        const y = bottom + Math.max(0, (k - 10) / 50) * (neck - bottom)
        let span = Infinity
        for (const { n, d } of limits) {
          const across = x * n.x + z * n.z
          if (across > 0) span = Math.min(span, (d - y * n.y) / across)
        }
        if (k < 10) span = T.MathUtils.lerp(.005 + clearance * 1.5, span, k / 10)
        path.push(new T.Vector3(x * span, k === 0 ? -.039 : y, z * span))
      }
      const curve = new T.CatmullRomCurve3(path)
      const tube = new T.TubeGeometry(curve, 88, .00085, 5)
      trimEnds(tube, -.039, neck)
      bag.add(new T.Mesh(tube, cord))
    }
  }
}

// Cut cord ends level with the binding faces.
function trimEnds(tube: T.TubeGeometry, start: number, end: number) {
  const p = tube.attributes.position
  for (let i = 0; i <= tube.parameters.radialSegments; i++) {
    p.setY(i, start)
    p.setY(p.count - 1 - i, end)
  }
}

// One turned profile per binding, including the ridges of the wraps.
function binding(bag: T.Group, y: number, cord: T.Material) {
  const profile = [new T.Vector2(0, 0)]
  for (let i = 0; i <= 10; i++) profile.push(new T.Vector2(i % 2 ? .0125 : .0117, i * .0012))
  profile.push(new T.Vector2(0, .012))
  const band = new T.Mesh(new T.LatheGeometry(profile, 24), cord)
  band.position.y = y
  bag.add(band)
}

function carrier() {
  const bag = new T.Group(), cord = cotton()
  oranges(bag)
  net(bag, cord)
  binding(bag, neck + .0001, cord)
  binding(bag, -.0511, cord)
  const handle = new T.CatmullRomCurve3([
    new T.Vector3(-.006, .2163, 0), new T.Vector3(-.009, .275, -.022),
    new T.Vector3(-.006, .344, -.048), new T.Vector3(-.004, .349, -.048),
    new T.Vector3(0, .3506, -.048), new T.Vector3(.004, .349, -.048),
    new T.Vector3(.006, .344, -.048), new T.Vector3(.011, .27, -.023),
    new T.Vector3(.006, .2163, 0)
  ])
  const loop = new T.TubeGeometry(handle, 128, .0021, 8)
  trimEnds(loop, .2163, .2163)
  bag.add(new T.Mesh(loop, cord))
  return bag
}

// The first bay keeps the original seed and spacing. Only the second has a fitted net.
export function corridorBags() {
  const rack = new T.Group(), first = hungBags(1, 2)
  first.position.x = -.1
  rack.add(first)
  rod(rack, [.0001, 0, .0132], [.2, 0, .0132], .0109, '#6a4a2a', 8)
  const x = .0885
  rod(rack, [x, 0, .0242], [x, 0, .046], .00365, '#55524a', 12)
  rod(rack, [x, 0, .0461], [x, 0, .049], .006, '#634c38', 12)
  const bag = carrier()
  bag.position.set(x, -.344, .085)
  const shade = contactShadow(.215, .29)
  shade.rotation.x = 0
  shade.position.set(x, -.29, -.019)
  rack.add(bag, shade)
  return rack
}
