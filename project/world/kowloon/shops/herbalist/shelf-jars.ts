import { about } from '../../../../../engine/tag'
import { glassJar, herbs, porcelainJar } from '../../../../components/retail/herb-jar'
import { shopEntry, type CounterKit } from '../shared/counter-plan'
import { wallShelves } from '../shared/fittings'

// Three boards of herb stock: tall glass below, glazed jars in the middle and small jars on top.
export function shelfJars(kit: CounterKit, tag: string) {
  // The boards stop short of the drawer cabinet across the back.
  const end = 3.31, tops = wallShelves(kit, tag, end), { r } = kit
  about(kit.g, tag, () => {
    for (const [row, top] of tops.entries()) {
      let z = shopEntry.counterStart + .16, i = row * 2
      while (z < end) {
        const herb = herbs[i % herbs.length], porcelain = row === 1 ? i % 4 !== 3 : row === 2 && i % 3 === 0
        const radius = porcelain ? .1 + r() * .022 : .078 + r() * .022
        const height = porcelain ? .25 + r() * .06 : [.3, .24, .22][row] + r() * .045
        const jar = porcelain ? porcelainJar(radius, height, herb.name, i % 5 ? '#d9ded3' : '#cdbf9a')
          : glassJar(radius, height, herb, .55 + r() * .3, i % 3 ? '#8e2a1f' : '#2f4a3a')
        z += radius
        if (z + radius > end) break
        jar.position.set(1.08 + (r() - .5) * .05, top, z)
        jar.rotation.y = -Math.PI / 2 + (r() - .5) * .3
        kit.g.add(jar)
        z += radius + .025 + r() * .03
        i++
      }
    }
  })
}
