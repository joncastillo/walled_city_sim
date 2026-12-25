import { about, tag } from '../../../../engine/tag'
import { hangingCloth } from '../../../../components/household/clothesline'
import { inner, stair } from './plan'
import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'

// The arrangement is inferred from Greg Girard's Children on Rooftop, 1989 (M+ 2018.2).
const masts = [
  [-48.68, -5.6, 3.83, .54, 7], [-46.91, -5.6, 4.51, .82, 9],
  [-43.75, -5.6, 3.34, .69, 5], [-40.52, -5.6, 4.22, -.41, 8],
  [-49, -3.72, 4.23, .51, 6], [-49, -.59, 3.02, 1.17, 5],
  [-49, 2.43, 4.76, .64, 9], [-47.67, 3.4, 3.53, -.24, 6],
  [-45.41, 3.4, 4.08, .77, 8], [-41.03, 3.4, 3.82, .48, 7],
]

function yagi(g: T.Group, top: number, count: number, index: number) {
  const metal = aged(index % 3 ? '#a4a399' : '#7e8079')
  const clamp = aged('#77543b')
  const boom = new T.Group()
  boom.position.y = top
  boom.rotation.z = .024 * Math.sin(index * 5)
  g.add(boom)
  const reach = (count - 1) * .216 - .48
  rod(boom, [-.51, 0, 0], [reach + .04, 0, 0], .016, metal)
  box(boom, [0, 0, 0], [.096, .075, .071], clamp)
  for (let i = 0; i < count; i++) {
    const x = -.48 + i * .216
    const span = (.46 - .019 * i) * (count < 7 ? 1.32 : 1)
    const bend = i === count - 1 ? .06 * Math.cos(index) : 0
    rod(boom, [x, .014 - bend, -span], [x, .014 + bend, span], .008, metal, 6)
  }
  box(boom, [-.264, -.024, 0], [.087, .072, .091], '#393632')
  wire(g, [[-.264, top - .041, 0], [-.27, top - .38, .02], [-.12, top - .51, .1],
    [.03, top - .36, .02], [.033, 2.4, 0], [.095, 1.57, .049], [.04, .84, 0]], .009)
}

function clothesline(g: T.Group, a: number, b: number, z: number, y: number, sag: number) {
  const line = (t: number): XYZ => [a + (b - a) * t, y - 4 * sag * t * (1 - t), z]
  about(g, 'home-roof-washing-line', () => { wire(g, [line(0), line(.25), line(.5), line(.75), line(1)], .007, '#928567') })
  if (b-a>2 && z>0) {
    const height = (x:number)=>line((x-a)/(b-a))[1]
    const count = Math.floor((b-a)/.83)
    for (let i=0;i<count;i++) {
      const x = a+(i+.5)*(b-a)/count
      about(g, 'home-roof-laundry', () => { hangingCloth(g,x,height,z,.69,.82+.31*Math.sin(i*7+a),['#ae8c77','#bbc0b4','#5f7478','#cec7a6','#8c635c'][i], '#cbb59b',i%3===0) })
    }
  }
  for (const t of [.12, .19, .22, .54, .86]) {
    const peg = tag(box(g, line(t), [.017, .074, .024], t < .2 ? '#a15d46' : '#927d60'), 'home-clothes-pegs')
    peg.rotation.z = Math.sin(t * 22) * .24
    const [px, py, pz] = line(t)
    about(g, 'home-clothes-pegs', () => { rod(g, [px - .011, py + .012, pz], [px + .011, py + .012, pz], .0035, aged('#8b8c84'), 6) })
  }
  for (const x of [a, b]) about(g, 'home-roof-washing-line', () => {
    rod(g, [x, y - .05, z], [x, y + .03, z], .011, aged('#55514a'), 8)
  })
}

// `southLines` is off where the roof hangs its own washing at that end.
export function aerials(g: T.Group, height: number, southLines = true) {
  // Laid out over a longer roof; squeezed here on to this one.
  const across = (x: number) => inner.west + .15 + (x + 49) * (inner.east - inner.west - .3) / 8.48
  const along = (z: number) => inner.north + .2 + (z + 5.6) * (inner.south - inner.north - .4) / 9
  const rack = new T.Group()
  rack.position.set(0, height, 0)
  g.add(rack)
  const collar = aged('#705644')
  masts.forEach(([x, z, top, angle, count], i) => {
    const pole = new T.Group()
    // Those over the stair head stand on top of it.
    const head = across(x) > stair.west - .12 && along(z) < stair.south
    pole.position.set(across(x), head ? 1.56 : 0, along(z))
    pole.rotation.y = angle
    rack.add(tag(pole, 'home-aerials'))
    rod(pole, [0, 0, 0], [0, top + .08, 0], .022, aged(i % 2 ? '#737975' : '#765440'))
    rod(pole, [0, .858, 0], [0, .92, 0], .066, collar)
    for (const h of [1.12, 2.4, top - .34])
      rod(pole, [0, h, 0], [0, h + .044, 0], .038, collar)
    yagi(pole, top, count, i)
    // Three guys steady the tallest poles, pinned to the roof inside the parapet.
    if (!head && top > 3.5) for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 + i
      const gx = Math.min(inner.east - .08, Math.max(inner.west + .08, across(x) + Math.cos(a) * .55))
      const gz = Math.min(inner.south - .08, Math.max(inner.north + .08, along(z) + Math.sin(a) * .55))
      about(rack, 'home-aerials', () => {
        wire(rack, [[across(x), top * .72, along(z)], [gx, .03, gz]], .004, '#4a453d')
        rod(rack, [gx, 0, gz], [gx, .05, gz], .014, collar)
      })
    }
  })
  clothesline(rack, across(-48.68), across(-46.91), along(-5.6), 2.86, .14)
  clothesline(rack, across(-46.91), across(-43.75), along(-5.6), 2.71, .19)
  if (southLines) {
    clothesline(rack, across(-47.67), across(-45.41), along(3.4), 2.68, .12)
    clothesline(rack, across(-45.41), across(-41.03), along(3.4), 3.02, .26)
  }
}
