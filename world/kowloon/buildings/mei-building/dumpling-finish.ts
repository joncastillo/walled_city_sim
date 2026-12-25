// The room shell of the 6/F dumpling works. The floors above the stair share one plan, so this is the 2/F brothel's
// shell (tools-project/blender/b1/shell2f.py) lifted four floors and finished for a food workshop: a grey cement
// screed, limewash gone yellow with steam and a pale green oil dado. All of it is inferred; no photo shows the room.
import * as T from 'three'
import { asCloth } from '../../../../materials/grain'
import { scan } from '../../../../materials/scans'
import { grimyGlass } from './sewing-finish'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { scanned, tagShell, type Look } from './brothel-finish'
import { floorY } from './plan'
import { wearDumplingShell } from './dumpling-wear'
import { dumplingFittings } from './dumpling-fittings'

const peel = 'peeling_painted_wall', crumble = 'cracked_concrete_wall', planks = 'weathered_brown_planks'
const looks: Record<string, Look> = {
  wall: { scan: peel, mean: .193, color: '#b9b08f', render: '#8b806a', dado: [1.15, '#617a68'], relief: 2.4, pocks: .8, damp: 1, smoke: 1, fill: .045, edge: 1, mottle: .7, peel: 2.5 },
  paint: { scan: planks, mean: .084, color: '#4f6a5c', contrast: .6, rough: .6, relief: 1.2, edge: .8, mottle: .7, pocks: .5, fill: .04 },
  switch: { scan: 'plastered_wall', mean: .4, color: '#c2b99c', contrast: 2.5, rough: .5 },
  sill: { scan: 'concrete_floor_worn_001', mean: .093, color: '#7d786a', contrast: 3, fill: .03 },
  gap: { scan: 'concrete_floor_worn_001', mean: .093, color: '#241a12', contrast: 3 },
  floor: { scan: 'concrete_floor_worn_001', mean: .093, color: '#6e685c', contrast: 1.9, rough: .7, relief: 2.2, pocks: .35, edge: 1, mottle: .8, fill: .03 },
  ceil: { scan: crumble, mean: .45, color: '#a69d85', contrast: .5, relief: 1, pocks: .3, fill: .06, edge: 1, mottle: .7, smoke: .6 },
}

// The parts of the shell the works uses.
const parts = ['floor', 'ceiling', 'wall-east', 'window-east', 'wall-north', 'wall-south', 'window-south', 'wall-west']

let made: Map<string, T.Material> | undefined
function finishes() {
  if (made) return made
  made = new Map(Object.entries(looks).map(([name, look]) => ['sh2-' + name, scanned(name, look, 6, 'sh6', 'vec3(1., .94, .82)')]))
  // A half curtain of old blue cotton on a wire, against the flats across the way.
  const cotton = new T.MeshStandardMaterial({ color: '#56687a', normalMap: scan('plastered_wall').normalMap, roughness: .95, side: T.DoubleSide,
    emissive: '#10141a' })
  cotton.name = 'sh6-cotton'
  asCloth(cotton)
  made.set('sh2-cloth', cotton)
  made.set('sh2-glass', grimyGlass())
  return made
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
