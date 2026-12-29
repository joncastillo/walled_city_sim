import * as T from 'three'
import { contactShadow } from '../../../../../components/vehicles/contact-shadow'
import { laceCover } from '../../../../../components/household/lace-cover'
import { basinStand } from '../../../../../components/props/basin-stand'
import { carton } from '../../../../../components/props/carton'
import { basket } from '../../../../../components/props/ground'
import { bagHeap, furledCanvas, redTin, yellowPost } from '../../../../../components/props/kerb-things'
import { milkChurn } from '../../../../../components/props/milk-churn'
import { bag } from '../../../../../components/props/rubbish'
import { slatCrate } from '../../../../../components/props/slat-crate'
import { stool } from '../../../../../components/props/stool'
import { handcart, sackTruck } from '../../../../../components/street/handcart'
import { poleAwning } from '../../../../../components/street/pole-awning'
import { aged } from '../../../../../materials/oxidation'
import { random, rod } from '../../../../../../engine/objects'
import { tier } from '../../../../../../engine/quality'
import { laneBin } from '../../south/walk/lane-bins'
import { figure, type Figure, type Stand } from './front-figure'

// The life on the pavement under the boards, after public/references/city4.jpg and the sharper copy of the same view,
// public/references/study-5.jpg: thirty-five people and what stands among them. The letters follow the photograph
// from its left edge (the junction, here the east end) to its right edge (the west end):
//   a  five by the junction railing, one a girl in white with a red bag;
//   b  thirteen: a bunch walking with a child, a woman and a man by a heap of white sacks, a bare-backed man at a
//      handcart of metal cans and baskets, and two behind the cart;
//   c  eight: two walking off along the road edge in white, a yellow shirt, a red basin on a stand, a stool under a
//      white cloth, metal bins;
//   d  four at the stalls, a girl with a striped bag, a flowered blouse, jeans;
//   e  five at the awning on poles: a green top and cream skirt, a heavy man in a checked shirt and black shorts.
// The photograph shows no bicycle that can be made out, so none is added. Faces are the project's cast. Where each
// stands along this road is invented; so are the poses and colours of those half hidden behind others.
// Positions are in the standing list of the road's plan.


// Facing: 0 looks at the road, PI at the shops, -PI/2 walks east (the photograph's left), PI/2 walks west.
const east = -Math.PI / 2, west = Math.PI / 2, road = 0, shops = Math.PI
const white = '#e9e6dc', black = '#1f2024', grey = '#77776f', dark = '#34353b', blue = '#8fa9bd', jeans = '#5b7289'
const own = { ownSkin: true }

export const figures: Figure[] = [
  ['front-a1', .35, 'clerk', { ...own, top: '#b08f62', bottom: grey, rolled: true }, 'stand', { bag: '#d9d2bc' }],
  ['front-a2', west - .2, 'barber', { ...own, top: white, bottom: black, rolled: true }, 'stand', { shorts: true }],
  ['front-a3', .5, 'porter', { ...own, top: white, bottom: black, rolled: true }, 'walk', { shorts: true }],
  ['front-a4', .2, 'clerk', { ...own, top: white, bottom: dark, rolled: true }, 'walk-r'],
  ['front-a5', east, 'patient', { top: white, bottom: white }, 'walk', { skirt: white, size: .95, bag: '#b02a22' }],

  ['front-b1', west - .3, 'clerk', { top: '#3a3b40', bottom: '#2b2b2e' }, 'stand'],
  ['front-b2', west - .7, 'patient', { top: '#c98c84', bottom: dark }, 'walk'],
  ['front-b3', -.4, 'porter', { ...own, top: blue, bottom: grey, rolled: true }, 'walk-r'],
  ['front-b4', east + .5, 'barber', { ...own, top: white, bottom: dark, rolled: true }, 'walk'],
  ['front-b5', west - .25, 'boy', { top: white, bottom: white }, 'walk', { shorts: true }],
  ['front-b6', west - .1, 'mum', { top: white, bottom: '#d9d4c6', jacket: '#e4e0d4' }, 'walk-r'],
  ['front-b7', -1.1, 'elder', { ...own, top: '#d9cfae', bottom: '#b5ae9b', rolled: true }, 'walk'],
  ['front-b8', east + .25, 'clerk', { ...own, top: '#cfc9b8', bottom: dark, rolled: true }, 'walk'],
  ['front-b9', west - .5, 'mum', { top: white, bottom: dark, jacket: white }, 'stand'],
  ['front-b10', .5, 'barber', { ...own, top: white, bottom: dark, rolled: true }, 'stand'],
  // The bare back at the cart's handles.
  ['front-b11', west, 'porter', { ...own, top: '#232b3a', bottom: '#232b3a', vest: 'shorts', bare: true }, 'push'],
  ['front-b12', -.15, 'clerk', { ...own, top: white, bottom: dark, rolled: true }, 'stand'],
  ['front-b13', .3, 'elder', { top: '#2f2f33', bottom: '#2b2a2c' }, 'sit', { lean: .42 }],

  ['front-c1', -.9, 'patient', { top: '#a83a30', bottom: jeans }, 'walk', { bag: '#d8d4c8' }],
  ['front-c2', .25, 'barber', { ...own, top: white, bottom: dark, rolled: true }, 'stand'],
  ['front-c3', shops + .12, 'clerk', { ...own, top: white, bottom: '#6f7062', rolled: true, shoes: '#d8d5cc' }, 'walk',
    { bag: '#c9b98e', bagSize: .5 }],
  // The man in the vest pushes a sack truck: his hands go to its grips.
  ['front-c4', shops, 'porter', { ...own, top: white, bottom: '#8d8c86', vest: 'shorts' }, 'walk-r',
    { hands: [[-.19, 1.02, .42], [.19, 1.02, .42]] }],
  ['front-c5', shops + .3, 'clerk', { ...own, top: '#d99a2b', bottom: dark, rolled: true }, 'walk-r'],
  ['front-c6', shops - .5, 'elder', { top: '#8397ab', bottom: dark }, 'stand'],
  ['front-c7', road - .15, 'clerk', { top: '#9a9c9d', bottom: '#3d3d42' }, 'serve', { print: 'stripe' }],
  ['front-c8', east + .4, 'barber', { ...own, top: '#d8d6cf', bottom: grey, rolled: true }, 'stand'],

  // The stripes are visible in the reference notes. Their colour and spacing are inferred.
  ['front-d2', shops + .6, 'patient', { top: '#d6b8b2', bottom: white }, 'stand',
    { skirt: '#d5dbe0', size: .84, bag: '#e2e0da', bagStripe: '#a84a43' }],
  ['front-d3', shops + .15, 'patient', { top: '#d3d0c8', bottom: black }, 'walk', { print: 'floral' }],
  ['front-d4', shops - .12, 'porter', { ...own, top: '#c3ccd2', bottom: jeans, rolled: true }, 'walk-r'],
  ['front-d5', road + .2, 'elder', { top: '#b9b4a6', bottom: dark }, 'serve'],

  ['front-e1', .3, 'patient', { top: '#4f6143', bottom: '#d9cba4' }, 'stand', { skirt: '#d9cba4' }],
  ['front-e2', shops + .7, 'clerk', { ...own, top: '#dfe0dc', bottom: grey, rolled: true }, 'stand', { shorts: true }],
  ['front-e3', shops + .35, 'barber', { ...own, top: '#cdbfc4', bottom: '#b7bcc2', rolled: true }, 'walk', { print: 'stripe', bag: '#a8485a' }],
  ['front-e4', shops + .45, 'porter', { ...own, top: '#e4ddca', bottom: black, rolled: true }, 'walk-r', { print: 'plaid', shorts: true, girth: 1.28 }],
  ['front-e5', west - .7, 'mum', { top: white, bottom: '#31293a', jacket: '#e6e0d8' }, 'stand'],
  // The one partly seen at the photograph's left edge, in a striped shirt.
  ['front-a6', west - .9, 'clerk', { ...own, top: '#d9d7cf', bottom: '#27282d', rolled: true }, 'stand', { print: 'bands' }],
]

// A heap of tied white film bags and a sack or two, as lies by the handcart and at the right edge of the photograph.
function sacks(seed: number, wide: number, deep: number) {
  const g = new T.Group(), r = random(seed)
  const whites = ['#d9d7cf', '#c9c6bb', '#e3e0d6', '#b9ab8c', '#cbd0d2']
  for (let i = 0; i < 9; i++) {
    const made = bag(g, (['bag-0', 'bag-1', 'bag-2'] as const)[i % 3], whites[i % whites.length])
    const s = .95 + r() * .5, up = i > 5
    made.scale.set(s, s * (.6 + r() * .35), s)
    made.position.set((r() - .5) * (wide - .3) * (up ? .5 : 1), up ? .2 + r() * .1 : -.005, (r() - .5) * (deep - .24) * (up ? .4 : 1))
    made.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .5)
  }
  g.add(contactShadow(wide * 1.25, deep * 1.3))
  return g
}

// The cart of the photograph: metal cans stood on the bed, baskets heaped at the far end.
function loadedCart() {
  const g = handcart(37)
  for (const [x, z, radius, high] of [[.34, -.11, .12, .36], [.34, .13, .115, .34], [.08, .1, .125, .4], [.07, -.14, .1, .3]]) {
    const can = milkChurn(radius, high)
    can.position.set(x, .678, z)
    can.rotation.y = x * 9
    g.add(can)
  }
  const under = basket(.21, .22)
  under.position.set(-.34, .68, .02)
  const over = basket(.19, .18)
  over.position.set(-.36, .9, -.01)
  over.rotation.z = .2
  // The long dark pole laid across the far rail, past the handles.
  rod(g, [-.55, .926, .322], [1.45, .932, .326], .022, new T.MeshStandardMaterial({ color: '#2c2621', roughness: .6, metalness: .25 }), 10)
  g.add(under, over)
  return g
}

function things(stand: Stand) {
  const put = (model: T.Object3D, id: string, yaw = 0, shade?: [number, number]) => {
    if (shade) model.add(contactShadow(...shade))
    stand(model, id, yaw)
  }
  put(loadedCart(), 'front-cart', .04)
  put(sacks(71, .8, .6), 'front-sacks', .2)
  put(sacks(19, .9, .55), 'front-sacks-west', -.15)
  put(basinStand(), 'front-basin', .2, [.6, .6])
  const seat = stool(aged('#5c4229'), .5, .17)
  const cloth = laceCover(.19, .25)
  cloth.position.y = .5
  seat.add(cloth)
  put(seat, 'front-stool', .4, [.5, .5])
  for (const [id, height, seed, tip] of [['front-bin-a', .5, 3, 0], ['front-bin-b', .46, 8, .16], ['front-bin-c', .52, 5, 0]] as const) {
    const bin = new T.Group()
    laneBin(bin, 0, 0, height, seed, tip)
    put(bin, id, seed)
  }
  const perch = slatCrate(.42, .43, .38, 4)
  put(perch, 'front-b13', .3 + .04, [.55, .5])
  const cane = basket(.2, .27)
  put(cane, 'front-basket', 0, [.55, .55])
  const pair = new T.Group(), low = slatCrate(.42, .26, .4, 2), top = slatCrate(.4, .24, .38, 5)
  top.position.set(.015, .262, -.01)
  top.rotation.y = .14
  pair.add(low, top)
  put(pair, 'front-crates', .1, [.58, .55])
  // Its wall end stands on the shop front, its poles on the pavement.
  put(poleAwning(), 'front-awning')
  put(bagHeap(), 'front-red-bags', .1)
  put(furledCanvas(), 'front-canvas', .7)
  put(yellowPost(), 'front-post')
  put(redTin(), 'front-tin', .25)
  put(loadedTruck(), 'front-truck', Math.PI)
}

// The vest man's sack truck with a carton stood on its plate. Its load faces -Z.
function loadedTruck() {
  const g = sackTruck(false), load = new T.Group(), box = carton(.34, .46, .22, 6)
  box.position.set(0, .056, -.145)
  load.add(box)
  load.rotation.x = .14
  g.add(load)
  return g
}

// stand sets a model at its place in the plan's standing list.
// Returns the ids it set down.
export function roadFrontLife(place: Stand) {
  const built = new Set<string>()
  const stand: Stand = (model, id, yaw, y) => { built.add(id); return place(model, id, yaw, y) }
  things(stand)
  // Thirty-five figures are too many for the smaller texture tiers' memory and frame rate: they get every other one.
  figures.forEach((f, n) => { if (tier === 'high' || n % 2 === 0) figure(f, stand, n) })
  return built
}
