// The room shell of the 6/F dumpling works. The floors above the stair share one plan, so this is the 2/F brothel's
// shell (tools-project/blender/b1/shell2f.py) lifted four floors and finished for a food workshop: a grey cement
// screed, limewash gone yellow with steam and a pale green oil dado. All of it is inferred; no photo shows the room.
import * as T from 'three'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { scanned, tagShell, type Look } from './brothel-finish'
import { floorY } from './plan'
import { wearDumplingShell } from './dumpling-wear'
import { dumplingFittings } from './dumpling-fittings'

const crumble = 'cracked_concrete_wall'
const looks: Record<string, Look> = {
  floor: { scan: 'concrete_floor_worn_001', mean: .093, color: '#6e685c', contrast: 1.9, rough: .7, relief: 2.2, pocks: .35, edge: 1, mottle: .8, fill: .03 },
  ceil: { scan: crumble, mean: .45, color: '#a69d85', contrast: .5, relief: 1, pocks: .3, fill: .06, edge: 1, mottle: .7, smoke: .6 },
}

// The parts of the shell the works uses.
const parts = ['floor', 'ceiling']

let made: Map<string, T.Material> | undefined
function finishes() {
  return made ??= new Map(Object.entries(looks).map(([name, look]) => ['sh2-' + name, scanned(name, look, 6, 'sh6', 'vec3(1., .94, .82)')]))
}

export function dumplingSurfaces(parent: T.Object3D) {
  const g = new T.Group()
  g.position.y = floorY(6) - floorY(2)
  for (const part of parts) b1Part(g, 'sh2-' + part)
  tagShell(g)
  g.traverse(o => {
    o.userData.excludeFromBake = true
    if (!(o instanceof T.Mesh)) return
    const name = (o.material as T.Material).name
    o.material = finishes().get(name) ?? o.material
    // The floor still takes the homes' contact shade round the furniture; the rest is worn here only.
    o.userData.ownWear = name !== 'sh2-floor'
  })
  wearDumplingShell(g)
  parent.add(g)
  dumplingFittings(parent)
}
