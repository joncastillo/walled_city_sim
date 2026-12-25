import * as T from 'three'
import type { Area } from '../areas'
import type { Panel } from '../batch-visibility'
import { forget, unpack } from './unpack'

// The world as finished pieces that a release made ahead (make.ts). A phone cannot build the street: the page then
// holds about 3,000 MB, and an iPhone closes it near 1,600 (docs-project/architecture.md). Here it only loads the
// pieces around the player, as areas (engine/areas.ts), and lets go of them behind her.
export type Listed = { file: string, mb: number, box: number[], meshes: number, seen: number[] }
// 'notes' is for the game itself, such as what the signs say.
// 'spots' are places to stand, three numbers each, and 'seen' says from which of them a piece is in sight.
export type World = { notes: unknown, spots: number[], lamps: string, pieces: Listed[], walls: (string | number)[][] }
export type ReadyArea = Area & { name: string, file: string }

const folder = '/ready/'
async function piece(file: string): Promise<T.Group> {
  const answer = await fetch(folder + file + '.bin')
  if (!answer.ok) throw Error('A piece of the street did not arrive: ' + answer.status)
  return unpack(await answer.arrayBuffer())
}

// A piece is wanted by the time the player is this near to a spot that sees it. The spots stand 1.6 m apart, and her
// camera follows up to 2 m behind.
const soon = 4

export async function readyWorld() {
  // A release without these files builds the street as before.
  const answer = await fetch(folder + 'phone.json').catch(() => null)
  if (!answer?.ok || !answer.headers.get('content-type')?.includes('json')) return null
  const { notes, spots, lamps, pieces, walls }: World = await answer.json()
  const areas = pieces.map(({ file, mb, seen }, i): ReadyArea => {
    const from: number[] = []
    for (let k = 0; k < seen.length; k += 2) for (let n = 0; n < seen[k + 1]; n++) from.push(3 * (seen[k] + n))
    // Asked for every piece whenever she moves, so it is worked out again only after a step.
    let was = [NaN, 0, 0], away = 0
    return { id: 'piece-' + i, name: 'the street', file, mb, near: soon, spare: true, away(x, z, y) {
      if (Math.abs(x - was[0]) + Math.abs(z - was[1]) + Math.abs(y - was[2]) < .3) return away
      was = [x, z, y]
      let least = Infinity
      for (const at of from) least = Math.min(least, (spots[at] - x) ** 2 + (spots[at + 2] - z) ** 2 + 4 * (spots[at + 1] - y) ** 2)
      return away = Math.sqrt(least)
    } }
  })
  return {
    areas, notes,
    lamps: () => piece(lamps),
    build: (area: ReadyArea) => piece(area.file),
    // After letGo: what it held is read from the file again when it returns.
    forget,
    walls: walls.map(([axis, area, ...box]): Panel => ({ axis: axis as Panel['axis'], area: area as number, score: 0,
      bounds: new T.Box3(new T.Vector3().fromArray(box as number[]), new T.Vector3().fromArray(box as number[], 3)) })),
  }
}
export type ReadyWorld = NonNullable<Awaited<ReturnType<typeof readyWorld>>>
