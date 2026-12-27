import * as T from 'three'
import { tag } from '../../../../engine/tag'
import { building, eighthFittings, litFiles, litRooms, loadMeiFloors } from '../buildings/mei-building'
import { applyAreaLight, loadAreaLight } from '../../../../engine/lighting/area-light'
import { loadStep } from '../../../../engine/debug-trail'
import { storeLikeScreen } from '../../../../engine/reflection-format'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { stepNow } from '../../../../engine/loading-steps'
import { kwongWing } from '../buildings/kwong-wing'
import { storeyPart, type Storeyed } from '../../../../engine/storeys'
import { loadBarberProps, salonShop } from '../shops/barber'
import { loadTradeDrafts } from '../../../components/household/trade-drafts'
import { stand } from '../interiors/furnishing'
import { applyMeiLight, loadMeiLight } from '../mei-light'
import { detailHome, putAwayStoveSoot } from '../../../components/interiors/home-details'
import { placeHome } from '../../../components/interiors/home-places'
import { paintWorks, wearHome } from '../../../components/interiors/home-wear'
import { meterBank } from './kwong-ming/electrical'
import { defineSites } from '../../../../engine/sites'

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

// Its files are the benchmark that compares models, so its mirrors are matched to the screen from here.
const matchMirrors = (root: T.Object3D) => root.traverse(object => { if (object instanceof Reflector) storeLikeScreen(object) })

// The inside of one storey, for a building that stands without it.
export function storeyInside(building: Storeyed, n: number) {
  const inside = storeyPart(building, n, 'inside')
  matchMirrors(inside)
  return inside
}

// With 'byStorey' only the shell of a building goes up here, a storey at a time. 'stood' is called after each, to merge
// what stands so far before the next one is made.
export function mountSites(shell: T.Group, scene: T.Scene, low: boolean, byStorey = false, stood?: () => Promise<void>) {
  const roots = new Map<string, T.Group>()
  return async (phase: 'standing' | 'cleared') => {
    for (const site of sites) {
      if (site.phase !== phase) continue
      if (roots.has(site.id)) throw Error('Already mounted ' + site.id)
      let root: T.Group | undefined
      if (byStorey && site.storeys) for (let n = 1; n <= site.storeys.top; n++) {
        const part = storeyPart(site.storeys, n, 'shell')
        matchMirrors(part)
        shell.add(root = part)
        loadStep('street: shell of ' + site.storeys.name + ', storey ' + n)
        await stood?.()
      }
      if (!root) {
        root = await site.build(shell, scene, low)
        if (site.id === 'kwong-wing') matchMirrors(root)
      }
      root.userData.building = site.id
      root.userData.lot = site.lotId
      roots.set(site.id, root)
    }
    return roots
  }
}
