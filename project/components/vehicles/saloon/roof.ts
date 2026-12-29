import * as T from 'three'

// The saloon in build.py ends each pillar just below the end of a horizontal rail.
// Join their end rings before projecting the paint. Work on the expanded triangles
// so a cap can be removed without losing the vertices used by its neighbours.
type Rim = { centre: T.Vector3, axis: T.Vector3, radius: number }
type Match = { rim: Rim, slot: number, position: T.Vector3, normal: T.Vector3 }

const lean = (y: number) => .72 - .14 * (y - .93) / .468

function corner(x: number, side: number) {
  const front = x > 0
  const rail = {
    centre: new T.Vector3(x, 1.31, side * (lean(1.334) + .002)),
    axis: new T.Vector3(-1, 0, 0), radius: .03,
  }
  // Last sample before the pillar end, at v = .92 on both detail levels.
  const y = 1.33 - .08 * (front ? .405 : .355)
  const dx = .08 * (front ? .64 : -.52) + Math.sign(x) * .012 * Math.sin(.92 * Math.PI)
  const previous = new T.Vector3(x + dx, y - .008, side * lean(y))
  const centre = new T.Vector3(x, 1.306, side * (lean(1.306) + .002))
  const pillar = {
    centre, axis: centre.clone().sub(previous).normalize(), radius: front ? .03 : .032,
  }
  return { rail, pillar }
}

function onRim(p: T.Vector3, rim: Rim, joint: T.Vector3, count: number): Match | undefined {
  const delta = p.clone().sub(rim.centre)
  if (Math.abs(delta.length() - rim.radius) > .0001 || Math.abs(delta.dot(rim.axis)) > .0001) return

  // Measure both rings from +Z so the reversed rear pillar has the same winding.
  const across = new T.Vector3(-rim.axis.z / rim.axis.x, 0, 1).normalize()
  const up = across.clone().cross(rim.axis).multiplyScalar(Math.sign(rim.axis.x))
  const step = 2 * Math.PI / count
  const slot = Math.round(Math.atan2(delta.dot(up), delta.dot(across)) / step)
  const height = Math.sin(slot * step), width = Math.cos(slot * step)
  // A shallow oval turns down from the roof pressing to the window header.
  const position = joint.clone().add(new T.Vector3(0, .024 * height, .030 * width))
  const normal = new T.Vector3(0, height / .024, width / .030).normalize()
  return { rim, slot: (slot + count) % count, position, normal }
}

export function joinRoof(g: T.BufferGeometry, low: boolean) {
  const count = low ? 4 : 8
  const p = g.attributes.position, n = g.attributes.normal
  if (!(p instanceof T.BufferAttribute && n instanceof T.BufferAttribute)) return
  const matches = new Map<number, Match>()
  const caps = new Set<number>()
  for (const x of [.36, -.88]) for (const side of [-1, 1]) {
    const { rail, pillar } = corner(x, side)
    const slots = new Map([[rail, new Set<number>()], [pillar, new Set<number>()]])
    const point = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i) - x) > .04 || p.getY(i) < 1.27 || side * p.getZ(i) < .56) continue
      point.fromBufferAttribute(p, i)
      const hit = onRim(point, rail, rail.centre, count) ?? onRim(point, pillar, rail.centre, count)
      if (!hit) continue
      matches.set(i, hit)
      slots.get(hit.rim)!.add(hit.slot)
    }
    // Leave a different export intact if the section or triangulation changes.
    for (const seen of slots.values()) if (seen.size !== count) return
  }
  for (let i = 0; i < p.count; i += 3) {
    const rim = matches.get(i)?.rim
    if (rim && rim === matches.get(i + 1)?.rim && rim === matches.get(i + 2)?.rim) caps.add(i)
  }
  if (caps.size !== 8 * (count - 2)) return
  for (const [i, { position, normal }] of matches) {
    p.setXYZ(i, position.x, position.y, position.z)
    n.setXYZ(i, normal.x, normal.y, normal.z)
  }
  for (const attribute of [p, n]) {
    let dst = 0
    for (let i = 0; i < p.count; i += 3) {
      if (caps.has(i)) continue
      for (let j = 0; j < 3; j++) attribute.copyAt(dst++, attribute, i + j)
    }
    g.setAttribute(attribute === p ? 'position' : 'normal', new T.BufferAttribute(attribute.array.slice(0, dst * 3), 3))
  }
}

// The black window header in side_glass rises 12-14 mm above the roof edge.
// End it at the rail centreline, keeping the same inward slope as the glass.
export function lowerHeader(g: T.BufferGeometry) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i)
    const top = p.getX(i) < 0 ? 1.348 : 1.346
    if (Math.abs(y - top) > .0001 || Math.abs(Math.abs(z) - (lean(y) - .001)) > .0001) continue
    p.setY(i, 1.31)
    p.setZ(i, Math.sign(z) * (lean(1.31) - .001))
  }
}
