// The north block salon, assembled: shell, mirror wall, chairs, people and street face.
import * as T from 'three'
import { box } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { tier } from '../../../../../engine/quality'
import { worker } from '../../../../components/characters/worker'
import { customer } from '../../../../components/characters/worker/customer'
import { layout } from '../../studies/hairdresser/layout'
import { chair, chairLeather, nickel } from '../../studies/hairdresser/chair'
import { dryer, station } from '../../studies/hairdresser/fittings'
import { styling } from '../../studies/hairdresser/styling'
import { sweep } from '../../studies/hairdresser/sweep'
import { curlerStand } from '../../studies/hairdresser/stand'
import { salonMirror } from '../../studies/hairdresser/mirror'
import { mirrorFrame } from '../../studies/hairdresser/mirror-frame'
import { salonFinishes } from '../../studies/hairdresser/indirect'
import { settle } from '../shared/settle'
import { salonRoom as plan } from './plan'
import { barred, salonShell } from './room-shell'
import { salonFront } from './front'

// The mirror wall keeps the study's own frame (-x to the mirror), turned so the mirror stands on the lot side.
function mirrorWall() {
  const g = new T.Group()
  const { a, chairs, chairI, client } = plan.counter
  const offset = plan.east - layout.depth, back = -layout.depth
  g.position.set(a, .006, offset)
  g.rotation.y = Math.PI / 2
  station(g, false)
  about(g, 'shop-salon-mirror', () => {
    box(g, [back + .025, 1.43, 0], [.05, 1.046, 3.22], aged('#78634a'))
    box(g, [back + .055, 1.43, 0], [.01, .986, 3.16], '#68726c')
    for (const z of [-.53, .53]) box(g, [back + .072, 1.43, z], [.014, .99, .03], nickel).userData.excludeFromBake = true
    mirrorFrame(g)
  })
  styling(g, client)
  for (const z of chairs) if (z !== client) about(g, 'shop-hood-dryer', () => dryer(g, z))
  sweep(g)
  const leather = chairLeather()
  about(g, 'shop-barber-chair', () => { for (const z of chairs) chair(g, offset - chairI, z, leather) })
  curlerStand(g, { x: offset - plan.stand.i, z: plan.stand.a - a })
  salonFinishes(g, leather, nickel)
  settle(g)
  return g
}

// Where the lot puts the salon: the shop's place on alley B, its cross lane face, and the lane's wall claims.
type Plot = {
  x: number, z: number, tx: number, tz: number,
  side: { corner: [number, number], along: [number, number], length: number },
  claim: (a: [number, number], b: [number, number], height: number) => void,
}

export function barberSalon(root: T.Group, room: T.Group, { x, z, tx, tz, side, claim }: Plot) {
  salonShell(room, tier === 'low')
  settle(room)
  const mirrors = mirrorWall()
  room.add(mirrors)

  const { corner, along, length } = side
  const front = new T.Group()
  front.position.set(corner[0], 0, corner[1])
  front.rotation.y = Math.atan2(along[1], -along[0])
  const face = salonFront(length, tier === 'low')
  front.add(face)
  root.add(front)

  // The barber stands behind the customer. Both and the live mirror stay outside the merged meshes.
  const { a, client: seat, chairI } = plan.counter
  const customerAt = new T.Vector3(a + seat, 0, chairI)
  const stands = new T.Vector3(plan.barber.a, 0, plan.barber.i)
  const facing = Math.atan2(stands.x - customerAt.x, stands.z - customerAt.z)
  const crown = customerAt.clone().sub(stands).setY(1.315).applyAxisAngle(new T.Vector3(0, 1, 0), -facing)
  const barber = worker(false, crown, 'barber', 'north-salon-barber')
  barber.model.position.copy(stands)
  barber.model.rotation.y = facing
  const client = customer('north-salon-customer')
  client.model.position.copy(customerAt)
  client.model.rotation.y = Math.PI
  const liveMirror = tier === 'high' && !matchMedia('(pointer: coarse)').matches
  const pane = salonMirror(0, 0, !liveMirror)
  // The reflection redraws the whole street, so from beyond the lane (9 m) the glass keeps the last picture it took.
  let taken = false
  const reflect = pane.onBeforeRender.bind(pane), here = new T.Vector3(), eye = new T.Vector3()
  if (liveMirror) pane.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    if (taken && here.setFromMatrixPosition(pane.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld)) > 9) return
    taken = true
    reflect(renderer, scene, camera, geometry, material, group)
  }
  pane.traverse(o => o.layers.set(0)) // The block camera draws only layer 0.
  mirrors.add(pane)
  room.add(barber.model, client.model)

  // Keep lane pipes and hoses off the door, the window and the unit over the door.
  const at = (d: number): [number, number] => [corner[0] + along[0] * d, corner[1] + along[1] * d]
  claim(at(plan.door.from), at(plan.door.to), 2.75)
  claim(at(plan.door.to + .1), at(plan.door.to + .95), 2.3)
  const onAlley = (d: number): [number, number] => [x + tx * d, z + tz * d]
  claim(onAlley(barred.a0), onAlley(barred.a1), barred.y1)

  ;(root.userData.tickers ??= []).push((time: number, dt: number, eyeAt: T.Vector3) => {
    face.userData.turnPole(time)
    const near = room.position.distanceToSquared(eyeAt) < 100
    barber.model.visible = client.model.visible = near
    if (liveMirror) pane.visible = near
    if (!near) return
    barber.update(time, dt, eyeAt)
    client.update(time, dt, eyeAt)
  })
}
