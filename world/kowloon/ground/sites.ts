import * as T from 'three'
import { tag } from '../../../engine/tag'
import { bareWing } from '../../../engine/quality'
import { building, eighthFittings, litFiles, litRooms, loadMeiFloors } from '../buildings/mei-building'
import { applyAreaLight, loadAreaLight } from '../../../engine/lighting/area-light'
import { loadStep } from '../../../engine/debug-trail'
import { kwongWing } from '../buildings/kwong-wing'
import { floorY } from '../buildings/kwong-wing/plan'
import { solids } from '../buildings/kwong-wing/walk'
import { loadBarberProps, salonShop } from '../shops/barber'
import { loadTradeDrafts } from '../../../components/household/trade-drafts'
import { stand } from '../interiors/furnishing'
import { applyMeiLight, loadMeiLight } from '../mei-light'
import { detailHome } from '../../../components/interiors/home-details'
import { placeHome } from '../../../components/interiors/home-places'
import { wearHome } from '../../../components/interiors/home-wear'
import { meterBank } from './kwong-ming/electrical'
import { defineSites } from '../../../engine/sites'

// The pieces on 8/F and 9/F that get grain and fittings.
const dressed = new Set([
  'hungwall',
  'longtable',
  'mat',
  'mei-drawers',
  'mei-hungbed',
  'paperdoor',
  'scrolls',
  'settee',
  'shrinealtar',
  'homesit2',
  'stool',
  'table',
  'tubebunk',
  'tubelight',
  'tvcabinet',
  'tvchest',
  'wallclock',
  'worshipper1',
  'worshipper2',
  'worshipper3',
  'blankshelf',
  'bristlebin',
  'brushmaker1',
  'brushmaker2',
  'brushmaker3',
  'brushmaker4',
  'brushmaker5',
  'brushrail',
  'brushtable',
])

// The fixed things on 8/F given fittings.
const fitted = new Set([
  'stair-rail',
  'stair-treads',
  'toilet-basin',
  'toilet-bucket',
  'toilet-drainpipe',
  'toilet-pan',
  'toilet-seated',
  'toilet-shower',
  'toilet-walls',
  'walls',
  'windows',
])

// The old street shell is cleared on Mei's lot before the replacement goes in.
// Keep the mesh order within each building stable for the baked UVs.
export const sites = defineSites([
  { ...kwongWing, id: 'kwong-wing', lotId: '3-1', phase: 'standing' },
  {
    ...building, id: 'meis-building', lotId: '3A-4A', phase: 'cleared',
    load: [loadMeiFloors, loadMeiLight, () => loadAreaLight(litRooms(building.shop), litFiles()), loadBarberProps, loadTradeDrafts],
    build(shell, scene, low) {
      const root = building.build(shell, scene)
      loadStep("Mei's building: shop and furniture")
      const salon = salonShop(scene, low, building.shop)
      const homes: [number, T.Object3D[], string][] = []
      for (const { y, items } of building.floors()) {
        const before = root.children.length
        stand(root, y, items, y > building.floorY(8) - 1 && y < building.floorY(9) + 1 ? dressed : undefined)
        // The family home on 5/F and the dumpling works on 6/F.
        const home = items.some(([name]) => name === 'homeplay') ? 'family' : items.some(([name]) => name === 'roller') ? 'dumplings' : ''
        if (home) homes.push([y, root.children.slice(before), home])
      }
      // Before the baked light, so the night and day maps swap on the worn finishes too.
      for (const [y, pieces] of homes) wearHome(root, y, pieces)
      loadStep("Mei's building: baked light")
      applyMeiLight(root)
      // After the furniture stands, so it is lit and shaded with the room.
      applyAreaLight(litRooms(building.shop), root, salon)
      loadStep("Mei's building: home details")
      for (const [, pieces] of homes) detailHome(pieces)
      for (const [y, , home] of homes) if (home === 'family') placeHome(root, y)
      eighthFittings(root, fitted)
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

// What stays of Kwong Wing's upper storeys on a phone that could not hold its rooms (bareWing): the structure.
const wingStructure = /^wing-(walls|stair|roof|lamp|pole|pipes)$/

// Takes out what stands in the rooms of Kwong Wing above its first storey of flats, and with each piece the patch
// of floor it blocked. The outer face stays, with the washing and the pipes on it. It is done here, after the
// building is built, because the building's own files are not to change: Kwong Wing is the benchmark that compares
// models.
function emptyUpstairs(root: T.Group) {
  const { lot } = kwongWing
  const rooms = new T.Box3(new T.Vector3(lot.west + .6, floorY(2) - .2, lot.north + .6), new T.Vector3(lot.east - .6, Infinity, lot.south - .6))
  const bounds = new T.Box3()
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-4
  let pieces = 0, patches = 0
  for (const piece of [...root.children]) {
    if (wingStructure.test(piece.userData.doc ?? '') || !rooms.containsBox(bounds.setFromObject(piece))) continue
    root.remove(piece)
    pieces++
    // A piece that blocks the floor is listed there by its own outline (put, in the building's kit.ts).
    for (const blocked of solids) {
      const at = blocked.findIndex(([west, east, north, south]) =>
        same(west, bounds.min.x) && same(east, bounds.max.x) && same(north, bounds.min.z) && same(south, bounds.max.z))
      if (at < 0) continue
      blocked.splice(at, 1)
      patches++
    }
  }
  loadStep('street: Kwong Wing upper rooms left bare, ' + pieces + ' pieces and ' + patches + ' blocked patches out')
}

export function mountSites(shell: T.Group, scene: T.Scene, low: boolean) {
  const roots = new Map<string, T.Group>()
  return (phase: 'standing' | 'cleared') => {
    for (const site of sites) {
      if (site.phase !== phase) continue
      if (roots.has(site.id)) throw Error('Already mounted ' + site.id)
      const root = site.build(shell, scene, low)
      if (bareWing && site.id === 'kwong-wing') emptyUpstairs(root)
      root.userData.building = site.id
      root.userData.lot = site.lotId
      roots.set(site.id, root)
    }
    return roots
  }
}
