import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, rod, random } from '../../../../../../engine/objects'
import { reclaimed } from '../../../../../materials/reclaimed'
import { plasticDrawers } from '../../../../../components/household/plastic-drawers'
import { homeY, loftY } from './plan'

// The attic above Mei's flat, filled as the room below is: drawers, boxes, bags and a small toilet
// directly over the lower one. The contents are inferred from how crowded the lower room is.
export function attic(g: T.Group) {
  const y = loftY, r = random(5150)
  const tile = '#b9c2bb', pan = '#e4e0d2', pipe = '#8f9088'
  const toiletStart = g.children.length
  // Toilet corner above the lower toilet: a half wall, a pan, a high cistern and a stack pipe.
  box(g, [-12.14, y + 1.195, -4.5], [.8, 2.39, .08], tile)
  // A side wall with a shut door closes the corner off from the room.
  for (const [a, b] of [[-5.71, -5.47], [-4.77, -4.52]]) box(g, [-11.76, y + 1.192, (a + b) / 2], [.06, 2.384, b - a], tile)
  box(g, [-11.76, y + 2.195, -5.12], [.06, .39, .7], tile)
  box(g, [-11.76, y + 1, -5.12], [.035, 2, .68], '#5a6b5c')
  box(g, [-11.725, y + 1, -4.9], [.025, .1, .03], '#b59a5c')
  box(g, [-12.22, y + .15, -5.18], [.5, .3, .56], pan)
  box(g, [-12.22, y + .33, -5.18], [.42, .05, .5], '#2a2926')
  box(g, [-11.78, y + 1.5, -5.6], [.3, .34, .16], pan)
  rod(g, [-11.78, y + 1.33, -5.6], [-12.1, y + .32, -5.3], .018, pipe, 6)
  rod(g, [-12.46, homeY + .2, -5.62], [-12.46, y + 2.4, -5.62], .05, pipe, 8)
  box(g, [-12.0, y + .12, -4.7], [.28, .24, .28], '#3f6c9a')
  box(g, [-12.0, y + .01, -5.0], [.7, .02, .9], '#9aa59c')
  for (const part of g.children.slice(toiletStart)) tag(part, 'home-attic-toilet')
  // Drawers and boxes in the narrow part, under the hanging clothes.
  for (const [i, z] of [-4.35, -3.95, -3.55].entries()) {
    const d = plasticDrawers(3 + i % 2, i + 1)
    d.position.set(-11.12, y, z)
    d.rotation.y = -Math.PI / 2
    g.add(tag(d, 'home-plastic-drawers'))
  }
  // The wide room over the flat: a back row of drawer towers, boxes by the east wall, bags and a stool.
  const row: [number, number, number][] = [[-9.7, -5.4, 5], [-9.27, -5.4, 4], [-8.84, -5.4, 6]]
  row.forEach(([x, z, rows], i) => {
    const d = plasticDrawers(rows, i + 3)
    d.position.set(x, y, z)
    g.add(tag(d, 'home-plastic-drawers'))
  })
  const carton = ['#a88a5e', '#9a7c52', '#b89c70', '#8d7048']
  const cartonStart = g.children.length
  for (const [x, z, n] of [[-8.12, -4.2, 4], [-8.12, -3.5, 3], [-8.1, -4.8, 2]] as const)
    for (let i = 0; i < n; i++)
      box(g, [x + (r() - .5) * .05, y + .2 + i * .4, z], [.5, .38, .55], carton[Math.floor(r() * 4)]).rotation.y = (r() - .5) * .25
  for (const part of g.children.slice(cartonStart)) tag(part, 'home-cartons')
  about(g, 'home-bundles', () => { for (const [x, z, c] of [[-9.0, -4.7, '#c9c3b4'], [-9.25, -4.35, '#7a8f9a'], [-8.7, -4.5, '#b79a7a']] as const) {
    box(g, [x, y + .17, z], [.45, .34, .3], c).rotation.y = r() * 2
    box(g, [x, y + .36, z], [.34, .08, .22], c).rotation.y = r() * 2
  } })
  // Suitcase, thermos, a fan on a crate and a stool, as on the lower floor.
  about(g, 'home-suitcase', () => { box(g, [-8.55, y + .17, -3.35], [.62, .34, .4], '#6c4a3a') })
  about(g, 'home-thermos', () => { box(g, [-8.85, y + .13, -3.5], [.3, .26, .3], reclaimed(1))
  rod(g, [-8.85, y + .26, -3.5], [-8.85, y + .56, -3.5], .045, '#b9b4a4', 10) })
  about(g, 'home-stool', () => { rod(g, [-9.55, y, -3.9], [-9.55, y + .4, -3.9], .02, '#5c4630', 6)
  box(g, [-9.55, y + .42, -3.9], [.3, .03, .3], reclaimed(2)) })
  // A bundle of bedding rolled on top of the drawers.
  about(g, 'home-bedding-roll', () => { rod(g, [-9.83, y + 1.45, -5.5], [-9.57, y + 1.45, -5.5], .11, '#7f98a3', 12) })
}
