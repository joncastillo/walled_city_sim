import * as T from 'three'
import { wingOn } from './build'
import { createKit } from './kit'
import { applyWingLight } from './lighting'
import { bays, floorY, lot, openFlat, top } from './plan'
import { wingPlace } from './walk'
import type { Storeyed } from '../../../../../engine/storeys'

// Kwong Wing a storey at a time, for a device that cannot hold all of it. The storeys together are the full building:
// every piece is in one of them, with the same baked light.
let kit: ReturnType<typeof createKit> | undefined

// Storey n, from 1 to 'top', which is the roof. The ground is part of storey 1.
function wingStorey(n: number) {
  kit ??= createKit(new T.Group())
  const built = wingOn(kit.g, n, kit), storey = new T.Group()
  applyWingLight(built, n)
  const low = n === 1 ? -Infinity : floorY(n) - .2, high = n === top ? Infinity : floorY(n + 1) - .2
  // The flight up to a storey and the ledges of the lightwell are built with both storeys they touch. A step or a ledge
  // stays with the one whose light it has, and what is not a box with the storey the flight starts from. The pipes and
  // the lining of the lightwell have no baked light and belong to the ground.
  for (const piece of [...built.children]) {
    const box = (piece as T.Mesh).geometry?.type === 'BoxGeometry' && piece.userData.doc !== 'pipe'
    if (box ? piece.position.y >= low && piece.position.y < high : !piece.userData.borrowed) storey.add(piece)
  }
  built.clear()
  return storey
}

// The outer walls, slabs, partitions and roof, with the lamps, which show at the windows.
const shell = new Set(['wing-walls', 'wing-roof', 'wing-lamp', 'home-aerials'])
const structure = new Set([...shell, 'wing-stair', 'wing-pole', 'wing-pipes'])
// What stands this near the street wall belongs to the shell as well, because it shows at the windows from the lane.
const atWindows = .6
const bounds = new T.Box3()

// Most flats keep their doors closed. Nobody can walk into those, so what stands in them is not built, above the first
// storey of flats. The corridors, the flats that stand open and the outer face stay whole.
function part(piece: T.Object3D, n: number) {
  const doc = piece.userData.doc ?? ''
  if (shell.has(doc) || bounds.setFromObject(piece).isEmpty()) return 'shell'
  // The ground, with the street door, the lightwell and the first flight.
  if (n === 1 && bounds.min.y < floorY(1) - .25) return 'shell'
  if (bounds.max.x > lot.east - atWindows) return 'shell'
  const bay = bays.findIndex(([north, south]) => bounds.min.z > north && bounds.max.z < south)
  if (n < 2 || structure.has(doc) || bay < 0 || openFlat(n, bay) || bounds.max.y > floorY(n + 1)) return 'inside'
  // The building names a spot in a flat differently from the corridor along its back.
  const z = (bounds.min.z + bounds.max.z) / 2, y = floorY(n)
  return wingPlace(bounds.min.x, z, y) === wingPlace(lot.west + .2, z, y) ? 'inside' : 'unseen'
}

export const wingStoreys: Storeyed = { id: 'kwong-wing', name: 'Kwong Wing', lot, top, floorY, build: wingStorey, part }
