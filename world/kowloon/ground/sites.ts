import * as T from 'three'
import { tag } from '../../../engine/tag'
import { bareUpstairs } from '../../../engine/quality'
import { building, eighthFittings, litFiles, litRooms, loadMeiFloors } from '../buildings/mei-building'
import { applyAreaLight, loadAreaLight } from '../../../engine/lighting/area-light'
import { loadStep } from '../../../engine/debug-trail'
import { storeLikeScreen } from '../../../engine/reflection-format'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { stepNow } from '../../../engine/loading-steps'
import { kwongWing } from '../buildings/kwong-wing'
import { bays, floorY, openFlat, top } from '../buildings/kwong-wing/site'
import { loadBarberProps, salonShop } from '../shops/barber'
import { loadTradeDrafts } from '../../../components/household/trade-drafts'
import { stand } from '../interiors/furnishing'
import { applyMeiLight, loadMeiLight } from '../mei-light'
import { detailHome, putAwayStoveSoot } from '../../../components/interiors/home-details'
import { placeHome } from '../../../components/interiors/home-places'
import { paintWorks, wearHome } from '../../../components/interiors/home-wear'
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
  'floor',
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
    async build(shell, scene, low) {
      const root = building.build(shell, scene)
      loadStep("Mei's building: shop and furniture")
      await stepNow("Mei's building: shop")
      const salon = salonShop(scene, low, building.shop)
      const homes: [number, T.Object3D[], string][] = []
      for (const [n, { y, items }] of [...building.floors()].entries()) {
        await stepNow("Mei's building: furniture, storey " + (n + 1))
        const before = root.children.length
        stand(root, y, items, y > building.floorY(8) - 1 && y < building.floorY(9) + 1 ? dressed : undefined)
        // The family home on 5/F and the dumpling works on 6/F.
        const home = items.some(([name]) => name === 'homeplay') ? 'family' : items.some(([name]) => name === 'roller') ? 'dumplings' : ''
        if (home) homes.push([y, root.children.slice(before), home])
      }
      // Before the baked light, so the night and day maps swap on the worn finishes too.
      await stepNow("Mei's building: worn finishes in the homes")
      for (const [y, pieces, home] of homes) wearHome(root, y, pieces, home === 'family')
      // The dumpling works is kept wipeable: painted walls, browned behind its two stoves.
      for (const [y, , home] of homes) if (home === 'dumplings') paintWorks(root, y, [-8.35, 1.75])
      loadStep("Mei's building: baked light")
      await stepNow("Mei's building: baked light")
      applyMeiLight(root)
      // After the furniture stands, so it is lit and shaded with the room.
      applyAreaLight(litRooms(building.shop), root, salon)
      loadStep("Mei's building: home details")
      await stepNow("Mei's building: home details")
      for (const [, pieces] of homes) detailHome(pieces)
      for (const [y, , home] of homes) if (home === 'family') placeHome(root, y)
      for (const [y, , home] of homes) if (home === 'dumplings') putAwayStoveSoot(root, y)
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

// What stays in every flat of Kwong Wing: the structure.
const wingStructure = /^wing-(walls|stair|roof|lamp|pole|pipes)$/
// What stands this near the street wall stays as well, because it shows at the windows from the lane.
const atWindows = .6

// Takes out what stands in the flats of Kwong Wing that keep their doors closed, above the first storey of flats.
// Nobody can walk into those, so nothing a player can reach changes. The corridors, the flats that stand open and
// the outer face stay whole. It is done here, after the building is built, because the building's own files are
// not to change: Kwong Wing is the benchmark that compares models.
function emptyClosedFlats(root: T.Group) {
  const { lot } = kwongWing
  // The building names a spot in a flat differently from the corridor along its back.
  const inFlat = (x: number, z: number, y: number) => kwongWing.place(x, z, y) !== kwongWing.place(lot.west + .2, z, y)
  const bounds = new T.Box3()
  let pieces = 0
  root.updateMatrixWorld(true)
  for (const piece of [...root.children]) {
    if (wingStructure.test(piece.userData.doc ?? '') || bounds.setFromObject(piece).isEmpty()) continue
    let storey = top - 1
    while (storey > 1 && floorY(storey) > bounds.min.y + .05) storey--
    const bay = bays.findIndex(([north, south]) => bounds.min.z > north && bounds.max.z < south)
    if (storey < 2 || bay < 0 || openFlat(storey, bay) || bounds.max.y > floorY(storey + 1)) continue
    if (bounds.max.x > lot.east - atWindows || !inFlat(bounds.min.x, (bounds.min.z + bounds.max.z) / 2, floorY(storey))) continue
    root.remove(piece)
    pieces++
  }
  loadStep('street: Kwong Wing closed flats left empty, ' + pieces + ' pieces out')
}

export function mountSites(shell: T.Group, scene: T.Scene, low: boolean) {
  const roots = new Map<string, T.Group>()
  return async (phase: 'standing' | 'cleared') => {
    for (const site of sites) {
      if (site.phase !== phase) continue
      if (roots.has(site.id)) throw Error('Already mounted ' + site.id)
      const root = await site.build(shell, scene, low)
      if (site.id === 'kwong-wing') {
        if (bareUpstairs) emptyClosedFlats(root)
        // Its own files are not to change, so its mirrors are matched to the screen from here.
        root.traverse(object => { if (object instanceof Reflector) storeLikeScreen(object) })
      }
      root.userData.building = site.id
      root.userData.lot = site.lotId
      roots.set(site.id, root)
    }
    return roots
  }
}
