import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// Services slung overhead, in metres: runs of pipe and cable that cross without passing through one another,
// and the rag, tape and card that collect on them.

export type Run = { points: XYZ[], radius: number, path: T.CatmullRomCurve3, samples: T.Vector3[] }

// Holds every run already in place, so that each new one can be tried against them.
export function runField(gap = .002) {
  const runs: Run[] = []
  function shape(points: XYZ[], radius: number): Run {
    const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)), false, 'centripetal')
    return { points, radius, path, samples: path.getSpacedPoints(Math.max(8, Math.ceil(path.getLength() / .01))) }
  }
  const touches = (a: Run) => runs.some(b => {
    const near = (a.radius + b.radius + gap) ** 2
    return a.samples.some(p => b.samples.some(q => p.distanceToSquared(q) < near))
  })
  return {
    runs,
    // A run whose route is known goes in as it is.
    fix(radius: number, points: XYZ[]) {
      const run = shape(points, radius)
      runs.push(run)
      return run
    },
    // Take the first of the tries that clears everything already in place; none does, then leave the run out.
    place(radius: number, make: (attempt: number) => XYZ[], tries = 60) {
      for (let i = 0; i < tries; i++) {
        const run = shape(make(i), radius)
        if (!touches(run)) { runs.push(run); return run }
      }
      return null
    },
    // The height of the highest surface under a point, for things left lying on the pipes.
    topAt(x: number, z: number, reach = .06) {
      let top = -Infinity
      for (const run of runs) for (const p of run.samples)
        if (Math.abs(p.x - x) < reach && Math.abs(p.z - z) < reach) top = Math.max(top, p.y + run.radius)
      return top
    },
  }
}

// A straight run between bends: points close either side of each corner keep the smooth path from bulging.
export function bent(corners: XYZ[], ease = .06): XYZ[] {
  const out: XYZ[] = [corners[0]]
  for (let i = 1; i < corners.length; i++) {
    const a = new T.Vector3(...corners[i - 1]), b = new T.Vector3(...corners[i]), length = a.distanceTo(b)
    const e = Math.min(ease, length * .3) / length
    for (const t of [e, .34, .66, 1 - e]) out.push(a.clone().lerp(b, t).toArray() as XYZ)
    if (i === corners.length - 1) out.push(corners[i])
  }
  return out
}

export function tube(o: T.Object3D, run: Run, material: T.Material) {
  const low = tier === 'low', length = run.path.getLength()
  const geometry = new T.TubeGeometry(run.path, Math.ceil(length * (low ? 14 : 36)), run.radius, low ? 5 : 10)
  const uv = geometry.attributes.uv, grain = material.userData.grain ?? .4
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * length / grain, uv.getY(i) * .5)
  const mesh = new T.Mesh(geometry, material)
  o.add(mesh)
  return mesh
}

const cloths = new Map<string, T.MeshStandardMaterial>()
// Dirty cloth, paper or film: a weave, blotches of damp and grime, in the given tone.
export function soiled(tone: string, roughness = .95) {
  const key = tone + roughness
  let made = cloths.get(key)
  if (made) return made
  const r = random(Math.round(new T.Color(tone).getHex() % 9967) + 3)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 3) {
      c.fillStyle = 'rgba(255,248,230,.07)'; c.fillRect(i, 0, 1, 256)
      c.fillStyle = 'rgba(40,30,18,.08)'; c.fillRect(0, i, 256, 1)
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 256, far = 6 + r() * r() * 50, g = c.createRadialGradient(x, y, 0, x, y, far)
      g.addColorStop(0, `rgba(66,48,26,${.08 + r() * .24})`); g.addColorStop(1, 'rgba(66,48,26,0)')
      c.fillStyle = g; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 110; i++) {
      c.strokeStyle = i % 2 ? 'rgba(255,250,236,.3)' : 'rgba(58,44,28,.26)'
      c.lineWidth = .6 + r() * 2
      const x = r() * 256, y = r() * 256
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 50, y + (r() - .5) * 50); c.stroke()
    }
  })
  made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness, side: T.DoubleSide })
  cloths.set(key, made)
  return made
}

// Cloth or plastic screwed up and wedged: a lumpy solid with sharp folds, centred on its origin.
export function wad(size: XYZ, material: T.Material, seed: number) {
  const r = random(seed), geometry = new T.IcosahedronGeometry(1, tier === 'low' ? 2 : 5)
  const waves = Array.from({ length: 6 }, () => ({ d: new T.Vector3(r() - .5, r() - .5, r() - .5).normalize(), k: 3 + r() * 7, p: r() * 6.3 }))
  const at = geometry.attributes.position, p = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const fold = waves.reduce((sum, w) => sum + Math.abs(Math.sin(p.dot(w.d) * w.k + w.p)), 0) / waves.length
    p.multiplyScalar(.45 + fold * .85)
    at.setXYZ(i, p.x * size[0] / 2, p.y * size[1] / 2, p.z * size[2] / 2)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// Tape or rag wound round a run for part of its length, lapped and coming loose, with an end hanging.
export function wrapping(o: T.Object3D, run: Run, from: number, to: number, material: T.Material, seed: number, { thick = .006, tail = 0 } = {}) {
  const r = random(seed), along = 26, round = 14, positions: number[] = [], uvs: number[] = [], index: number[] = []
  const frames = run.path.computeFrenetFrames(along, false)
  for (let i = 0; i <= along; i++) {
    const t = from + (to - from) * i / along, at = run.path.getPointAt(t)
    // Frames for the whole path, read at the matching place.
    const n = frames.normals[Math.round(t * along)], b = frames.binormals[Math.round(t * along)]
    const tangent = run.path.getTangentAt(t), side = n.clone().addScaledVector(tangent, -n.dot(tangent)).normalize()
    const other = tangent.clone().cross(side)
    if (other.dot(b) < 0) other.negate()
    const lap = (i % 4) / 4
    for (let k = 0; k <= round; k++) {
      const a = k / round * Math.PI * 2
      const out = run.radius + .0015 + thick * (.25 + .5 * lap + .5 * Math.abs(Math.sin(a * 2 + i * .9 + seed)) * r())
      const p = at.clone().addScaledVector(side, Math.cos(a) * out).addScaledVector(other, Math.sin(a) * out)
      positions.push(p.x, p.y, p.z)
      uvs.push(i / along, k / round)
      if (i < along && k < round) {
        const q = i * (round + 1) + k
        index.push(q, q + 1, q + round + 1, q + 1, q + round + 2, q + round + 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  o.add(new T.Mesh(geometry, material))
  if (tail) {
    const at = run.path.getPointAt(from + (to - from) * (.3 + r() * .4))
    strip(o, [at.x, at.y - run.radius, at.z], .022 + r() * .02, tail, material, seed + 1)
  }
}

// A narrow torn strip hanging from its top end, twisting as it falls.
export function strip(o: T.Object3D, top: XYZ, width: number, length: number, material: T.Material, seed: number) {
  const r = random(seed), geometry = new T.PlaneGeometry(width, length, 4, 16), at = geometry.attributes.position
  const turn = r() * 6, drift = (r() - .5) * .05
  for (let i = 0; i < at.count; i++) {
    const v = .5 - at.getY(i) / length, u = at.getX(i)
    const a = Math.sin(v * 4 + turn) * .9
    const ragged = 1 - .35 * v * Math.abs(Math.sin(v * 19 + u * 140 + turn))
    at.setXYZ(i, u * ragged * Math.cos(a) + drift * v * v, -v * length - (v > .99 ? Math.abs(u) * r() : 0), u * ragged * Math.sin(a) * .5)
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...top)
  o.add(mesh)
  return mesh
}

// A stiff sheet of card or film, torn round its edge and creased, standing on its bottom edge at the origin.
export function tornSheet(width: number, height: number, material: T.Material, seed: number) {
  const r = random(seed), geometry = new T.PlaneGeometry(width, height, 14, 18), at = geometry.attributes.position
  const jag = Array.from({ length: 40 }, () => r())
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i) / width, y = Math.max(0, at.getY(i) / height + .5)
    const fold = Math.abs(x - .09 - (y - .5) * .24) * .16 + Math.max(0, y - .66) * (x > 0 ? .5 : .12)
    if (Math.abs(x) > .49) x *= .86 + jag[Math.round(y * 6)] * .2
    if (y > .99) y *= .78 + jag[20 + Math.round((x + .5) * 5)] * .28
    at.setXYZ(i, x * width * (.55 + .45 * Math.min(1, y * 1.7)), y * height - Math.max(0, x) * y * height * .2,
      fold * width + Math.sin(x * 23 + y * 11) * .004)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}
