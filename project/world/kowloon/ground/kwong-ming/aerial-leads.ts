import * as T from 'three'
import { tier } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'
import { splicedLead } from './aerial-splice'
import { mottled, vec } from './roof-kit'

// Rooftop coaxial leads as households left them: stiff cable in slack loops, taped into bunches, joined with
// corroding connectors, and the rain stains that run from every tie. Metres; the deck is y = 0. P49, copies no pixels.

const UP = new T.Vector3(0, 1, 0)

// Rust and grime washed down from a tie: dense under it, breaking into separate runs lower down.
function stainFinish(r: () => number) {
  const map = canvasMap(128, 256, c => {
    c.clearRect(0, 0, 128, 256)
    for (let i = 0; i < 110; i++) {
      const x = r() * 126, long = 30 + r() * r() * 220
      const g = c.createLinearGradient(0, 0, 0, long)
      const tone = i % 5 ? (i % 2 ? '156,76,28' : '58,32,18') : '214,206,184'
      g.addColorStop(0, `rgba(${tone},${.7 + r() * .3})`)
      g.addColorStop(.45, `rgba(${tone},${.35 + r() * .35})`)
      g.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = g
      c.fillRect(x, 0, 1 + r() * r() * 7, long)
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9 })
}

export function aerialLeads(all: T.Group, r: () => number) {
  // Sun-chalked black, grey-brown and a newer black jacket.
  const jackets = [
    mottled(31, '#1d1d1c', '#0c0c0c', '#6a675e', { size: 128, roughness: .6 }),
    mottled(32, '#57544b', '#2c2822', '#918d80', { size: 128, roughness: .78 }),
    mottled(33, '#131416', '#08080a', '#3a3c40', { size: 128, roughness: .42 }),
  ]
  const tape = mottled(34, '#262524', '#0e0e0d', '#8e8a7c', { size: 64, roughness: .5 })
  const brass = mottled(35, '#8c7a4e', '#47452c', '#b9b49a', { size: 64, roughness: .5, metalness: .5 }).clone()
  brass.vertexColors = true
  const stain = stainFinish(r)
  const sides = tier === 'low' ? 3 : 5

  const add = (geometry: T.BufferGeometry, material: T.Material, at?: T.Vector3, along?: T.Vector3) => {
    const m = new T.Mesh(geometry, material)
    if (at) m.position.copy(at)
    if (along) m.quaternion.setFromUnitVectors(UP, along.clone().normalize())
    all.add(m)
    return m
  }
  const sleeve = (at: T.Vector3, along: T.Vector3, radius: number, long: number, material: T.Material) =>
    add(new T.CylinderGeometry(radius, radius, long, 7, 1, true), material, at, along)

  // A tube along a curve, its skin repeating every quarter metre.
  function tube(curve: T.Curve<T.Vector3>, gauge: number, material: T.Material, least = 8) {
    const long = curve.getLength(), steps = Math.min(64, Math.max(least, Math.ceil(long / .07)))
    const geo = new T.TubeGeometry(curve, steps, gauge, sides)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * long / .25)
    // The spline can dip below both control points as it changes from hanging to resting.
    const pos = geo.attributes.position
    for (let i = 0; i <= steps; i++) {
      const lift = gauge + .001 - curve.getPointAt(i / steps).y
      if (lift > 0) for (let j = i * (sides + 1); j < (i + 1) * (sides + 1); j++) pos.setY(j, pos.getY(j) + lift)
    }
    add(geo, material)
  }

  // Points on a path, lifted to rest on the deck wherever they would sink into it.
  const rest = (points: T.Vector3[], gauge: number) => {
    for (const p of points) p.y = Math.max(p.y, gauge + .001)
    return new T.CatmullRomCurve3(points, false, 'centripetal')
  }

  // A slack lead between two ends. Stiff coax leaves each end at its own angle and keeps a slight twist.
  function slack(a: T.Vector3, b: T.Vector3, sag: number, gauge: number, jacket = Math.floor(r() * r() * 3)) {
    const c1 = a.clone().lerp(b, .2), c2 = a.clone().lerp(b, .75)
    c1.y -= sag * (1 + r() * .8); c2.y -= sag * (.7 + r() * .8)
    c1.z += (r() - .5) * .16; c2.x += (r() - .5) * .16
    const curve = rest(new T.CubicBezierCurve3(a, c1, c2, b).getPoints(14), gauge)
    const steps = Math.max(tier === 'low' ? 12 : 18, Math.ceil(curve.getLength() / .05))
    if (r() < .3) {
      const fraction = .2 + r() * .6, skew = r(), wear = r()
      // Leave tight returns and cable resting on the deck free of rigid fittings.
      const span = .05 / curve.getLength()
      if (span < .2 && curve.getPointAt(fraction).y > .075 &&
          curve.getTangentAt(fraction - span).dot(curve.getTangentAt(fraction + span)) > .94) {
        splicedLead(all, curve, gauge, steps, sides + 2, jackets[jacket], brass, tape, fraction, skew, wear)
        return
      }
    }
    tube(curve, gauge, jackets[jacket], steps)
  }

  // A lead that drops to the deck and wanders off across it in easy bends.
  function fall(from: T.Vector3, to: T.Vector3, gauge: number) {
    // It lands in front of the pole feet, so that it does not run through a tin or a slab.
    const land = from.clone().lerp(to, .45).setY(0)
    land.z = Math.max(land.z, .58)
    const points = [from.clone(), from.clone().lerp(land, .18).setY(from.y * .5), from.clone().lerp(land, .55).setY(from.y * .12)]
    const way = to.clone().sub(land), side = vec(-way.z, 0, way.x).normalize(), swing = (r() - .5) * .2
    for (const t of [0, .25, .5, .75, 1]) points.push(land.clone().lerp(to, t).addScaledVector(side, Math.sin(t * 3.14) * swing).setY(0))
    tube(rest(points, gauge), gauge, jackets[Math.floor(r() * 3)])
  }

  // Several leads run together along a path, crossing over one another, held by turns of tape.
  function bunch(path: T.Vector3[], count: number, gauge: number) {
    const centre = new T.CatmullRomCurve3(path, false, 'centripetal')
    const long = centre.getLength(), steps = Math.max(8, Math.ceil(long / .13))
    // Keep the leads apart around the core, including where the trunk bends onto the deck.
    const frames = centre.computeFrenetFrames(steps, false)
    const radius = (gauge + .0008) / Math.sin(Math.PI / count)
    const bands: { d: number, width: number }[] = []
    for (let d = .2 + r() * .2; d < long - .1; d += .34 + r() * .24) {
      const at = centre.getPointAt(d / long)
      if (at.y > .06) bands.push({ d, width: .026 + r() * .02 })
    }
    const centres = Array.from({ length: steps + 1 }, (_, i) => {
      const at = centre.getPointAt(i / steps)
      at.y = Math.max(at.y, radius + gauge + .002)
      return at
    })
    for (let k = 0; k < count; k++) {
      const points: T.Vector3[] = []
      for (let i = 0; i <= steps; i++) {
        const d = i / steps * long, angle = k / count * Math.PI * 2 + d * 2.4
        const tied = bands.some(band => Math.abs(d - band.d) < .16)
        const loose = tied || centres[i].y < .06 ? 0 : .005 * Math.max(0, Math.sin(d * 9 + k * 2))
        points.push(centres[i].clone()
          .addScaledVector(frames.normals[i], Math.cos(angle) * (radius + loose))
          .addScaledVector(frames.binormals[i], Math.sin(angle) * (radius + loose)))
      }
      tube(rest(points, gauge), gauge, jackets[k % 3 === 2 ? 1 : k % 2 * 2])
    }
    for (const { d, width } of bands) {
      const t = d / long
      sleeve(centre.getPointAt(t), centre.getTangentAt(t), (radius + gauge + .001) / Math.cos(Math.PI / 7), width, tape)
    }
  }

  // Spare cable looped by hand and hung from a tie: no two turns alike, drawn long by its own weight.
  function coil(tie: T.Vector3, turns: number) {
    const wide = .075 + r() * .05
    for (let k = 0; k < turns; k++) {
      const points = [...Array(9)].map((_, i) => {
        const a = i / 9 * 6.283, grow = 1 + (r() - .5) * .22
        return tie.clone().add(vec(
          Math.sin(a) * wide * grow * (1 - Math.max(0, Math.cos(a)) * .55),
          (Math.cos(a) - 1) * wide * 1.45 * grow,
          k * .009 + (r() - .5) * .008))
      })
      tube(new T.CatmullRomCurve3(points, true), .0062, jackets[k % 2 ? 2 : 0], tier === 'low' ? 16 : 28)
    }
    sleeve(tie.clone().add(vec(0, -.012, turns * .0045)), vec(1, 0, 0), .014 + turns * .003, .028, tape)
  }

  // The wash below a tie on a pipe: a skin a hair outside it.
  function weep(at: T.Vector3, axis: T.Vector3, radius: number) {
    const dir = axis.clone().normalize(), long = .2 + r() * .3
    const skin = sleeve(at.clone().addScaledVector(dir, -long / 2 - .02), dir, radius + .0015, long, stain)
    skin.rotateY(r() * 6.3)
  }

  return { slack, fall, bunch, coil, weep }
}
