// What stands and hangs against each wall of the stair well, storey by storey. Which things a household left where is
// inferred. All lit live: it was added after the floors were baked.
import * as T from 'three'
import { tag } from '../../../../engine/tag'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { broom } from '../../../../components/household/broom'
import { mop } from '../../../../components/household/balcony-things'
import { pail } from '../../../../components/household/pail'
import { refuseSack } from '../../../../components/props/street-litter'
import { doorShrine } from '../../../../components/household/shrine/door-god'
import { hideFromBake } from './stair-upper'
import { fitted } from './layout'
import { floorY, inner, top } from './plan'

/** The storeys whose stair is dressed. The bare building of the phones keeps its upper floors empty. */
const storeys = () => Array.from({ length: fitted.rooms ? top - 1 : 3 }, (_, i) => i + 1)

// Soft dark under a thing standing on the floor.
let soft: T.MeshBasicMaterial | undefined
function contact(g: T.Object3D, x: number, y: number, z: number, wide: number, deep = wide) {
  soft ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(64, 64, c => {
    const dark = c.createRadialGradient(32, 32, 3, 32, 32, 32)
    dark.addColorStop(0, 'rgba(6,4,2,.75)')
    dark.addColorStop(1, 'rgba(6,4,2,0)')
    c.fillStyle = dark
    c.fillRect(0, 0, 64, 64)
  }) })
  const mark = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), soft)
  mark.position.set(x, y + .004, z)
  g.add(mark)
}

// Water off a window sill: brown runs of uneven length with a dark mouldy head.
const runs = new Map<number, T.MeshBasicMaterial>()
function sillRuns(seed: number) {
  let found = runs.get(seed)
  if (!found) runs.set(seed, found = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(256, 256, c => {
    const r = random(611 + seed)
    for (let i = 0; i < 46; i++) {
      const x = 20 + r() * 216, long = 30 + r() ** 2 * 215, wide = 1 + r() * r() * 11
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, `rgba(48,34,16,${.25 + r() * .35})`)
      run.addColorStop(1, 'rgba(70,50,24,0)')
      c.fillStyle = run
      c.fillRect(x, 0, wide, long)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(16,20,12,${.15 + r() * .4})`
      c.beginPath()
      c.arc(14 + r() * 228, r() ** 3 * 46, .6 + r() * 3.2, 0, 7)
      c.fill()
    }
  }) }))
  return found
}

// The landing's street-side wall: stains under the window, the broom corner to its north and, south of it, the earth
// god of the door on every other floor.
function eastWall(g: T.Group, n: number) {
  const y = floorY(n), face = inner.east
  const stain = new T.Mesh(new T.PlaneGeometry(.98, .92), sillRuns(n % 3))
  stain.position.set(face - .003, y + .5, -3.15)
  stain.rotation.y = -Math.PI / 2
  g.add(stain)
  const stand = (thing: T.Object3D, x: number, z: number, turn = 0, shade = .34) => {
    thing.position.set(x, y + .002, z)
    thing.rotation.y = turn
    g.add(thing)
    contact(g, x, y, z, shade)
  }
  const kind = n % 4
  // The broom's own handle leans a little to +x; a touch more rests it on the wall.
  if (kind === 0 || kind === 3) {
    const sweep = broom(79 + n, n > 4 ? 'twig' : 'grass')
    sweep.rotation.z = -.085
    stand(sweep, face - .235, -3.93)
  }
  if (kind === 1) {
    const wet = mop(8 + n)
    wet.rotation.z = -.2
    stand(wet, face - .22, -3.78, 0, .12)
    stand(pail(n > 5 ? '#a8382c' : '#4f8a68', .13, .24), face - .19, -3.99, -.6)
  }
  if (kind === 2) stand(refuseSack(n), face - .27, -3.86, n * 1.7, .55)
  if (kind === 3) stand(pail('#7a7f86', .11, .2), face - .15, -3.72, 2.4, .26)
  if (n % 2 === 0) {
    const shrine = doorShrine(n)
    shrine.position.set(face, y + .002, -2.43)
    shrine.rotation.y = -Math.PI / 2
    g.add(shrine)
    contact(g, face - .07, y, -2.43, .16, .3)
  }
}

export function stairWalls(g: T.Group) {
  for (const n of storeys()) {
    const walls = tag(new T.Group(), 'home-walls')
    eastWall(walls, n)
    g.add(hideFromBake(walls))
  }
}
