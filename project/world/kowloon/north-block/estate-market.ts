import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../../components/characters/people'
import { accessorise, buildFor, idle, lookFor, weather } from '../../../components/characters/street-people'
import { bicycle } from '../../../components/street/bicycle'
import { estateShops, road } from './road-plan'
import { kit, tone } from './road-kit'
import { dressFor, type Wear } from '../../../components/characters/people/market-wear'
import { carton as usedCarton } from '../../../components/props/carton'
import { contactShadow } from '../../../components/vehicles/contact-shadow'

// The pavement under Mei Tung House as a working market: goods set out at the copied shop fronts (road-plan.ts),
// produce stalls toward the kerb, keepers and shoppers. Photographs of 2007 to 2022 show the shops and their trades;
// the stalls, the people and where each thing stands are invented.
import { dressStall, pose, type Pose } from './market-life'

type Block = { x: number, z: number, hw: number, hd: number }
type Post = { x: number, z: number, r: number }

export function estateMarket(scene: T.Object3D, root: T.Group, blockers: Block[], low: boolean, stall: (i: number) => T.Group) {
  const front = road.estateFront, group = new T.Group(), posts: Post[] = scene.userData.farPosts ?? []
  group.name = 'estate-market'
  // Claim a patch of pavement, or stop the build: nothing here may stand in a tree, a lamp or another object.
  const claim = (what: string, x: number, out: number, hw: number, hd: number) => {
    const z = front + out
    const hit = blockers.find(b => Math.abs(b.x - x) < b.hw + hw && Math.abs(b.z - z) < b.hd + hd)
    const post = posts.find(p => Math.abs(p.x - x) < p.r + hw && Math.abs(p.z - z) < p.r + hd)
    if (hit || post) throw Error('Estate market: ' + what + ' at x ' + x + ' overlaps ' + (hit ? 'an object at x ' + hit.x.toFixed(1) + ', z ' + hit.z.toFixed(1) : 'a tree or lamp at x ' + post!.x.toFixed(1)))
    blockers.push({ x, z, hw, hd })
    return z
  }
  // The same, but moved east in short steps until it is clear. Returns where it ended up.
  const fit = (what: string, x: number, out: number, hw: number, hd: number) => {
    for (let step = 0; step < 8; step++) {
      const px = x + step * .6, z = front + out
      if (blockers.some(b => Math.abs(b.x - px) < b.hw + hw && Math.abs(b.z - z) < b.hd + hd) || posts.some(p => Math.abs(p.x - px) < p.r + hw && Math.abs(p.z - z) < p.r + hd)) continue
      blockers.push({ x: px, z, hw, hd })
      return px
    }
    throw Error('Estate market: no clear place for ' + what + ' near x ' + x)
  }
  const at = (which: string) => estateShops.find(([, w]) => w === which)![0]
  const k = kit(group), tin = tone('#c9a040', .5), rubber = tone('#1b1b1b', .9, 2)

  // Cartons and oil tins stacked at the food company's door.
  {
    const x = at('food') - .7, z = claim('cartons', x, .5, .95, .36)
    for (const [j, [dx, high]] of [[-.6, 3], [0, 2], [.6, 3]].entries()) for (let i = 0; i < high; i++) {
      const stacked = usedCarton(.52, .33, .4, j * 5 + i)
      stacked.position.set(x + dx + (i % 2 ? .03 : -.02), .09 + i * .34, z)
      stacked.rotation.y = (i - 1) * .06 + (j - 1) * .03
      group.add(stacked)
    }
    for (const dx of [-.15, .15]) k.box(tin, x + dx, .09 + .68 + .17, z, .24, .34, .24)
  }
  // Two bicycles leaning on the bicycle shop's piers.
  for (const [i, dx] of [-.95, .95].entries()) {
    if (low && i) continue
    const x = at('bicycles') + dx, z = claim('bicycle', x, .4, .9, .3)
    const bike = bicycle(i ? '#22382f' : '#7d1f1c', i === 1)
    bike.position.set(x, .09, z)
    bike.rotation.set(-.09, i ? .04 : -.05, 0)
    group.add(bike)
  }
  // Tyres stacked outside the parts shop, and a drum of waste oil.
  {
    const x = at('parts') - .8, z = claim('tyres', x, .5, .8, .36)
    for (const [dx, high] of [[-.4, 5], [.35, 3]]) for (let i = 0; i < high; i++) k.add(new T.TorusGeometry(.22, .09, 8, 20).rotateX(Math.PI / 2), rubber, x + dx, .09 + .09 + i * .17, z)
  }
  // Produce stalls in a row toward the kerb.
  for (const [i, x0] of [-8.6, 3.6, 8.2, -15.6, 14.6, -21.5].entries()) {
    if (low && i) continue
    const x = fit('stall', x0, 2.65, 1.35, .9), z = front + 2.65, s = stall(i)
    s.position.set(x, .09, z)
    s.rotation.y = Math.PI + (i % 2 ? .04 : -.03) // its front to the shops, where people walk
    dressStall(s, 90 + i)
    group.add(s)
    const under = contactShadow(2.8, 1.8, .004)
    under.position.set(x, .094, z)
    group.add(under)
  }
  // [x, metres out from the wall, which way they face (0 is toward the shops), who, clothes, what they are doing,
  // what they wear over them]
  const people: [number, number, number, PersonName, Clothes, Pose, Wear[]][] = [
    [at('food') + .9, .95, Math.PI - .3, 'elder', { top: '#d9d4c4', bottom: '#3a3a40', vest: 'shorts' }, 'carry', ['towel']],
    [at('bicycles') + .1, 1.25, .2, 'porter', { top: '#c9c6ba', bottom: '#3d3b3a', vest: 'trousers' }, 'hips', ['towel', 'watch']],
    [at('parts') + .9, .95, Math.PI + .4, 'barber', { top: '#5f6f86', bottom: '#34343a', rolled: true }, 'sit', ['watch']],
    [at('office') + .2, 1.05, -.15, 'clerk', { top: '#d9d6cc', bottom: '#2f3138' }, 'bag', ['watch']],
    [-8.6, 3.85, .1, 'elder', { top: '#8a8f7a', bottom: '#3a3632', rolled: true }, 'sit', ['hat', 'pouch']],
    [4.9, 3.8, -.3, 'porter', { top: '#d6d0c0', bottom: '#40382f', vest: 'shorts' }, 'reach', ['apron', 'towel']],
    [8.4, 3.95, .25, 'mum', { jacket: '#4f6076', bottom: '#33353a' }, 'sit', ['hat']],
    [-15.4, 3.95, -.1, 'clerk', { top: '#c9c2b0', bottom: '#3b3a36', vest: 'trousers' }, 'reach', ['apron']],
    [14.8, 3.95, .15, 'elder', { top: '#6d7468', bottom: '#2f2e2b', rolled: true }, 'sit', ['pouch']],
    [-21.3, 3.95, -.2, 'porter', { top: '#6f7f8a', bottom: '#3a3530', vest: 'shorts' }, 'hips', ['apron', 'hat']],
    [-14.2, 1.5, Math.PI + .2, 'mum', { jacket: '#7a5a52', bottom: '#34343a' }, 'bag', []],
    [-6.2, 1.55, Math.PI - .5, 'elder', { top: '#9a8f7c', bottom: '#3d3a34', rolled: true }, 'back', ['watch']],
    [1.2, 1.45, Math.PI / 2, 'barber', { top: '#d2cdbf', bottom: '#2c2d33', rolled: true }, 'reach', []],
    [2.2, 1.5, -Math.PI / 2, 'mum', { jacket: '#5f7f78', bottom: '#2e2f34' }, 'bag', []],
    [12.6, 1.4, Math.PI + .3, 'porter', { top: '#c7b08a', bottom: '#40382f', vest: 'shorts' }, 'carry', ['towel']],
    [-18.4, 1.5, Math.PI / 2 + .2, 'clerk', { top: '#e0dccf', bottom: '#2f3138', rolled: true }, 'bag', []],
    [9.2, 1.55, Math.PI, 'barber', { top: '#d8d2c0', bottom: '#4a4a3f', vest: 'shorts' }, 'bag', ['hat']],
  ]
  // One face each, in the order above (components/characters/faces).
  const faces = ['food-carrier', 'man-bicycle-shop', 'man-parts-shop', 'man-office', 'seller-hat', 'seller-apron-a', 'woman-seller', 'seller-apron-b', 'seller-pouch', 'seller-hips', 'shopper-woman-a', 'man-hands-back', 'shopper-reaching', 'shopper-woman-b', 'carrier', 'shopper-man-bag', 'shopper-hat']
  for (const [i, [x0, out, turn, who, clothes, doing, wear]] of people.entries()) {
    if (low && i > 2) continue
    const x = fit('person', x0, out, .26, .26), z = front + out, seed = 100 + i
    const man = person(who, {
      ...clothes, ...lookFor(who, seed), face: `market-${faces[i]}`,
      ownSkin: !!(clothes.vest || clothes.rolled),
    })
    man.model.position.set(x, .09, z)
    man.model.rotation.y = turn
    man.model.scale.set(...buildFor(who, seed))
    // Keep the random wristwatch out of the long cuffs.
    if (!clothes.jacket && !wear.includes('towel') && !wear.includes('watch')) accessorise(man, who, seed)
    group.add(man.model)
    const under = contactShadow(.62, .62, .005)
    under.position.set(x, .095, z)
    group.add(under)
    // Dressed standing straight and turned as the model is, then posed.
    dressFor(man, wear, i)
    weather(man, seed)
    pose(man, doing, i)
    man.update(0, .5)
    idle(man, doing === 'sit' ? 'sit' : doing === 'bag' || doing === 'back' ? 'walk' : 'busy', seed)
  }
  root.add(group)
}
