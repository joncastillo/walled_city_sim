import * as T from 'three'
import { making } from '../quality'
import { readValues, writeValues } from './values'
import type { Values } from './format'

// People at work and running taps move by code, which a file cannot hold. Their builder is wrapped here once. While the
// files are made, each call is written down with what it was given, and what it built is left out. The phone then makes
// the same call in the same place.
type Way = {
  // What must be downloaded first.
  load?: () => Promise<unknown>
  // Built before play, as the game looks for it by name. The others come when the player is near.
  always?: boolean
}
type Build = (into: T.Object3D, ...given: never[]) => void
export type Alive = { name: string, place: number[], given: Values, always?: true, at: number[], mb: number }

const known = new Map<string, Way & { build: Build }>()
const calls: { name: string, given: unknown[], built: T.Object3D[], local: T.Matrix4 }[] = []

export function alive<Into extends T.Object3D, Given extends unknown[]>(name: string, build: (into: Into, ...given: Given) => void,
  way: Way = {}) {
  known.set(name, { ...way, build: build as unknown as Build })
  return (into: Into, ...given: Given) => {
    const before = new Set(into.children)
    build(into, ...given)
    if (!making) return
    const built = into.children.filter(one => !before.has(one))
    built[0].updateMatrix()
    calls.push({ name, given, built, local: built[0].matrix.clone() })
  }
}

// Takes all of them out of the finished world and lists them.
export function takeAlive(weigh: (root: T.Object3D) => number): Alive[] {
  return calls.map(({ name, given, built, local }) => {
    const group = new T.Group(), box = new T.Box3()
    for (const one of built) { one.updateWorldMatrix(true, true); box.expandByObject(one) }
    // Merging may have hung it up elsewhere since, so the place of its group follows from where it stands now.
    const place = built[0].matrixWorld.clone().multiply(local.invert())
    group.add(...built)
    return { name, place: place.toArray(), at: box.getCenter(new T.Vector3()).toArray(), mb: weigh(group),
      given: writeValues({ given }, { texture: () => undefined, lost: what => { throw Error(name + ' was given ' + what) } }, name),
      ...known.get(name)!.always && { always: true as const } }
  })
}

export async function bringAlive({ name, place, given }: Alive) {
  const found = known.get(name)
  if (!found) throw Error('Nothing builds ' + name)
  await found.load?.()
  const root = new T.Group()
  root.userData.drawTogether = true
  root.matrix.fromArray(place)
  root.matrix.decompose(root.position, root.quaternion, root.scale)
  root.updateMatrixWorld(true)
  const { given: list } = readValues(given, { texture: () => null as never, live: () => null as never })
  found.build(root, ...list as never[])
  return root
}
