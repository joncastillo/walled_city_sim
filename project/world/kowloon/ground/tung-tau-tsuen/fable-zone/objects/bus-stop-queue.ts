import * as T from 'three'
import { Bins } from './lot-5-kit'
import { groundShade } from './canvas-lorry-skins'
import { stopFinish } from './bus-stop-queue-paint'
import { waiters } from './bus-stop-queue-people'
import { SHELTER, litterBin, shelter, stopPole } from './bus-stop-queue-shelter'

// A Kowloon Motor Bus stop on the estate pavement of Tung Tau Tsuen Road, 1989, facing the road (+z): a shelter
// with a corrugated roof and a bench, the stop pole with its round flag and route plates at the kerb, a litter bin,
// and five people waiting. Brief: ../plan.ts. All of it stands within x -3 to 3, z -1.5 to 1.
// Sources: none for this stop. The brief's words and general memory of KMB stops and Urban Council bins of the
// 1980s; route numbers, notices, bills, the newspaper and the people are invented (see the part files).
// Parts: -paint (the one map), -shelter (shelter, pole, bin), -people (the queue and what they carry).
export function build(): T.Object3D {
  const g = new T.Group(), b = new Bins(71), finish = stopFinish()
  g.name = 'bus-stop-queue'
  shelter(b, finish)
  stopPole(b, finish, [2.25, 0, .72])
  litterBin(b, finish, [2.72, 0, -.5])
  b.into(g, 'bus-stop')
  // The roof's soft shade on the pavement. The game's own lighting may add to it.
  const shade = new T.Mesh(new T.PlaneGeometry(SHELTER.east - SHELTER.west + 1.4, SHELTER.front - SHELTER.rear + 1).rotateX(-Math.PI / 2), groundShade())
  shade.name = 'bus-stop-shade'
  shade.position.set((SHELTER.east + SHELTER.west) / 2, .009, (SHELTER.front + SHELTER.rear) / 2)
  g.add(shade)
  waiters(g, finish)
  return g
}
