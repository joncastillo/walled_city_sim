import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { bake, block, line, mottled, stick, vec } from './roof-kit'
import { aerialLeads } from './aerial-leads'

// P49: a lashed stand of leaning poles crowded with yagi aerials, mesh reflectors and slack cable, as
// households added their own year after year. Stands on y = 0, faces +Z. Its leads are in aerial-leads.ts.
// Copies no pixels.

const UP = new T.Vector3(0, 1, 0)
// Where a pole's two lengths are sleeved together, as a share of its height; below it the pipe is thicker.
const JOINT = .62
const girth = (t: number) => t > JOINT ? .032 : .045

// The diamond wire mesh of a reflector screen, open between the wires.
function screenFinish() {
  const map = canvasMap(128, 128, c => {
    c.clearRect(0, 0, 128, 128)
    c.strokeStyle = '#aaa69a'; c.lineWidth = 2.2
    for (let i = -128; i <= 256; i += 16) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.stroke()
      c.beginPath(); c.moveTo(i, 128); c.lineTo(i + 128, 0); c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, alphaTest: .35, side: T.DoubleSide, roughness: .5, metalness: .5 })
}

export function aerialMasts(seed = 49) {
  const all = new T.Group(), r = random(seed)
  // Old galvanised pipe breaking into rust, and pipe that has rusted right through its paint.
  const iron = mottled(21, '#98968e', '#6e3a1c', '#c2c0b6', { size: 256, blots: 420, roughness: .65, metalness: .35 })
  const rust = mottled(22, '#6c412a', '#33211a', '#96918a', { size: 256, blots: 380, roughness: .8, metalness: .25 })
  // Aluminium bright from the box, dulled by the salt air, and browned at the oldest.
  const alloys = [
    mottled(12, '#c8cacc', '#7a7d82', '#f4f6f8', { size: 128, roughness: .35, metalness: .75 }),
    mottled(15, '#989690', '#55524c', '#c4c2ba', { size: 128, roughness: .6, metalness: .55 }),
    mottled(16, '#8c7c68', '#4c3624', '#bcb4a4', { size: 128, roughness: .7, metalness: .45 }),
  ]
  const black = mottled(23, '#191a1b', '#0a0a0b', '#5c5a54', { size: 64, roughness: .55 })
  const grey = mottled(24, '#807e74', '#4a3a2a', '#aaa89e', { size: 128, runs: 14, roughness: .65 })
  const rope = mottled(25, '#a89a78', '#4e4230', '#cfc4a4', { size: 64, roughness: .95 })
  const cement = mottled(17, '#8a877e', '#45423c', '#b8b4a8', { size: 128, runs: 10 })
  const brick = mottled(18, '#8a5240', '#46261c', '#b47c64', { size: 64 })
  const screen = screenFinish()

  const leads = aerialLeads(all, r)

  // A length of pipe or angle, its skin repeating along it at true scale instead of being drawn out like grain.
  function pipe(p: T.Object3D, a: T.Vector3, b: T.Vector3, radius: number, skin: T.Material, sides = 8) {
    const before = p.children.length
    stick(p, a, b, radius, skin, sides)
    const uv = (p.children[before] as T.Mesh).geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * a.distanceTo(b) / .3)
  }

  // A wrapping of turns round a pole where something is tied on, with the loose end left hanging.
  function lashing(at: T.Vector3, axis: T.Vector3, radius: number) {
    const tie = [rope, rust, black][Math.floor(r() * 3)], turns = 4 + Math.floor(r() * 3)
    const dir = axis.clone().normalize()
    // One cord wound by hand: the turns crowd and gape, and ride over each other.
    const side = new T.Vector3().crossVectors(dir, vec(0, 0, 1)).normalize(), front = new T.Vector3().crossVectors(side, dir)
    const thick = .0045 + r() * .002
    const wound = [...Array(turns * 8 + 1)].map((_, i) => {
      const a = i / 8 * 6.283, out = radius + thick + r() * .004
      return at.clone().addScaledVector(dir, (i / 8 - turns / 2) * thick * 2.3 + (r() - .5) * .006)
        .addScaledVector(front, Math.cos(a) * out).addScaledVector(side, Math.sin(a) * out)
    })
    all.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(wound), turns * 10, thick, 4), tie))
    const end = at.clone().add(vec((r() - .5) * .16, -.1 - r() * .18, radius + .02))
    end.y = Math.max(end.y, .01)
    line(all, at.clone().add(vec(0, 0, radius + .01)), end, -.02, .0035, tie)
    leads.weep(at.clone().addScaledVector(dir, -turns * .0085), dir, radius)
  }

  type Pole = [T.Vector3, T.Vector3]
  const on = ([foot, head]: Pole, t: number) => foot.clone().lerp(head, t)
  const axisOf = ([foot, head]: Pole) => head.clone().sub(foot).normalize()

  // A yagi: boom, doubled reflector, folded dipole with its box, and directors, some knocked out of true.
  // Given a pole, the boom is clamped beside it, never through it.
  function yagi(at: T.Vector3, long: number, yaw: number, tilt: number, clamp?: { pole: Pole, t: number }) {
    const a = new T.Group()
    const skin = alloys[Math.floor(r() * r() * 3)]
    stick(a, vec(-long / 2, 0, 0), vec(long / 2, 0, 0), .014, skin)
    const count = 7 + Math.floor(r() * 6), wide = .2 + r() * .09
    for (const lift of [-.055, .055]) {
      stick(a, vec(-long / 2, lift, -wide * 1.15), vec(-long / 2, lift, wide * 1.15), .009, skin, 4)
    }
    stick(a, vec(-long / 2, -.06, 0), vec(-long / 2, .06, 0), .008, skin, 4)
    // The folded dipole: a long flat loop with the feed box at its middle.
    const fed = -long / 2 + long * .16
    for (const lift of [0, .034]) stick(a, vec(fed, lift, -wide), vec(fed, lift, wide), .007, skin, 5)
    for (const z of [-wide, wide]) stick(a, vec(fed, 0, z), vec(fed, .034, z), .007, skin, 4)
    block(a, fed, -.012, 0, .05, .05, .075, black)
    for (let i = 2; i < count; i++) {
      if (r() < .05) continue
      const x = -long / 2 + i / (count - 1) * long, h = wide * (.92 - .42 * i / count)
      block(a, x, 0, 0, .032, .032, .032, grey)
      for (const s of [-1, 1]) {
        const bent = r() < .07
        stick(a, vec(x, 0, 0), vec(x + (bent ? (r() - .5) * .09 : 0), bent ? -h * .65 : (r() - .5) * .008, s * h * (bent ? .75 : 1)), .0085, skin, 4)
      }
    }
    block(a, 0, 0, 0, .075, .055, .055, iron)
    a.position.copy(at); a.rotation.set(.45 + (r() - .5) * .8, yaw, tilt)
    if (clamp) {
      const axis = axisOf(clamp.pole), radius = girth(clamp.t)
      // Behind the pole, clear of the bunch of leads that runs down its front.
      const out = new T.Vector3().crossVectors(axis, vec(1, 0, 0).applyEuler(a.rotation)).normalize()
      if (out.z > 0) out.negate()
      a.position.addScaledVector(out, radius + .032)
      for (const d of [-.026, .026]) {
        const bolt = new T.Mesh(new T.TorusGeometry(radius + .003, .004, 4, 12), rust)
        bolt.position.copy(at).addScaledVector(axis, d)
        bolt.quaternion.setFromUnitVectors(vec(0, 0, 1), axis)
        all.add(bolt)
      }
      leads.weep(at.clone().addScaledVector(axis, -.035), axis, radius)
    }
    all.add(a)
    // The down lead leaves the feed box in a drip loop and joins the bunch on its pole.
    a.updateMatrix()
    const feed = vec(fed, -.04, 0).applyMatrix4(a.matrix)
    const to = clamp ? on(clamp.pole, clamp.t - .06).add(vec(0, 0, girth(clamp.t) + .034)) : at.clone().add(vec(0, -.06, .05))
    leads.slack(feed, to, .08 + r() * .14, .0065)
  }

  // A mesh reflector bent to a shallow trough, with its frame and the bow-tie element standing before it.
  function reflector(at: T.Vector3, w: number, h: number, yaw: number) {
    const a = new T.Group()
    const geo = new T.PlaneGeometry(w, h, 10, 1), p = geo.attributes.position, uv = geo.attributes.uv
    const bend = (x: number) => (x / w) ** 2 * w * .55
    for (let i = 0; i < p.count; i++) {
      p.setZ(i, bend(p.getX(i)))
      uv.setXY(i, uv.getX(i) * w * 2.6, uv.getY(i) * h * 2.6)
    }
    geo.computeVertexNormals()
    screen.map!.wrapS = screen.map!.wrapT = T.RepeatWrapping
    a.add(new T.Mesh(geo, screen))
    for (const y of [-h / 2, 0, h / 2]) for (let i = 0; i < 6; i++) {
      const x = -w / 2 + i / 6 * w
      stick(a, vec(x, y, bend(x)), vec(x + w / 6, y, bend(x + w / 6)), y ? .009 : .006, alloys[1], 4)
    }
    for (const x of [-w / 2, w / 2]) stick(a, vec(x, -h / 2, bend(x)), vec(x, h / 2, bend(x)), .009, alloys[1], 4)
    stick(a, vec(0, 0, -.03), vec(0, 0, .14), .012, iron, 5)
    for (const s of [-1, 1]) for (const y of [-.07, .07]) stick(a, vec(0, 0, .14), vec(s * .13, y, .14), .006, alloys[0], 4)
    a.position.copy(at); a.rotation.y = yaw
    all.add(a)
    return vec(0, 0, -.03).applyAxisAngle(UP, yaw).add(at)
  }

  // What holds a pole up on a flat roof: a tin of set cement, or bricks wedged about the foot.
  function footing(at: T.Vector3, i: number) {
    if (i % 2) {
      const tin = new T.Mesh(new T.CylinderGeometry(.11, .11, .24, 12, 1, true), rust)
      tin.position.set(at.x, .12, at.z)
      const fill = new T.Mesh(new T.CircleGeometry(.108, 12).rotateX(-Math.PI / 2), cement)
      fill.position.set(at.x, .22, at.z)
      all.add(tin, fill)
      for (const y of [.012, .08, .235]) {
        const rim = new T.Mesh(new T.TorusGeometry(.11, .008, 4, 14).rotateX(Math.PI / 2), iron)
        rim.position.set(at.x, y, at.z)
        all.add(rim)
      }
    } else {
      block(all, at.x, .035, at.z, .34, .07, .3, cement)
      // Three bricks wedged in a triangle round the foot, standing on the slab and clear of each other.
      const turn = r() * 6.3
      for (let k = 0; k < 3; k++) {
        const a = turn + k * 2.094
        block(all, at.x + Math.sin(a) * .103, .1035, at.z + Math.cos(a) * .103, .17, .065, .09, brick).rotation.y = a
      }
    }
  }

  // Two poles knocked far off true, crossing the rest.
  for (const [foot, head, radius] of [[vec(-1.3, 0, .3), vec(.5, 4.6, 0), .04], [vec(1.2, 0, -.2), vec(.1, 3.9, .2), .035]] as const) {
    pipe(all, foot, head, radius, rust)
    // The tin is set round the pole where it leaves the cement, so that it does not cut the wall.
    footing(foot.clone().lerp(head, .12 / head.y), 1)
    lashing(foot.clone().lerp(head, .55), head.clone().sub(foot), radius)
  }
  const poles: Pole[] = []
  for (const [i, [x, lean, tall]] of [[-.75, .5, 4.9], [-.25, .25, 5.4], [.25, -.2, 4.4], [.6, .1, 5.6], [1.05, -.35, 3.6], [-1.25, .2, 4.2]].entries()) {
    const foot = vec(x, 0, (r() - .5) * .7), head = vec(x + lean, tall, foot.z + (r() - .5) * .4)
    const pole: Pole = [foot, head], axis = axisOf(pole), joint = on(pole, JOINT)
    poles.push(pole)
    // Two lengths of pipe sleeved together. A pole on bricks starts on top of its slab.
    pipe(all, i % 2 ? foot : on(pole, .072 / tall), joint, .045, i % 3 ? iron : rust, 10)
    pipe(all, joint.clone().addScaledVector(axis, -.06), head, .032, i % 2 ? iron : alloys[2], 10)
    lashing(joint, axis, .045)
    footing(on(pole, .12 / tall), i)
    block(all, head.x, head.y + .015, head.z, .08, .03, .08, rust)
    for (let k = 0; k < 6; k++) {
      const t = 1 - k * (.08 + r() * .06) - .025, at = on(pole, t)
      yagi(at, .8 + r() * 1.1, (r() - .5) * 2, (r() - .5) * .9, { pole, t })
      lashing(on(pole, t - .09 / tall), axis, girth(t - .09 / tall))
    }
    if (r() > .35) {
      const t = .55 + r() * .3
      const back = reflector(on(pole, t).add(vec(.22, 0, .12)), .48 + r() * .3, .34 + r() * .2, (r() - .5) * .9)
      pipe(all, on(pole, t), back, .011, iron, 5)
    }
    // The bunch of down leads, tied along the front of the pole from the top aerial to near the foot.
    leads.bunch([.95, .8, JOINT, .45, .28, .12].map(t => on(pole, t).add(vec(0, 0, girth(t) + .033))), 3 + i % 2, .0062)
  }
  // Angle iron braces from each pole to its neighbour, tied at both ends, and two rails across the whole stand.
  const row = [5, 0, 1, 2, 3, 4].map(i => poles[i])
  const behind = (pole: Pole, t: number, clear: number) => on(pole, t).add(vec(0, 0, -girth(t) - clear))
  for (let i = 0; i < row.length - 1; i++) for (const low of [.12, .42]) {
    const t = low + r() * .16, u = low + r() * .16, [a, b] = i % 2 ? [row[i], row[i + 1]] : [row[i + 1], row[i]]
    pipe(all, behind(a, t, .012), behind(b, u, .012), .011, rust, 4)
    lashing(on(a, t), axisOf(a), girth(t))
    lashing(on(b, u), axisOf(b), girth(u))
  }
  for (const [y, z] of [[1.35, .24], [2.9, -.2]]) {
    pipe(all, vec(-1.35, y, z), vec(1.3, y + .12, z), .022, rust, 6)
    for (const pole of poles) {
      const t = y / pole[1].y
      lashing(on(pole, t), axisOf(pole), girth(t) + .002)
    }
  }
  // The long aerials over the top and out at the sides, each on an arm from a pole.
  for (const [x, y, long, yaw, tilt, from, t] of [[-1, 5.5, 2.1, .2, .3, 1, .82], [.3, 5.9, 2.4, -.3, -.15, 3, .9], [1.1, 5.1, 1.7, .5, .45, 3, .82], [-.3, 4.8, 1.9, -.8, -.4, 1, .78],
    [-1.3, 4.6, 1.6, 0, .1, 0, .84], [1.3, 4.2, 1.5, .1, -.2, 4, .97], [-1.2, 3, 1.3, -.1, .35, 5, .6], [1.2, 2.4, 1.2, .2, .15, 4, .55]] as const) {
    const at = vec(x, y, .45), root = on(poles[from], t)
    yagi(at, long, yaw, tilt)
    pipe(all, root, at, .016, iron, 6)
    lashing(root, axisOf(poles[from]), girth(t))
    leads.slack(at.clone().add(vec(0, -.06, .05)), root.clone().add(vec(0, -.05, girth(t) + .034)), .1 + r() * .2, .0065)
  }
  for (let i = 0; i < 40; i++) {
    const pole = poles[i % poles.length], t = .2 + r() * .7, at = on(pole, t)
    if (i % 2) {
      const out = at.clone().add(vec((r() - .5) * .5, (r() - .5) * .1, -.1 - r() * .2))
      yagi(out, .3 + r() * .4, (r() - .5) * 3, (r() - .5) * 1.4)
      pipe(all, at, out, .009, rust, 4)
    } else if (i % 4) leads.coil(at.clone().add(vec((r() - .5) * .03, 0, girth(t) + .045)), 3 + i % 3)
    else {
      // A splitter or amplifier box strapped to the front of the pole, outside the leads.
      const front = at.clone().add(vec(0, 0, girth(t) + .085))
      block(all, front.x, front.y, front.z, .11, .15, .06, i % 8 ? grey : cement)
      block(all, front.x, front.y + .08, front.z + .006, .13, .012, .08, rust)
      pipe(all, at, front, .008, iron, 4)
      for (const s of [-.035, .035]) leads.slack(front.clone().add(vec(s, -.078, 0)), on(pole, t - .1).add(vec(0, 0, girth(t) + .036)), .08 + r() * .1, .0062)
    }
  }
  // Guys down to eye bolts in blocks on the deck, each drawn tight with a turnbuckle.
  for (const [i, [x, z]] of [[-1.9, .8], [2, .7], [-1.8, -.7], [1.9, -.65], [.2, 1.15]].entries()) {
    const at = vec(x, .082, z)
    block(all, x, .03, z, .16, .06, .14, cement)
    const eye = new T.Mesh(new T.TorusGeometry(.019, .006, 4, 10), rust)
    eye.position.set(x, .078, z)
    all.add(eye)
    for (const k of [i, i + 2]) {
      const to = on(poles[k % poles.length], .66 + (k % 3) * .1)
      stick(all, at, to, .0038, alloys[1], 4)
      const span = to.clone().sub(at).normalize()
      pipe(all, at.clone().addScaledVector(span, .09), at.clone().addScaledVector(span, .21), .011, rust, 6)
    }
  }
  // Loose leads strung across the stand: to the splitter box, to a neighbour pole, or down to the deck.
  const mount = on(poles[2], .36)
  const splitter = mount.clone().add(vec(0, 0, .125))
  pipe(all, mount, splitter, .014, iron, 5)
  block(all, splitter.x, splitter.y, splitter.z, .22, .28, .09, grey)
  block(all, splitter.x, splitter.y + .149, splitter.z + .012, .26, .018, .13, rust)
  for (let i = 0; i < 6; i++) block(all, splitter.x - .08 + i * .032, splitter.y - .155, splitter.z, .016, .03, .016, iron)
  for (let i = 0; i < 22; i++) {
    const pole = poles[i % poles.length]
    const t = .4 + r() * .55, from = on(pole, t).add(vec(0, 0, girth(t) + .036))
    const gauge = i % 4 ? .0062 : .009
    if (i % 3 === 0) leads.slack(from, splitter.clone().add(vec(-.08 + (i / 3 % 6) * .032, -.17, 0)), .12 + r() * .45, gauge)
    else if (i % 3 === 1) {
      const u = .15 + r() * .65
      leads.slack(from, on(poles[(i + 2) % poles.length], u).add(vec(0, 0, girth(u) + .036)), .18 + r() * .7, gauge)
    } else leads.fall(from, vec((r() - .5) * 3.2, 0, .65 + r() * .3), gauge)
  }
  // The trunk bunch drops from the splitter and runs over the deck toward the edge of the roof.
  leads.bunch([splitter.clone().add(vec(0, -.175, 0)), vec(splitter.x - .18, splitter.y * .45, splitter.z + .16),
    vec(splitter.x - .45, .06, .72), vec(-1.05, .022, .86), vec(-1.55, .022, 1.04), vec(-2, .022, .98)], 6, .0075)
  return bake(all)
}
