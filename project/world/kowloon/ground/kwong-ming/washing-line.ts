import * as T from 'three'
import { laundry } from './line-laundry'
import { random } from '../../../../../engine/objects'
import { contact } from '../../../../components/props/rubbish/contact'
import { puddle } from '../../../../components/props/ground'
import { bake, block, line, mottled, stick, vec } from './roof-kit'

// P54: a singlet and two pairs of briefs pegged on a sagging roof line, with slack lines running behind
// between two pipe posts that carry old aerials. Stands on y = 0, faces +Z. Copies no pixels.

// The front line, from post to post, and how far it hangs.
const ends = { a: vec(-1.02, 1.93, 0), b: vec(1.04, 1.83, 0), sag: .17 }
// The taut part leaves the front of each turn, tangent to the pipe.
const cordZ = .031
const lineY = (x: number) => {
  const t = (x - ends.a.x) / (ends.b.x - ends.a.x)
  return T.MathUtils.lerp(ends.a.y, ends.b.y, t) - ends.sag * 4 * t * (1 - t)
}

export function washingLine() {
  const all = new T.Group(), built = new T.Group(), r = random(54)
  const rope = mottled(54, '#8c8474', '#4e483d', '#c6bba4', { size: 128, roughness: .9 })
  const wire = new T.MeshStandardMaterial({ color: '#4a4448', roughness: .6, metalness: .4 })
  const iron = mottled(11, '#3c3834', '#161413', '#8a6c50', { size: 128, roughness: .6, metalness: .5 })
  const rust = mottled(518, '#5a382a', '#21130c', '#9a6444', { size: 128, roughness: .65, metalness: .4 })
  const alloy = mottled(15, '#989690', '#55524c', '#c4c2ba', { size: 128, roughness: .55, metalness: .6 })
  const cement = mottled(17, '#8a877e', '#45423c', '#b8b4a8', { size: 128, runs: 10 })
  const wood = mottled(21, '#a07a50', '#4a3420', '#c8a878', { size: 64 })

  laundry(built, lineY, cordZ)
  // A pair of tapered jaws, relieved around the cord and sprung above it.
  const jaw = (gap: number) => {
    const profile = new T.Shape([
      [gap, -.013], [.016, -.011], [.011, .015], [.022, .061], [.014, .062],
      [.005, .019], [.005, .008], [gap, .004], [gap, -.013],
    ].map(([z, y]) => new T.Vector2(z, y)))
    return new T.ExtrudeGeometry(profile, {
      depth: .011, bevelSize: .0005, bevelThickness: .0005, bevelSegments: 2,
    }).translate(0, 0, -.0055).rotateY(-Math.PI / 2)
  }
  const bareJaw = jaw(.0064), clothJaw = jaw(.0097)
  const peg = (x: number, y: number, z: number, scale: number) => {
    const clip = new T.Group()
    clip.position.set(x, y, z)
    clip.scale.setScalar(scale)
    clip.rotation.z = (r() - .5) * .24
    for (const side of [-1, 1]) {
      const half = new T.Mesh(side > 0 && scale === 1 ? clothJaw : bareJaw, wood)
      if (side < 0) half.rotation.y = Math.PI
      clip.add(half)
    }
    const turns = Array.from({ length: 49 }, (_, i) => {
      const angle = i * Math.PI / 6
      return vec((i - 24) * .00021, .015 + .0034 * Math.cos(angle), .0034 * Math.sin(angle))
    })
    clip.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(turns), 48, .0011, 5), wire))
    built.add(clip)
  }
  for (const x of [-.715, -.385, -.115, .275, .425, .815]) peg(x, lineY(x), cordZ, 1)
  // The front line itself, knotted round each post with its tail left hanging.
  const curve = Array.from({ length: 25 }, (_, i) => {
    const x = T.MathUtils.lerp(ends.a.x, ends.b.x, i / 24)
    return vec(x, lineY(x), cordZ)
  })
  built.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 72, .0058, 6), rope))
  // Smaller pegs left on the slack rear wires.
  for (const [y, z, sag] of [[1.62, -.3, .09], [1.42, -.5, .06], [1.2, -.62, .12], [1.0, -.22, .07]]) {
    const west = ends.a.x + .009, east = ends.b.x - .009
    const a = vec(west, y + .05, z), b = vec(east, y - .03, z)
    line(built, a, b, sag, .0032, wire)
    const t = .2 + r() * .6, at = a.clone().lerp(b, t)
    peg(at.x, at.y - sag * 2 * t * (1 - t), z, .55)
  }

  // Two pipe posts set in cement, cross arms carrying the back wires, and a stay to a concrete anchor.
  for (const [x, tall, side] of [[-1.02, 2.14, -1], [1.04, 2.24, 1]]) {
    stick(built, vec(x, .1202, 0), vec(x, .2499, 0), .025, rust, 10)
    stick(built, vec(x, tall - .2999, 0), vec(x, tall, 0), .025, rust, 10)
    stick(built, vec(x, .25, 0), vec(x, tall - .3, 0), .0255, iron, 10)
    for (const height of [1.0, 1.2, 1.42, 1.62]) {
      const y = height + (side < 0 ? .05 : -.03)
      stick(built, vec(x, y, -.0255), vec(x, y, -.65), .009, iron, 8)
    }
    block(built, x, .06, 0, .3, .12, .3, cement).rotation.y = r() * .6
    stick(built, vec(x + side * .026, 1.6, 0), vec(x + side * .42, .041, .12), .0035, wire, 4)
    block(built, x + side * .42, .02, .12, .09, .04, .09, cement)
    const top = side < 0 ? ends.a : ends.b
    for (const lift of [-.014, .014]) {
      const turn = new T.Mesh(new T.TorusGeometry(.031, .0055, 8, 24).rotateX(Math.PI / 2), rope)
      turn.position.set(x, top.y + lift, 0)
      built.add(turn)
    }
    const wrap = new T.TorusGeometry(cordZ, .0058, 8, 18, Math.PI * 1.5).rotateX(Math.PI / 2)
    wrap.rotateY(side < 0 ? -Math.PI / 2 : Math.PI)
    const knot = new T.Mesh(wrap, rope)
    knot.position.set(x, top.y, 0)
    built.add(knot)
    line(built, vec(x + side * .031, top.y - .0241, 0), vec(x + side * .05, top.y - .28, .05), -.02, .0045, rope)
  }
  // Old aerials still clamped to the posts, long since out of use.
  for (const [post, from, to] of [
    [1.04, vec(.74, 2.12, -.08), vec(1.3, 2.3, -.08)],
    [-1.02, vec(-1.3, .72, -.08), vec(-.74, .5, -.08)],
  ] as const) {
    stick(built, from, to, .011, alloy, 6)
    // The bracket meets the back of the pipe and the elements sit behind the boom.
    const centre = from.clone().lerp(to, (post - from.x) / (to.x - from.x))
    block(built, post, centre.y, -.0473, .033, .032, .0434, rust)
    for (let i = 0; i < 9; i++) {
      const at = from.clone().lerp(to, i / 8), h = .1 - i * .004
      at.z -= .0165
      stick(built, at.clone().add(vec(0, -h, 0)), at.clone().add(vec((r() - .5) * .02, h, 0)), .0055, alloy, 4)
    }
  }

  // The basin the washing came up in, with one twisted piece still in it, and the drips under the line.
  const enamel = mottled(555, '#e0ded0', '#5a4a38', '#fafaf0', { size: 128, roughness: .25 })
  const blue = mottled(556, '#2c4a7a', '#101c34', '#6a8ab8', { size: 64, roughness: .3 })
  const spin = (profile: number[][], material: T.Material) => {
    const points = profile.map(([radius, y]) => new T.Vector2(radius, y))
    const piece = new T.Mesh(new T.LatheGeometry(points, 32), material)
    piece.position.set(.55, 0, .22)
    built.add(piece)
  }
  spin([[0, 0], [.16, 0], [.17, .004], [.18, .016], [.25, .13]], enamel)
  spin([[.25, .13], [.26, .13], [.265, .134], [.263, .14], [.255, .142], [.245, .135]], blue)
  spin([[.245, .135], [.174, .02], [.16, .008], [0, .008]], enamel)
  const wrung = mottled(558, '#6a8494', '#2a3440', '#a8c0cc', { size: 64 })
  // Leave more than one cloth diameter between successive turns.
  const twist = Array.from({ length: 30 }, (_, i) => {
    const angle = i * .4, radius = .143 - i * .0039
    return vec(.55 + Math.cos(angle) * radius, .035 + .009 * Math.sin(angle * 2) ** 2, .22 + Math.sin(angle) * radius)
  })
  built.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(twist), 90, .026, 9), wrung))
  all.add(bake(built))
  contact(all, .62, .62).position.set(.55, .006, .22)
  for (const [x, z] of [[-1.02, 0], [1.04, 0]]) contact(all, .5, .5).position.set(x, .005, z)
  for (const [x, wide, long, seed] of [[-.55, .55, .28, 3], [.16, .36, .2, 8]]) {
    const wet = puddle(wide, long, seed)
    wet.position.set(x, 0, .02)
    all.add(wet)
  }
  return all
}
