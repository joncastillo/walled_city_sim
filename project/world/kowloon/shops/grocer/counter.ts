import type { CounterShop } from '../shared/counter-plan'
import { grocer } from './plan'
import { counterJars } from '../shared/fittings'
import { shelfStock } from './shelf-stock'
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { box, rod } from '../../../../../engine/objects'
import { ledgers } from '../../../../components/props/ledger'
import { enamelMug } from '../../../../components/props/enamel-mug'
import type { CounterKit } from '../shared/counter-plan'

// A tin scoop and a thread-tied sheaf of brown paper bags at the near end of the sweet jars.
function scoopAndBags({ g, brass }: CounterKit) {
  for (let i = 0; i < 9; i++) box(g, [-.98 + (i % 3) * .004, .839 + i * .004, .66], [.17, .0035, .125], i % 2 ? '#b08a58' : '#9c764a').rotation.y = .25 + (i % 4) * .03
  const tin = new T.MeshStandardMaterial({ color: '#aeb0a8', roughness: .3, metalness: .8, side: T.DoubleSide })
  const bowl = new T.Mesh(new T.CylinderGeometry(.045, .038, .13, 14, 1, true, -Math.PI / 2, Math.PI), tin)
  bowl.rotation.x = Math.PI / 2
  bowl.position.set(-1.24, .878, .66)
  g.add(bowl)
  rod(g, [-1.24, .866, .595], [-1.24, .87, .5], .011, brass, 8)
}

// At the back end of the counter: the day book, its mug and a tea tin for the takings.
function keeperThings({ g }: CounterKit) {
  const books = ledgers(2, 61, .17, .23, .02)
  books.position.set(-1.14, .836, 2.99)
  books.rotation.y = 1.45
  const mug = enamelMug(.6)
  mug.position.set(-.88, .836, 3.02)
  g.add(books, mug)
  rod(g, [-1.33, .836, 3], [-1.33, .99, 3], .055, '#8c2d22', 16)
  rod(g, [-1.33, .99, 3], [-1.33, 1.005, 3], .058, '#b9a66a', 16)
}

export const counter: CounterShop = {
  ...grocer, seed: 234, tag: 'road-grocer', coolLight: false,
  fit(kit) {
    shelfStock(kit, 'road-grocer-tins')
    counterJars(kit, 'road-grocer-counter-jars')
    about(kit.g, 'road-grocer-counter-jars', () => { scoopAndBags(kit) })
    about(kit.g, 'road-grocer-counter', () => { keeperThings(kit) })
  },
}
