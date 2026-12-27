import * as T from 'three'
import { random, rod, wire } from '../../../../../../engine/objects'

// The wire skimmer the maker scoops with, resting across the rim, and water dripped round the foot.
export function fishballLadle(g: T.Group, top: number, rim: number) {
  const steel = new T.MeshStandardMaterial({ color: '#b6b9b0', roughness: .3, metalness: .85 })
  const skimmer = new T.Group()
  const hoop = new T.Mesh(new T.TorusGeometry(.075, .005, 7, 32), steel)
  hoop.rotation.x = Math.PI / 2
  skimmer.add(hoop)
  for (let i = -3; i <= 3; i++) {
    const x = i * .02, half = Math.sqrt(.075 ** 2 - x ** 2)
    wire(skimmer, [[x, 0, -half], [x, -.022 * half / .075, 0], [x, 0, half]], .0016, steel)
    wire(skimmer, [[-half, 0, x], [0, -.022 * half / .075, x], [half, 0, x]], .0016, steel)
  }
  rod(skimmer, [.075, 0, 0], [.2, .035, 0], .006, steel, 8)
  rod(skimmer, [.2, .035, 0], [.34, .075, 0], .014, '#8a6234', 10)
  skimmer.position.set(rim * .45, top + .03, .04)
  skimmer.rotation.set(.05, -.5, 0)
  g.add(skimmer)
  const r = random(331)
  const wet = new T.MeshStandardMaterial({ color: '#15130f', roughness: .06, metalness: .4, transparent: true, opacity: .5, depthWrite: false })
  for (let i = 0; i < 14; i++) {
    const a = r() * 6.3, d = .26 + r() * .22
    const drop = new T.Mesh(new T.CircleGeometry(.015 + r() ** 2 * .055, 16), wet)
    drop.rotation.x = -Math.PI / 2
    drop.position.set(Math.cos(a) * d, .012 + i * .0001, Math.sin(a) * d)
    drop.scale.y = .5 + r() * .5
    g.add(drop)
  }
}
