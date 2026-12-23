// Two who sit apart from the rest. The seamstress hems by hand: stitch and draw the thread high, hold the work
// up, bite the thread, ease their neck, smooth the seam. The one waiting at the clinic watches the television,
// coughs, leans in, turns to wave when the child on the table looks over (their loop is as long as the
// check-up's), rubs their knee and nods off.
import * as T from 'three'
import { living } from './live'
import { steel } from './things'
import type { Clip } from '../people/clip'
import sew from './sew-motion.json'
import wait from './wait-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const linen = new T.MeshStandardMaterial({ color: '#5f7f9c', roughness: .95, side: T.DoubleSide })
const thread = new T.MeshStandardMaterial({ color: '#e8e2d2', roughness: .8 })
const up = new T.Vector3(0, 1, 0)

function handsOf(g: T.Object3D, bones: ReturnType<typeof living>['self']['bones']) {
  const q = new T.Vector3()
  return (side: 'L' | 'R', out: T.Vector3) => {
    g.worldToLocal(bones[`hand${side}`].getWorldPosition(out))
    g.worldToLocal(bones[`elbow${side}`].getWorldPosition(q))
    return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
  }
}

function rod(radius: number, material: T.Material) {
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, 1, 5), material)
  const way = new T.Vector3()
  return { mesh, between(a: T.Vector3, b: T.Vector3) {
    way.subVectors(b, a)
    mesh.position.copy(a).addScaledVector(way, .5)
    mesh.scale.y = Math.max(.001, way.length())
    mesh.quaternion.setFromUnitVectors(up, way.normalize())
  } }
}

function seamstress() {
  const { g, self, motion, run } = living('clerk', { top: '#c4885a' }, sew as Clip)
  // The piece being hemmed, hanging from the left hand over the bench.
  const geometry = new T.PlaneGeometry(.34, .24, 10, 8).rotateX(-Math.PI / 2)
  const at = geometry.getAttribute('position') as T.BufferAttribute
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    at.setY(i, .012 * Math.sin(x * 38 + z * 11) - 1.3 * x * x - .9 * z * z)
  }
  geometry.computeVertexNormals()
  const cloth = new T.Mesh(geometry, linen), needle = rod(.0016, steel), line = rod(.0009, thread)
  g.add(cloth, needle.mesh, line.mesh)
  const palm = handsOf(g, self.bones), L = new T.Vector3(), R = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  run((time, dt) => {
    let stitching = 0, u = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .5)
      if (now.beat.startsWith('sew')) {
        stitching = work
        // In at the hem, out, and the thread drawn up and away; a pause every few stitches.
        u = (held / 1.5) % 1
        const draw = u < .35 ? 0 : Math.sin(Math.PI * ease((u - .35) / .65))
        right.x += (-.05 + .13 * draw) * work
        right.y += (.015 + .2 * draw) * work
        right.z += (.03 * draw) * work
        left.x += (.04 + .03 * Math.sin(held * .5)) * work
        left.y += .008 * Math.sin(u * Math.PI * 2) * work
      }
      if (now.beat === 'inspect') left.x -= .03 * Math.sin(held * 2) * work, right.x += .03 * Math.sin(held * 2) * work
      if (now.beat === 'bite') right.x += .07 * ease((held - .8) / .25), right.y -= .03 * ease((held - .8) / .25)
      if (now.beat === 'rub') right.x += .035 * Math.sin(held * 4) * work, right.y += .02 * Math.cos(held * 4) * work
      if (now.beat === 'smooth') {
        const sweep = .5 - .5 * Math.cos(held * 2.2)
        right.x += .09 * sweep * work
        left.x -= .06 * sweep * work
      }
    })
    const beat = now.beat, sewing = beat.startsWith('sew')
    self.close('L', sewing || beat === 'inspect' || beat === 'bite' ? .7 : .15)
    self.close('R', sewing || beat === 'bite' ? .75 : .2)
    self.update(time, dt)
    g.updateMatrixWorld(true)
    palm('L', L)
    palm('R', R)
    // Held by its hem while stitching, spread between both hands to look over, flat on the bench otherwise.
    const holding = sewing ? beat === 'sew' ? 1 : ease(now.t / now.travel) : beat === 'bite' ? 1 : 0
    const between = beat === 'inspect' ? ease(now.t / now.travel) * ease((now.travel + now.hold - now.t) / .5) : 0
    cloth.position.set(-.02, .815, .38)
    cloth.position.lerp(a.copy(L).add(b.set(-.13, -.02, .04)), holding)
    cloth.position.lerp(a.lerpVectors(L, R, .5).add(b.set(0, -.11, .02)), between)
    cloth.rotation.set(-1.3 * between, 0, -.18 * holding)
    cloth.scale.x = 1 + .25 * between
    needle.mesh.visible = line.mesh.visible = sewing && stitching > .3 || beat === 'bite'
    a.copy(R).add(b.set(-.02, -.012, .012))
    needle.between(R, a)
    line.between(R, b.copy(L).add(new T.Vector3(.03, .004, .01)))
  })
  return g
}

function waiting() {
  const { g, self, motion, face, run } = living('elder', { top: '#b98a5a' }, wait as Clip)
  const { bones } = self
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      if (now.beat === 'greet') left.x += .07 * Math.sin(held * 9) * work * ease((2.4 - held) / .4)
      if (now.beat === 'knee') left.z += .045 * Math.sin(held * 4) * work
      if (now.beat === 'cough') right.z += .02 * Math.max(0, Math.sin(held * 11)) * work * ease((1.4 - held) / .3)
      if (now.beat === 'lean') right.y += .02 * Math.max(0, Math.sin(held * 8)) * work * ease(Math.sin(held * 1.3) * 3 - 1)
    })
    const beat = now.beat, t = now.t, held = t - now.travel
    const cough = beat === 'cough' ? Math.max(0, Math.sin(held * 11)) * ease((1.4 - held) / .3) * ease(held / .2) : 0
    // A laugh at something on the screen.
    const laugh = beat === 'lean' ? ease((held - 4) / .5) * ease((6.5 - held) / .6) : 0
    const doze = beat === 'doze' ? ease((held - .5) / 3) * ease((now.hold - held) / .35) : 0
    bones.torso.rotateX(.016 * Math.sin(time * 1.4) + .09 * cough + .05 * laugh * Math.sin(time * 12))
    bones.head.rotateX(-.1 * cough - .3 * doze)
    self.close('L', beat === 'greet' ? .08 : .3)
    self.close('R', beat === 'cough' ? .75 : .3)
    self.update(time, dt, beat === 'greet' ? .8 : laugh)
    face({ blink: doze > .3 ? doze : 0, ...cough > .1 || laugh > .1 ? { aa: .5 * Math.max(cough, laugh) } : {} })
  })
  return g
}

export const seated: Record<string, () => T.Object3D> = { seamstress, waiting }
