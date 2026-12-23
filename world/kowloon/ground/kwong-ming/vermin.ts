import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { rat, swarm } from '../../../../components/animals/vermin'
import { laneHeight } from './grade'
import { inAlley, wallFoot } from './plan'

// Open drains and food shops drew vermin. Their haunts here are inferred.
const haunts: [number, number][] = [[-.86, -6.1], [.6, -4.3], [-1.05, -9.2], [1.05, -2.9], [-1.02, 3.1], [.95, 3.3]]
const food: [number, number, number][] = [[5.4, 1.15, 1.2], [-1.1, .78, -6.5], [.95, .5, -4.4], [-1.2, 1.1, 4.4]]

// Follow the foot of a wall, stepping round whatever stands against it.
function wallPath(side: number, from: number, to: number) {
  const points: T.Vector3[] = []
  const steps = Math.ceil(Math.abs(to - from) / .22)
  for (let i = 0; i <= steps; i++) {
    const z = T.MathUtils.lerp(from, to, i / steps)
    let x = wallFoot(side, z)
    while (x > .25 && !inAlley(side * x, z, .07)) x -= .04
    points.push(new T.Vector3(side * x, 0, z))
  }
  return new T.CatmullRomCurve3(points, false, 'centripetal')
}

export function vermin(scene: T.Scene, low: boolean) {
  const r = random(77), at = new T.Vector3(), ahead = new T.Vector3()
  const routes = [wallPath(-1, 3.4, -6), wallPath(1, 2.9, -3.4), wallPath(-1, -6.9, -10.4), wallPath(1, -5, -10.6)]
  const rats = routes.slice(0, low ? 3 : 4).map((route, i) => {
    const one = rat(), size = .9 + r() * .35
    one.model.scale.setScalar(size)
    one.model.visible = false
    scene.add(tag(one.model, 'lane-rat'))
    return { ...one, route, length: route.getLength(), gone: 0, way: 1, pace: 0, goal: 0, wait: 1.5 + i * 4 + r() * 4, out: false }
  })
  const roaches = swarm('roach', low ? 14 : 24), flies = swarm('fly', low ? 14 : 26, 1.5)
  scene.add(tag(roaches.mesh, 'lane-cockroach'), tag(flies.mesh, 'lane-fly'))
  const bugs = Array.from({ length: roaches.mesh.count }, (_, i) => {
    const [x, z] = haunts[i % haunts.length]
    // Those sharing a haunt start apart, not stacked on one another.
    const spread = i * 2.4, reach = .05 + .05 * Math.floor(i / haunts.length)
    const start = new T.Vector3(x + Math.cos(spread) * reach, 0, z + Math.sin(spread) * reach)
    return { home: new T.Vector3(x, 0, z), at: start, yaw: r() * 6.3, pace: 0, wait: r() * 3, hidden: 0 }
  })
  const specks = Array.from({ length: flies.mesh.count }, (_, i) => ({
    spot: food[i % food.length], phase: r() * 60, reach: .12 + r() * .3, rest: r() < .35 }))

  return (time: number, dt: number, visitor: T.Vector3) => {
    for (const one of rats) {
      if (!one.out) {
        if ((one.wait -= dt) > 0) continue
        one.out = one.model.visible = true
        one.way = r() < .5 ? 1 : -1
        one.gone = one.way > 0 ? 0 : one.length
        one.goal = .7 + r() * .6
        one.wait = 1 + r() * 3
      }
      one.route.getPointAt(T.MathUtils.clamp(one.gone / one.length, 0, 1), at)
      const scared = Math.hypot(at.x - visitor.x, at.z - visitor.z) < 1.7
      if (scared) {
        // Bolt to the end that leads away.
        one.route.getPointAt(T.MathUtils.clamp((one.gone + .3) / one.length, 0, 1), ahead)
        one.way = ahead.distanceToSquared(visitor) > at.distanceToSquared(visitor) ? 1 : -1
        one.goal = 3.1
        one.wait = 1.2
      } else if ((one.wait -= dt) < 0) {
        // Dash, stop and listen, then dash again.
        one.goal = one.goal > 0 ? 0 : .6 + r() * .9
        one.wait = one.goal ? .7 + r() * 2.2 : .6 + r() * 2.4
      }
      one.pace = T.MathUtils.damp(one.pace, one.goal, 9, dt)
      one.gone += one.pace * one.way * dt
      if (one.gone < 0 || one.gone > one.length) {
        one.out = one.model.visible = false
        one.wait = 5 + r() * 14
        continue
      }
      one.route.getPointAt(one.gone / one.length, at)
      one.route.getTangentAt(one.gone / one.length, ahead).multiplyScalar(one.way)
      one.model.position.set(at.x, laneHeight(at.x, at.z) + .004, at.z)
      one.model.rotation.y = Math.atan2(-ahead.x, -ahead.z)
      one.move(time, one.gone * one.way, one.pace)
    }
    bugs.forEach((bug, i) => {
      const gap = Math.hypot(bug.at.x - visitor.x, bug.at.z - visitor.z)
      if (gap < .85 && bug.hidden <= 0) {
        bug.yaw = Math.atan2(visitor.x - bug.at.x, visitor.z - bug.at.z) + (r() - .5)
        bug.pace = .95
        bug.wait = .6
      } else if ((bug.wait -= dt) < 0) {
        bug.pace = bug.pace > 0 ? 0 : .12 + r() * .38
        bug.wait = bug.pace ? .2 + r() * .7 : .5 + r() * 3.5
        const astray = bug.at.distanceTo(bug.home) > .55
        bug.yaw = astray ? Math.atan2(bug.at.x - bug.home.x, bug.at.z - bug.home.z) : bug.yaw + (r() - .5) * 2.4
      }
      if (bug.hidden > 0) {
        if ((bug.hidden -= dt) <= 0) bug.at.copy(bug.home)
      } else if (bug.pace) {
        const x = bug.at.x - Math.sin(bug.yaw) * bug.pace * dt, z = bug.at.z - Math.cos(bug.yaw) * bug.pace * dt
        // A wall is a crack to vanish into when frightened, or a reason to turn.
        if (inAlley(x, z, .02)) bug.at.set(x, 0, z)
        else if (gap < 1.2) bug.hidden = 4 + r() * 9
        else bug.yaw += 2.2
      }
      roaches.place(i, at.set(bug.at.x, laneHeight(bug.at.x, bug.at.z) + .002, bug.at.z), bug.yaw, bug.hidden <= 0)
    })
    roaches.commit()
    specks.forEach(({ spot, phase, reach, rest }, i) => {
      // All stay on the wing, in uneven loops. Some idle in tighter, slower ones.
      const t = time * (rest ? .8 : 1.9) + phase
      const x = Math.sin(t * 1.3) + .5 * Math.sin(t * 2.9 + phase), z = Math.cos(t * 1.1) + .5 * Math.sin(t * 3.7)
      const wide = rest ? reach * .45 : reach
      flies.place(i, at.set(spot[0] + x * wide, spot[1] + .1 + wide * .6 * (1 + Math.sin(t * 2.3)), spot[2] + z * wide),
        -t * 1.3, true, Math.sin(t * 4.1) * .25)
    })
    flies.commit()
  }
}
