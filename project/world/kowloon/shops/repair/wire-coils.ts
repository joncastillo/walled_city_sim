import * as T from 'three'
import { tier } from '../../../../../engine/quality'
import { random, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shelfTag } from '../../../../components/retail/shelf-tag'

const finishes = new Map<string, T.MeshStandardMaterial>()
function finish(color: string, roughness: number, metalness = 0, surface?: 'cotton' | 'vinyl' | 'tape') {
  const key = color + roughness + metalness + surface
  let made = finishes.get(key)
  if (made) return made
  const map = surface && canvasMap(128, 64, c => {
    const r = random(845)
    c.fillStyle = '#ede7db'
    c.fillRect(0, 0, 128, 64)
    if (surface === 'cotton') {
      // Each bundle crosses over one neighbour, then under the next.
      for (let x = -64; x < 192; x += 16) for (const lean of [-64, 64]) {
        c.setLineDash([12, Math.sqrt(512) - 12])
        c.lineDashOffset = lean > 0 ? 6 : 6 - Math.sqrt(128)
        for (let thread = -4; thread <= 4; thread++) {
          const dark = lean > 0 && x % 64 === 0
          c.strokeStyle = dark ? '#563e2b' : '#ede1c9'
          if (Math.abs(thread) === 4) c.strokeStyle = dark ? '#35251b' : '#ab9675'
          else if (thread % 2) c.strokeStyle = dark ? '#795a40' : '#d5c5a9'
          c.lineWidth = 1.4
          c.beginPath()
          c.moveTo(x + thread * 1.8, 0)
          c.lineTo(x + thread * 1.8 + lean, 64)
          c.stroke()
        }
      }
    } else if (surface === 'tape') {
      c.fillStyle = '#51351c55'
      c.fillRect(0, 0, 128, 3)
      c.fillRect(0, 62, 128, 2)
    }
    c.setLineDash([])
    for (let i = 0; i < 650; i++) {
      c.fillStyle = r() < .6 ? '#40291830' : '#ffffff6a'
      c.fillRect(r() * 128, r() * 64, 1 + r() ** 5 * 23, 1)
    }
  })
  made = new T.MeshStandardMaterial({ color, roughness, metalness, map, bumpMap: map, bumpScale: .00018 })
  made.vertexColors = surface === 'cotton' || surface === 'vinyl'
  finishes.set(key, made)
  return made
}

// Close the cut end using the actual ring, including the lower detail phone mesh.
function cap(tube: T.TubeGeometry, start = false) {
  const { radialSegments, tubularSegments } = tube.parameters
  const base = start ? 0 : tubularSegments * (radialSegments + 1)
  const indices = Array.from(tube.index!.array)
  for (let i = 1; i < radialSegments - 1; i++) {
    const a = base + i
    if (start) indices.push(base, a, a + 1)
    else indices.push(base, a + 1, a)
  }
  tube.setIndex(indices)
}

const circle = 2 * Math.PI
type Winding = (angle: number) => T.Vector3

// Sweep tape along the cinched portion. Round both ends of the pack and
// let the stretched sides dip a little between adjacent jackets.
function bind(g: T.Group, at: Winding, a: number, count: number, radius: number, mat: T.Material) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const span = .008 / at(a + .01).distanceTo(at(a - .01)) * .02
  const rows = 4, steps = (count - 1) * 2, width = 2 * steps + 16
  for (let row = 0; row <= rows; row++) {
    const angle = a + span * (2 * row / rows - 1)
    const tangent = at(angle + .001).sub(at(angle - .001))
    const normal = new T.Vector3(-tangent.y, tangent.x, 0).normalize()
    const first = at(angle), last = at(angle + circle * (count - 1))
    const push = (t: number, side: number, depth: number) => {
      const p = first.clone().lerp(last, t).addScaledVector(normal, side)
      positions.push(p.x, p.y, p.z + depth)
      uv.push((positions.length / 3 - 1) % (width + 1) / width, row / rows)
    }
    for (const sign of [1, -1]) {
      for (let i = 0; i < steps; i++) {
        const t = sign > 0 ? i / steps : 1 - i / steps
        push(t, sign * (radius + (i % 2 ? .0001 : .00042)), 0)
      }
      for (let i = 0; i < 8; i++) {
        const b = i * Math.PI / 8, r = sign * (radius + .00042)
        push(sign > 0 ? 1 : 0, r * Math.cos(b), -r * Math.sin(b))
      }
    }
    push(0, radius + .00042, 0)
    if (row) for (let i = 0; i < width; i++) {
      const k = row * (width + 1) + i, j = k - width - 1
      indices.push(j, k, j + 1, k, k + 1, j + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, mat))
  const front = at(a + circle * (count - 1))
  front.z -= radius + .00042
  return front
}

// Darken only the sides facing a nearby turn. The loose loops below the
// bindings separate, so use the actual distance one revolution away.
function dressJacket(tube: T.TubeGeometry, curve: T.CatmullRomCurve3, cotton: boolean) {
  const { tubularSegments, radialSegments, radius } = tube.parameters
  const { normal, uv } = tube.attributes
  const colors = new Float32Array(normal.count * 3)
  const turn = 32 / (curve.points.length - 1)
  const repeats = curve.getLength() / (cotton ? 2 * circle * radius : .16)
  const n = new T.Vector3()
  for (let i = 0; i <= tubularSegments; i++) {
    const t = curve.getUtoTmapping(i / tubularSegments, 0)
    const here = curve.getPoint(t)
    const neighbours = [t - turn, t + turn].filter(u => u >= turn / 8 && u <= 1 - turn / 8)
      .map(u => curve.getPoint(u).sub(here))
    for (let j = 0; j <= radialSegments; j++) {
      const k = i * (radialSegments + 1) + j
      n.fromBufferAttribute(normal, k)
      let shade = 1
      for (const v of neighbours) {
        const distance = v.length()
        const facing = Math.max(0, n.dot(v) / distance)
        shade -= .64 * facing ** 3 * Math.min(1, (2 * radius / distance) ** 2)
      }
      colors.fill(Math.max(.25, shade), k * 3, k * 3 + 3)
      uv.setX(k, repeats * i / tubularSegments)
    }
  }
  tube.setAttribute('color', new T.BufferAttribute(colors, 3))
}

// Start square to the cut jacket and continue along the exit tangent
// of each inner sleeve with three fine, slightly splayed copper strands.
function strippedEnd(g: T.Group, tip: T.Vector3, radius: number, r: () => number) {
  for (const side of [-1, 1]) {
    const start = tip.clone()
    start.x += side * radius * .4
    const end = start.clone().add(new T.Vector3(side * (.003 + r() * .004), -.011 - r() * .009, -.002 * r()))
    const path = new T.QuadraticBezierCurve3(start, start.clone().setY(start.y - .007), end)
    const sleeve = new T.TubeGeometry(path, 10, radius * .36, 8)
    cap(sleeve)
    g.add(new T.Mesh(sleeve, finish(side < 0 ? '#413933' : '#973521', .48)))
    const along = path.getTangent(1)
    const across = new T.Vector3(-along.y, along.x, 0).normalize()
    const depth = across.clone().cross(along)
    for (let i = 0; i < 3; i++) {
      const angle = i * circle / 3
      const out = across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(depth, Math.sin(angle))
      const root = end.clone().addScaledVector(out, .00032)
      const cut = root.clone().addScaledVector(along, .005 + .004 * r()).addScaledVector(out, .0011 * r())
      const strand = new T.QuadraticBezierCurve3(root, root.clone().addScaledVector(along, .003), cut)
      const copper = new T.TubeGeometry(strand, 4, .00025, 5)
      cap(copper)
      g.add(new T.Mesh(copper, finish('#c47c4e', .43, .64)))
    }
  }
}

// Stall coordinates in metres. The dividing wall faces -Z below the radio shelf.
export function flexHank(g: T.Group, index: number, x: number, wall: number, size: number, lay: number[]) {
  const r = random(911 + index * 37)
  const cotton = index % 4 === 2
  const tone = ['#342e29', '#a43a27', '#cdb891', '#395d80'][index % 4]
  const flex = finish(tone, cotton ? .85 : .41, 0, cotton ? 'cotton' : 'vinyl')
  const radius = index % 4 === 3 ? .0026 : .0034
  const turns = 8 + index % 3, pitch = radius * 2 + .00065
  const top = 1.30 + .122 * lay[2], length = size * (2.15 + .5 * lay[0])
  const lean = (lay[1] - .5) * .17, phase = circle * r()
  const last = circle * (turns - 1)
  // Advance one jacket per revolution. Below the ties each turn has its own slack.
  const at: Winding = a => {
    const down = (1 - Math.cos(a)) / 2
    const free = Math.max(0, (down - .65) / .35) ** 2
    const slack = free * Math.sin(a * .37 + phase)
    const wide = size * (.46 + .48 * Math.sqrt(down) + .09 * slack)
    return new T.Vector3(x + wide * Math.sin(a) + length * down * lean + .009 * free * Math.cos(a * .22),
      top - length * (down + .093 * slack), wall - .012 - pitch * a / circle)
  }
  const points: T.Vector3[] = []
  for (let i = -3; i <= (turns - 1) * 32 + 3; i++) points.push(at(i * circle / 32))
  const tips: T.Vector3[] = []
  for (const s of [-1, 1]) {
    const root = s < 0 ? points[0] : points[points.length - 1]
    const reach = .44 + .32 * r()
    const end = new T.Vector3(x + s * size * (.08 + .25 * r()), top - length * reach, root.z - s * .006)
    const bend = new T.Vector3(x + s * size * (.35 + .15 * lay[s < 0 ? 1 : 3]), top - length * .24, root.z - s * .003)
    const straight = end.clone()
    straight.y += .021
    if (s < 0) points.unshift(end, straight, bend)
    else points.push(bend, straight, end)
    tips.push(end)
  }
  const curve = new T.CatmullRomCurve3(points)
  curve.arcLengthDivisions = points.length * 5
  const low = tier === 'low'
  const jacket = new T.TubeGeometry(curve, turns * (low ? 68 : 92), radius, low ? 8 : 10)
  dressJacket(jacket, curve, cotton)
  cap(jacket, true)
  cap(jacket)
  g.add(new T.Mesh(jacket, flex))
  const strip = random(317 + index)
  for (const tip of tips) strippedEnd(g, tip, radius, strip)

  const tape = finish(index % 3 ? '#d5c6a0' : '#272523', .56, 0, 'tape')
  bind(g, at, circle - 1.25 - r() * .32, turns - 1, radius, tape)
  const tie = bind(g, at, 1.26 + lay[3] * .32, turns - 1, radius, tape)
  if (index % 2 === 0) {
    const slip = shelfTag(['\u96fb\u7dda', '\u5929\u7dda', '\u82b1\u7dda'][index % 3], ['$2', '$3', '$1'][index % 3], .056)
    slip.position.copy(tie).add(new T.Vector3(.004, -.044, -.01))
    slip.rotation.y = Math.PI
    g.add(slip)
    wire(g, [tie.toArray(), [tie.x + .002, tie.y - .009, tie.z - .006], [tie.x + .004, tie.y - .030, tie.z - .01]],
      .00065, finish('#b79f78', .89))
  }
  const y = top - radius - .0046, z = at(last).z - .012
  const hook = wire(g, [[x, y, wall - .0003], [x, y, z + .016], [x, y, z], [x, y + .005, z - .006], [x, y + .019, z - .007]],
    .0038, finish('#66452d', .71, .48))
  cap(hook.geometry as T.TubeGeometry)

  const map = canvasMap(128, 128, c => {
    // The rear turns sit close to the wall. The front ones cast a softer,
    // wider shadow, especially where the bottom of the bundle fans out.
    for (let j = 0; j < turns - 1; j++) {
      const depth = j / (turns - 2)
      c.filter = 'blur(' + (2 + 5 * depth) + 'px)'
      c.strokeStyle = '#1c1009'
      c.globalAlpha = .23 - .15 * depth
      c.lineWidth = 2 * radius * 45 / size + 2 + depth * 4
      c.beginPath()
      for (let i = 0; i <= 64; i++) {
        const p = at((j + i / 64) * circle)
        c.lineTo(64 + (p.x - x) * 45 / size, 108 - (top - p.y) * 90 / length - 3 * depth)
      }
      c.stroke()
    }
  })
  const shade = new T.Mesh(new T.PlaneGeometry(size * 128 / 45, length * 128 / 90),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  shade.rotation.x = Math.PI
  shade.position.set(x + .003, top - length / 2 - .005, wall - .001 - index * .00005)
  shade.userData.contact = true
  g.add(shade)
}
