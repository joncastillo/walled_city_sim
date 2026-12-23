import * as T from 'three'
import { tag } from '../../../engine/tag'
import { building, litFiles, litRooms, loadMeiFloors } from '../buildings/mei-building'
import { applyAreaLight, loadAreaLight } from '../../../engine/lighting/area-light'
import { kwongWing } from '../buildings/kwong-wing'
import { loadBarberProps, salonShop } from '../shops/barber'
import { stand } from '../interiors/furnishing'
import { applyMeiLight, loadMeiLight } from '../mei-light'
import { meterBank } from './kwong-ming/electrical'
import { defineSites } from '../../../engine/sites'

// The old street shell is cleared on Mei's lot before the replacement goes in.
// Keep the mesh order within each building stable for the baked UVs.
export const sites = defineSites([
  { ...kwongWing, id: 'kwong-wing', lotId: '3-1', phase: 'standing' },
  {
    ...building, id: 'meis-building', lotId: '3A-4A', phase: 'cleared',
    load: [loadMeiFloors, loadMeiLight, () => loadAreaLight(litRooms(building.shop), litFiles()), loadBarberProps],
    build(shell, scene, low) {
      const root = building.build(shell, scene)
      const salon = salonShop(scene, low, building.shop)
      for (const { y, items } of building.floors()) stand(root, y, items)
      applyMeiLight(root)
      // After the furniture stands, so it is lit and shaded with the room.
      applyAreaLight(litRooms(building.shop), root, salon)
      // The meter bank, one meter for each of the building's units.
      const meters = new T.Group()
      meterBank(meters, building.units)
      const bank = meters.children[0]
      bank.position.set(building.meterWall.x, .45, building.meterWall.z)
      bank.rotation.y = building.meterWall.facing
      bank.scale.setScalar(.68)
      root.add(tag(meters, 'meter'))
      return root
    },
  },
])

export function mountSites(shell: T.Group, scene: T.Scene, low: boolean) {
  const roots = new Map<string, T.Group>()
  return (phase: 'standing' | 'cleared') => {
    for (const site of sites) {
      if (site.phase !== phase) continue
      if (roots.has(site.id)) throw Error('Already mounted ' + site.id)
      const root = site.build(shell, scene, low)
      root.userData.building = site.id
      root.userData.lot = site.lotId
      roots.set(site.id, root)
    }
    return roots
  }
}
