import type { Group, Scene, Vector3 } from 'three'
import type { Storeyed } from './storeys'

// Buildings and their street share one metric frame. An entrance may project
// beyond the main walls, so contains() includes the actual threshold.
export type Site = {
  id: string
  lotId: string
  lot: { west: number, east: number, north: number, south: number }
  phase: 'standing' | 'cleared'
  load: (() => Promise<void>)[]
  build(shell: Group, scene: Scene, low: boolean): Group | Promise<Group>
  // Set when it can be built a storey at a time (engine/storeys.ts). Every new building has to.
  storeys?: Storeyed
  register?(scene: Scene): void
  lamp(scene: Scene): (eye: Vector3, night: boolean) => void
  contains(x: number, z: number): boolean
  open(x: number, z: number, radius: number, y: number): boolean
  outside?(x: number, z: number, radius: number): boolean
  climbing(x: number, z: number): boolean
  ceiling(x: number, z: number, y: number): number
  elevation(x: number, z: number, y: number): number
  place(x: number, z: number, y: number): string | undefined
}

export function defineSites(sites: Site[]) {
  for (const [i, site] of sites.entries()) {
    const { west, east, north, south } = site.lot
    if (!site.id || !site.lotId || ![west,east,north,south].every(Number.isFinite) || west >= east || north >= south)
      throw Error('Invalid building site ' + site.id)
    for (const other of sites.slice(0,i)) {
      const b = other.lot
      if (site.id === other.id || site.lotId === other.lotId ||
          (west < b.east && east > b.west && north < b.south && south > b.north))
        throw Error('Conflicting building sites ' + site.id + ' and ' + other.id)
    }
  }
  return Object.freeze(sites)
}
