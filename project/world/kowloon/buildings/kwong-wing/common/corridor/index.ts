import { pipeRuns, supplyPipes } from './supply-pipes'
import { mountOnBack } from '../../perimeter'
import { random, rod, wire } from '../../../../../../../engine/objects'
import { about, tag } from '../../../../../../../engine/tag'
import { hangingShirt } from '../../../../../../components/household/clothesline/shirt'
import { birdCage } from '../../../../../../components/household/bird-cage'
import { corridorBags } from './bags'
import { hungHanks } from '../../../../../../components/household/hung-bags'
import { corridorUmbrellas } from './umbrella'
import { cat } from '../../../../../../components/animals/cat'
import { seatedCat } from './seated-cat'
import { corridor, doorZ, lot } from '../../plan'
import { corridorHardware, doorTrim, plant } from './passage'
import { cageZ, laundryPole } from './laundry-pole'
import type { WingKit } from '../../kit'

// The corridor: pipes along the back wall, a drying pole, and on 1/F a bird cage and a pot by a door.
export function passage(kit: WingKit, n: number, y: number, ceiling: number) {
  const { g, wood, iron, span, solid, put, drape, shirt, cloth } = kit
  const firstFitting = g.children.length
  const wall = lot.west
  about(g, 'wing-pipes', () => {
    if (n === 1) {
      put(n, supplyPipes(ceiling - y), 'wing-pipes', 0, y, 0)
      return
    }
    for (const [dx, high, size, color] of pipeRuns)
      rod(g, [wall + dx, y + high, lot.north], [wall + dx, y + high, lot.south], size, color, 8)
    for (const z of [-16.4, -13.1, -9.26]) {
      const pipe = wall + .06
      rod(g, [pipe, y, z], [pipe, ceiling, z], .028, '#6c6f68', 8)
      wire(g, [[wall + .06, y + 2.42, z + .2], [wall + .2, y + 2.3, z + .5], [wall + .04, y + 2.26, z + .9]], .008, '#232321')
    }
    for (let z = lot.north + .6; z < lot.south - .5; z += 1.4) span(wall, wall + .13, z, z + .03, y + 2.22, y + 2.46, iron)
  })
  const x = wall + .34, high = y + 2.14
  let cageHeight = high
  about(g, 'wing-pole', () => {
    const r = random(n * 41)
    const pole = n === 1 ? laundryPole(g, x, high, ceiling, iron) : undefined
    if (pole) cageHeight = pole.cageHeight
    else {
      rod(g, [x, high, -15.9], [x, high, -9.4], .018, '#b59a5c', 8)
      for (const z of [-15.8, -12.6, -9.5]) rod(g, [wall, ceiling - .06, z], [x, high, z], .007, iron, 5)
    }
    for (let z = -15.6; z < -9.7; z += .58 + r() * .09) {
      if (n === 1 && z > -13.2 && z < -12.1) continue
      const color = cloth[Math.floor(r() * cloth.length)]
      if (r() < .5) {
        const yaw = Math.PI / 2 + (r() - .5) * .4
        if (pole) put(n, hangingShirt(color, Math.round(-z * 100)), 'wing-pole', x, pole.shirtHeight(z), z, yaw)
        else shirt(x, high, z, yaw, color)
      } else {
        const width = .24 + r() * .1, drop = .28 + r() * .28
        if (pole) pole.hang(z, width, drop, color)
        else drape(x, high, z, Math.PI / 2, width, drop, color)
      }
    }
  })
  if (n === 1) {
    // Things from the panorama drawing along the 1/F corridor wall: umbrellas, hanks and bags, and two cats on a shelf.
    about(g, 'thing-umbrella', () => {
      span(wall, wall + .015, -10.465, -9.835, y + 1.38, y + 1.42, wood)
      for (let i = 0; i < 7; i++) {
        const z = -10.15 + .27 - i * .09 - .026
        rod(g, [wall + .045, y + 1.401, z], [wall + .09 + (i % 2) * .04, y + 1.401, z], .008, iron, i === 3 ? 20 : 6)
      }
    })
    about(g, 'thing-hung-bags', () => {
      for (const [z, half] of [[-12, .3], [-14.6, .2]])
        span(wall, wall + .022, z - half, z + half, y + 1.7, y + 1.74, wood)
    })
    put(n, corridorUmbrellas(), 'thing-umbrella', wall + .07, y + 1.42, -10.15, Math.PI / 2)
    put(n, hungHanks(3), 'thing-hung-bags', wall + .02, y + 1.72, -12.0, Math.PI / 2)
    put(n, corridorBags(), 'thing-hung-bags', wall + .02, y + 1.72, -14.6, Math.PI / 2)
    about(g, 'thing-cat', () => span(wall, wall + .24, -11.58, -10.78, y + .9, y + .93, wood))
    put(n, seatedCat(), 'thing-cat', wall + .16, y + .9306, -10.96, Math.PI / 2)
    put(n, cat(1, .6, false, true), 'thing-cat', wall + .12, y + .93, -11.35, Math.PI / 2)
    put(n, birdCage(.22, { hookTurn: Math.PI / 2 - .7 }), 'thing-bird-cage', x, cageHeight, cageZ, .7)
    solid(n, wall, wall + .24, -11.58, -10.78)
    solid(n, wall, wall + .18, -10.77, -9.51)
    solid(n, corridor - .245, corridor - .055, doorZ(1) - .715, doorZ(1) - .525)
    put(n, corridorHardware(), 'wing-pipes', 0, y, 0)
  }
  for (const part of g.children.slice(firstFitting)) mountOnBack(part)
  if (n === 1) {
    put(n, plant(77), 'wing-plant', corridor - .15, y, doorZ(1) - .62)
    for (const b of [0, 1, 2]) {
      const trim = doorTrim(b)
      trim.position.y += y
      g.add(tag(trim, 'wing-walls'))
    }
  }
}
