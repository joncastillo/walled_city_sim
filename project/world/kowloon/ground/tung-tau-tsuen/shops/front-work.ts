import * as T from 'three'
import { batch, rod } from '../../../../../../engine/objects'
import type { Person } from '../../../../../components/characters/people'
import { hand, handTurn, palmRound } from '../../../../../components/characters/people/pose'
import { contactShadow } from '../../../../../components/vehicles/contact-shadow'
import { carton } from '../../../../../components/props/carton'
import { basket } from '../../../../../components/props/ground'
import { milkChurn } from '../../../../../components/props/milk-churn'
import { slatCrate } from '../../../../../components/props/slat-crate'
import { trayCrate } from '../../../../../components/props/tray-crate'
import { handcart, sackTruck } from '../../../../../components/street/handcart'
import { standing } from './plan'

export const equipment: Record<string, string> = { 'front-b11': 'front-cart', 'front-c4': 'front-truck' }

function loadedCart() {
  const g = handcart(37)
  for (const [x, z, radius, high] of [[.34, -.11, .12, .36], [.34, .13, .115, .34], [.08, .1, .125, .4], [.07, -.14, .1, .3]]) {
    const can = milkChurn(radius, high)
    can.position.set(x, .678, z)
    can.rotation.y = x * 9
    g.add(can)
  }
  const under = basket(.21, .22)
  under.position.set(-.34, .68, .02)
  const over = basket(.19, .18)
  over.position.set(-.36, .9, -.01)
  over.rotation.z = .2
  // The long dark pole laid across the far rail, past the handles.
  rod(g, [-.55, .926, .242], [1.45, .932, .421], .022, new T.MeshStandardMaterial({ color: '#2c2621', roughness: .6, metalness: .25 }), 10)
  g.add(under, over)
  return g
}

// The vest man's sack truck with a carton stood on its plate. Its load faces -Z.
function loadedTruck() {
  const g = sackTruck(false), load = new T.Group(), box = carton(.34, .46, .22, 6)
  box.position.set(0, .056, -.145)
  load.add(box)
  load.rotation.x = .14
  g.add(load)
  return g
}

// The handles and the person stream together. Work in the holder's frame,
// so moving a cart in the plan also moves the two actual grip targets.
export function atWork(body: Person, holder: T.Group, id: string, yaw: number) {
  if (id === 'front-b13') {
    const crate = slatCrate(.42, .43, .38, 4)
    crate.name = 'perch'
    crate.rotation.y = .04
    crate.add(contactShadow(.55, .5))
    holder.add(crate)
    return
  }
  if (id === 'front-c7' || id === 'front-d5') {
    carry(body, holder, id === 'front-c7')
    return
  }
  const name = equipment[id]
  if (!name) return
  const cart = name === 'front-cart', load = cart ? loadedCart() : loadedTruck()
  const start = standing.find(s => s.id === id)!, at = standing.find(s => s.id === name)!
  // Merge in the prop's own frame. Keep the rubber grips as the two
  // named points that the hand solver and the scene check both use.
  for (const side of ['L', 'R']) load.getObjectByName('handle-' + side)!.userData.live = true
  batch(load)
  load.name = 'road-' + name
  load.position.set(at.x - start.x, 0, at.z - start.z).applyAxisAngle(new T.Vector3(0, 1, 0), -yaw)
  load.rotation.y = (cart ? .04 : Math.PI) - yaw
  holder.add(load)
  const down = new T.Vector3(0, -1, 0)
  for (const side of ['L', 'R'] as const) {
    const handle = load.getObjectByName('handle-' + side)!
    const target = handle.getWorldPosition(new T.Vector3())
    const along = new T.Vector3(0, 1, 0).transformDirection(handle.matrixWorld)
    if (cart) along.negate()
    const fingers = down.clone().projectOnPlane(along).normalize()
    const turn = handTurn(side, fingers, palmRound(side, fingers, along))
    hand(body.bones, side, target, turn, .38)
    body.close(side, .87)
  }
}

// A tray and a parcel waiting to go across the counter. The palms take
// the weight from below. Nothing is suspended between outstretched arms.
function carry(body: Person, holder: T.Group, tray: boolean) {
  const width = tray ? .434 : .35, depth = tray ? .294 : .235
  const item = tray ? trayCrate(width, depth, 7) : carton(width, .18, depth, 8)
  batch(item)
  item.name = tray ? 'market-tray' : 'market-parcel'
  item.position.set(0, body.bones.hips.position.y * body.model.scale.y + (tray ? .12 : .16), -.355)
  holder.add(item)
  const around = holder.getWorldQuaternion(new T.Quaternion())
  for (const side of ['L', 'R'] as const) {
    const sign = side === 'L' ? -1 : 1
    const target = item.localToWorld(new T.Vector3(sign * width / 2, tray ? 0 : .008, .027))
    const turn = handTurn(side, new T.Vector3(-sign * .61, -.32, -.6), new T.Vector3(-sign, .8, 0))
    hand(body.bones, side, target, turn.premultiply(around), .54)
    body.close(side, .43)
  }
}
