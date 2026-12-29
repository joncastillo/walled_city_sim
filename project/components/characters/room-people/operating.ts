// A quiet wait beside the empty bed. All targets are in the actor's own group,
// facing +Z. Nobody reaches across the bed or touches another person.
import * as T from 'three'
import { figure } from '.'
import { onDraw } from './live'
import { during, hands } from './hands'
import { plant } from '../people/clip'

const { sin } = Math
const sides = ['L', 'R'] as const

function patient() {
  const g = figure({ who: 'patient', top: '#b6c9bb', bottom: '#3d4c56', shoes: '#392822', portrait: 'operating-patient' })
  const { model, self, bones } = g
  g.userData.doc = 'room-waiting-woman'
  // The chair seat is 44.75 cm above the floor. Keep her hip weight over it.
  bones.hips.position.set(0, .548, 0)
  model.updateMatrixWorld(true)
  const ankle = new T.Vector3()
  for (const side of sides) {
    const left = side === 'L'
    plant(self, side, ankle.set(left ? -.085 : .093, .096, left ? -.34 : -.391), left ? .07 : -.09, .056)
  }
  const h = hands(g, self), hand = new T.Vector3()
  onDraw(g, (time, dt) => {
    const at = time % 18.4
    const glance = during(at, 3, 8.3, 1.15, 1.42)
    const down = during(at, 11.2, 16.6, 1.65, 1.9)
    const breath = sin(time * 1.48 + .11 * sin(time * .68))
    const turn = -.37 * glance + .055 * sin(.53 * time)
    const pitch = .038 - .32 * down + .108 * glance
    self.aim.set(-.0026 * during(at, 2.84, 8.17, .4, .85), .002 * glance - .004 * down)
    bones.torso.rotation.set(-.074 - .022 * down + .009 * breath, turn * .19, .012 * sin(.47 * time))
    bones.neck.rotation.set(pitch * .38, turn * .31, 0)
    bones.head.rotation.set(pitch * .62, turn * .5, -.033 * glance)
    // Keep the palms supported as the shoulders move. A small finger shift
    // precedes the downward glance. Both shoes stay planted through the loop.
    for (const side of sides) {
      const sign = side === 'L' ? 1 : -1
      const ease = side === 'L' ? during(at, 10.7, 14.9, .62, 1.3) : 0
      hand.set(sign * (.097 - .007 * ease), .556 - sign * .0025, .224 + .013 * sign + .009 * ease)
      h.place(side, hand, [-.08 * sign, -.194, 1], [0, -1, 0], 1, undefined, .36)
      g.close(side, .065 + .034 * ease)
    }
    g.update(time, dt)
  })
  return g
}

function staff(doctor: boolean) {
  const g = figure(doctor
    ? { who: 'surgeon', top: '#f0efeb', bottom: '#4a4c52', portrait: 'operating-doctor' }
    : { who: 'nurse', top: '#e2e8df', bottom: '#cad4d0', portrait: 'operating-nurse' })
  const { bones, self } = g
  if (doctor) g.userData.doc = 'room-waiting-doctor'
  const h = hands(g, self), hand = new T.Vector3()
  const level = bones.hips.position.y + .017
  onDraw(g, (time, dt) => {
    const at = time % 22
    const turn = doctor ? during(at, 2, 8.6, 1.12, 1.67) : -during(at, 1.2, 7.8, 1.1, 1.35)
    const nod = doctor ? during(at, 5.5, 6.45, .38, .52) : 0
    const breath = sin(time * (doctor ? 1.32 : 1.57) + (doctor ? .57 : 0))
    const glance = during(at, doctor ? 14 : 12, doctor ? 19 : 16, 1.4, 1.66)
    bones.torso.rotation.set(-.028 + .008 * breath, .14 * turn, .012 * sin(.4 * time))
    bones.neck.rotation.set(-.03 - .04 * nod, .19 * turn, 0)
    bones.head.rotation.set(-.05 - .116 * nod - .12 * glance, .31 * turn + .045 * breath, .016 * turn)
    for (const side of sides) {
      const sign = side === 'L' ? 1 : -1
      if (doctor) {
        hand.set(sign * .213, level - .122, .057 + .018 * breath)
        h.place(side, hand, [0, -1, .085], [-sign, 0, 0], 1, undefined, .32)
      } else {
        hand.set(sign * .019, level + .044 + sign * .022 + .005 * breath, .219 + .009 * sign)
        h.place(side, hand, [-sign, -.28, .25], [0, -sign * .34, -1], 1, undefined, .48)
      }
      g.close(side, .26 + .026 * breath)
    }
    g.update(time, dt)
  })
  return g
}

export const operating: Record<string, () => T.Object3D> = {
  surgeon: () => staff(true), nurse: () => staff(false), patient
}
