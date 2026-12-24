import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { bake, block, line, mottled, stick, vec } from './roof-kit'

// P49: a lashed stand of leaning poles crowded with yagi aerials, mesh reflectors and slack cable, as
// households added their own year after year. Stands on y = 0, faces +Z. Copies no pixels.

const UP = new T.Vector3(0, 1, 0)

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
  const iron = mottled(11, '#3a3631', '#171412', '#8a6a4a', { size: 128, roughness: .6, metalness: .5 })
  const rust = mottled(14, '#7a4a30', '#3a1e12', '#b08058', { size: 128, roughness: .75, metalness: .35 })
  // Aluminium bright from the box, dulled by the salt air, and browned at the oldest.
  const alloys = [
    mottled(12, '#c8cacc', '#7a7d82', '#f4f6f8', { size: 128, roughness: .35, metalness: .75 }),
    mottled(15, '#989690', '#55524c', '#c4c2ba', { size: 128, roughness: .6, metalness: .55 }),
    mottled(16, '#8c7c68', '#4c3624', '#bcb4a4', { size: 128, roughness: .7, metalness: .45 }),
  ]
  const black = new T.MeshStandardMaterial({ color: '#141517', roughness: .55 })
  const grey = new T.MeshStandardMaterial({ color: '#77756c', roughness: .65 })
  const rope = new T.MeshStandardMaterial({ color: '#b4a684', roughness: .95 })
  const cement = mottled(17, '#8a877e', '#45423c', '#b8b4a8', { size: 128, runs: 10 })
  const brick = mottled(18, '#8a5240', '#46261c', '#b47c64', { size: 64 })
  const screen = screenFinish()

  // A slack lead: it hangs between its ends and lies along the deck where it would pass through it.
  function slack(a: T.Vector3, b: T.Vector3, sag: number, gauge: number, material: T.Material) {
    const mid = a.clone().lerp(b, .5)
    mid.y -= sag * 2
    const curve = new T.QuadraticBezierCurve3(a, mid, b)
    const points = curve.getPoints(14).map((p, i) => {
      if (p.y < gauge) p.set(p.x + Math.sin(i * 1.9) * .014, gauge, p.z + Math.cos(i * 1.3) * .014)
      return p
    })
    all.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, false, 'centripetal'), 20, gauge, 3), material))
  }

  // A wrapping of turns round a pole where something is tied on, with the loose end left hanging.
  function lashing(at: T.Vector3, axis: T.Vector3, radius: number) {
    const tie = [rope, rust, black][Math.floor(r() * 3)], turns = 4 + Math.floor(r() * 3)
    const dir = axis.clone().normalize()
    for (let i = 0; i < turns; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(radius + .008, .0075, 3, 9), tie)
      ring.position.copy(at).addScaledVector(dir, (i - turns / 2) * .017)
      ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir)
      ring.rotateX((r() - .5) * .35)
      all.add(ring)
    }
    const end = at.clone().add(vec((r() - .5) * .16, -.1 - r() * .18, radius + .02))
    end.y = Math.max(end.y, .01)
    line(all, at.clone().add(vec(0, 0, radius + .01)), end, -.02, .005, tie)
  }

  // A yagi: boom, doubled reflector, folded dipole with its box, and directors, some knocked out of true.
  function yagi(at: T.Vector3, long: number, yaw: number, tilt: number) {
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
    all.add(a)
    // The down lead loops from the feed box back to the clamp and hangs.
    a.updateMatrix()
    const feed = vec(fed, -.04, 0).applyMatrix4(a.matrix)
    slack(feed, at.clone().add(vec(0, -.06, .05)), .09 + r() * .14, .0065, r() > .3 ? black : grey)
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
  }

  // What holds a pole up on a flat roof: a tin of set cement, or bricks wedged about the foot.
  function footing(at: T.Vector3, i: number) {
    if (i % 2) {
      const tin = new T.Mesh(new T.CylinderGeometry(.11, .11, .24, 12, 1, true), rust)
      tin.position.set(at.x, .12, at.z)
      const fill = new T.Mesh(new T.CircleGeometry(.108, 12).rotateX(-Math.PI / 2), cement)
      fill.position.set(at.x, .22, at.z)
      all.add(tin, fill)
      for (const y of [.012, .235]) {
        const rim = new T.Mesh(new T.TorusGeometry(.11, .008, 4, 14).rotateX(Math.PI / 2), iron)
        rim.position.set(at.x, y, at.z)
        all.add(rim)
      }
    } else {
      block(all, at.x, .035, at.z, .34, .07, .3, cement).rotation.y = r()
      for (let k = 0; k < 3; k++) {
        const a = r() * 6.3
        block(all, at.x + Math.cos(a) * .1, .1, at.z + Math.sin(a) * .1, .2, .065, .095, brick).rotation.set(0, a + 1.5, (r() - .5) * .15)
      }
    }
  }

  const heads: T.Vector3[] = []
  // Two poles knocked far off true, crossing the rest.
  for (const [foot, head, radius] of [[vec(-1.3, 0, .3), vec(.5, 4.6, 0), .04], [vec(1.2, 0, -.2), vec(.1, 3.9, .2), .035]] as const) {
    stick(all, foot, head, radius, rust, 8)
    footing(foot, 1)
    lashing(foot.clone().lerp(head, .55), head.clone().sub(foot), radius)
  }
  const poles: [T.Vector3, T.Vector3][] = []
  for (const [i, [x, lean, tall]] of [[-.75, .5, 4.9], [-.25, .25, 5.4], [.25, -.2, 4.4], [.6, .1, 5.6], [1.05, -.35, 3.6], [-1.25, .2, 4.2]].entries()) {
    const foot = vec(x, 0, (r() - .5) * .7), head = vec(x + lean, tall, foot.z + (r() - .5) * .4)
    const axis = head.clone().sub(foot), joint = foot.clone().lerp(head, .62)
    // Two lengths of pipe sleeved together.
    stick(all, foot, joint, .045, i % 3 ? iron : rust, 8)
    stick(all, joint.clone().addScaledVector(axis, -.06), head, .032, alloys[2], 8)
    lashing(joint, axis, .045)
    footing(foot, i)
    block(all, head.x, head.y + .015, head.z, .08, .03, .08, rust)
    heads.push(head)
    poles.push([foot, head])
    for (let k = 0; k < 6; k++) {
      const t = 1 - k * (.08 + r() * .06), at = foot.clone().lerp(head, t)
      yagi(at, .8 + r() * 1.1, (r() - .5) * 2, (r() - .5) * .9)
      lashing(at.clone().addScaledVector(UP, -.08), axis, t > .62 ? .032 : .045)
    }
    if (r() > .35) reflector(foot.clone().lerp(head, .55 + r() * .3).add(vec(.22, 0, .12)), .48 + r() * .3, .34 + r() * .2, (r() - .5) * .9)
    // Braces of angle iron cross from pole to pole, tied at the pole.
    for (let k = 0; k < 3; k++) {
      const from = foot.clone().lerp(head, r() * .7)
      stick(all, from, vec(x + (r() - .5) * 1.1, r() * tall * .8, (r() - .5) * .5), .011, rust, 4)
      lashing(from, axis, .045)
    }
  }
  // Rails lashed across the whole stand, the thing that keeps it standing.
  for (const [y, z] of [[1.35, .24], [2.9, -.2]]) {
    stick(all, vec(-1.35, y, z), vec(1.3, y + .12, z), .022, rust, 6)
    for (const [foot, head] of poles) lashing(foot.clone().lerp(head, y / head.y), head.clone().sub(foot), .047)
  }
  for (const [x, y, long, yaw, tilt] of [[-1, 5.5, 2.1, .2, .3], [.3, 5.9, 2.4, -.3, -.15], [1.1, 5.1, 1.7, .5, .45], [-.3, 4.8, 1.9, -.8, -.4]] as const) {
    yagi(vec(x, y, .2), long, yaw, tilt)
    const [foot, head] = poles[x < 0 ? 1 : 3]
    stick(all, foot.clone().lerp(head, .82), vec(x, y, .2), .016, iron)
  }
  for (const [x, y, long, yaw, tilt] of [[-1.3, 4.6, 1.6, 0, .1], [1.3, 4.2, 1.5, .1, -.2], [-1.2, 3, 1.3, -.1, .35], [1.2, 2.4, 1.2, .2, .15]] as const) {
    yagi(vec(x, y, .5), long, yaw, tilt)
    stick(all, vec(0, y - .5, 0), vec(x, y, .5), .018, iron)
  }
  for (let i = 0; i < 40; i++) {
    const [foot, head] = poles[i % poles.length]
    const at = foot.clone().lerp(head, .2 + r() * .7)
    if (i % 2) yagi(at.add(vec((r() - .5) * .5, 0, (r() - .5) * .3)), .3 + r() * .4, (r() - .5) * 3, (r() - .5) * 1.4)
    else if (i % 4) {
      // Spare lead coiled and hung on the pole.
      for (let k = 0; k < 3; k++) {
        const coil = new T.Mesh(new T.TorusGeometry(.09 + r() * .04, .0065, 4, 14), black)
        coil.position.copy(at).add(vec((r() - .5) * .03, -.1 + (r() - .5) * .03, .06 + k * .008))
        coil.scale.y = 1.35
        coil.rotation.set((r() - .5) * .3, (r() - .5) * .4, r())
        all.add(coil)
      }
    } else block(all, at.x, at.y, at.z + .07, .11, .15, .06, i % 8 ? grey : cement)
  }
  // Guys down to eye bolts in blocks on the deck.
  for (const [i, [x, z]] of [[-1.9, .8], [2, .7], [-1.8, -.7], [1.9, -.65], [.2, 1.15]].entries()) {
    const at = vec(x, .05, z)
    block(all, x, .03, z, .16, .06, .14, cement)
    for (const k of [i, i + 2]) stick(all, at, poles[k % poles.length][0].clone().lerp(poles[k % poles.length][1], .66 + (k % 3) * .1), .004, alloys[1], 4)
  }
  // Down leads: each leaves an aerial on its own slack, to another pole, to the deck, or to the splitter box.
  const splitter = poles[2][0].clone().lerp(poles[2][1], .36).add(vec(0, 0, .1))
  block(all, splitter.x, splitter.y, splitter.z, .22, .28, .09, grey)
  block(all, splitter.x, splitter.y + .16, splitter.z + .02, .28, .035, .14, rust)
  for (let i = 0; i < 34; i++) {
    const [foot, head] = poles[i % poles.length]
    const from = foot.clone().lerp(head, .4 + r() * .58)
    const lead = i % 5 ? black : grey, gauge = i % 4 ? .0065 : .0095
    if (i % 3 === 0) slack(from, splitter.clone().add(vec((r() - .5) * .18, -.13, .05)), .15 + r() * .55, gauge, lead)
    else if (i % 3 === 1) slack(from, poles[(i + 2) % poles.length][0].clone().lerp(poles[(i + 2) % poles.length][1], .15 + r() * .65), .2 + r() * .75, gauge, lead)
    else {
      const down = vec((r() - .5) * 3.4, .012, .2 + r() * .8)
      slack(from, down, .2 + r() * .5, gauge, lead)
      const end = vec(down.x + (r() - .5) * 1.2, .012, down.z + (r() - .5) * .5)
      slack(down, end, .1, gauge, lead)
    }
  }
  // The trunk bundle leaves the splitter for the edge of the roof.
  for (let i = 0; i < 6; i++) {
    const out = vec(-1.9 - r() * .2, .02, .9 + i * .025)
    slack(splitter.clone().add(vec(-.08 + i * .03, -.14, .05)), out, .1 + r() * .45, .0075, black)
  }
  return bake(all)
}
