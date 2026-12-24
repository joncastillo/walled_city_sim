import * as T from 'three'
import { about, tag } from '../../../../../engine/tag'
import { box, rod, wire } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { aged } from '../../../../../materials/oxidation'
import { windowAircons } from '../../../../../components/household/window-aircon'
import { solid } from '../../../../../components/household/cloth/print'
import { greenBalcony } from '../../../../../components/architecture/photo-balconies/green-balcony'
import { barredWindow, slatRack, type BarredWindow } from '../../../../../components/architecture/photo-balconies/barred-window'
import { whiteFront } from '../../../../../components/architecture/photo-balconies/white-front'
import { tier } from '../../../../../engine/quality'
import { bayWidth, stalls } from './plan'

// Upper floors copied from public/references/study-5.jpg. The photo's left is this front's east end, so its left
// tower, centre block and right block fall on the three eastern bays. Which storey each takes is chosen by eye.
// These storeys get no random cage or windows.
export const study5Cells = new Set(['9:4', '8:3', '8:2', '7:3'])

type Cell = { x: number, y: number, z: number, bay: number, level: number }

export function study5Front(g: T.Group, cells: Cell[]) {
  // A group whose +x is to the right and +z out from the wall, as seen from the road.
  const on = (key: string, id: string) => {
    const c = cells.find(c => c.bay + ':' + c.level === key)!
    const at = new T.Group()
    at.position.set(c.x, c.y, c.z)
    at.rotation.y = Math.PI
    g.add(tag(at, id))
    return at
  }
  on('9:4', 'road-photo-balcony').add(greenBalcony())
  on('7:3', 'road-photo-white-front').add(whiteFront())

  // The centre block's beige render, two storeys of it, and its windows.
  const beige = wallFinish('exterior', 57, '#b7a68a')
  const window = (at: T.Group, x: number, y: number, look: BarredWindow) => {
    const made = barredWindow(look)
    made.position.set(x, y, 0)
    at.add(made)
  }
  const upper = on('8:3', 'road-photo-windows'), lower = on('8:2', 'road-photo-windows')
  for (const at of [upper, lower]) box(at, [0, 1.415, .004], [bayWidth - .05, 2.6, .004], beige)
  // Top row, left to right: a to e.
  window(upper, -1.17, .72, { w: .34, h: 1.25, seed: 21 })
  window(upper, -.62, .72, { w: .46, h: 1.34, seed: 26, frame: '#b9b4a4' })
  window(upper, .06, .78, { w: .3, h: 1.26, seed: 24 })
  window(upper, .56, .92, { w: .34, h: 1.06, seed: 29, iron: '#4a463c' })
  window(upper, 1.01, .7, { w: .28, h: .94, seed: 30, frame: '#cfcabb', guard: 0, open: true })
  // The narrow one low at the left, then the two on the strip below.
  window(upper, -1.44, .3, { w: .14, h: 1.3, seed: 33 })
  window(lower, -.66, 1.62, { w: .34, h: .7, seed: 37, frame: '#6a4430', guard: .08 })
  window(lower, -.4, .2, { w: .86, h: 1.18, seed: 44, frame: '#3c322a' })

  // The cream conditioner on its angle bracket under d and e, with the drip stain it has left.
  const unit = windowAircons(tier === 'low')(212, 'used')
  unit.scale.set(.72, .72, .66)
  unit.position.set(.36, .42, .14)
  upper.add(unit)
  const rust = aged('#5a3e2c')
  for (const x of [.14, .58]) {
    box(upper, [x, .235, .145], [.028, .022, .27], rust)
    rod(upper, [x, .08, .014], [x, .225, .25], .01, rust, 6)
    box(upper, [x, .16, .013], [.034, .17, .012], rust)
  }
  wire(upper, [[.56, .3, .2], [.62, .14, .1], [.62, .09, .04]], .007, '#8a897c')
  box(upper, [.38, .24, .0095], [.2, .2, .001], solid('#6a5f4c', 1))
  const rack = slatRack(.5, .24)
  rack.position.set(.88, .3, 0)
  upper.add(rack)

  // At the second stall: black pans under the trestle, ladles hung from its front and a striped carrier at the end.
  about(g, 'road-stall-2', () => {
    const s = stalls[1], black = aged('#2e2c28'), tin = solid('#9a9a92', .35, .7)
    const front = s.north - .008
    for (const [x, z, radius, high] of [[s.east - .36, s.north + .2, .14, .17], [s.east - .68, s.north + .17, .11, .22], [s.east - .34, s.north + .2, .11, .09]]) {
      const y = x === s.east - .34 ? .178 : .002
      rod(g, [x, y, z], [x, y + high, z], radius, black, 18)
      rod(g, [x, y + high - .002, z], [x, y + high + .012, z], radius + .012, black, 18)
      rod(g, [x, y + high + .012, z], [x, y + high + .045, z], .022, black, 8)
    }
    rod(g, [s.east - .85, .78, front - .02], [s.east - .2, .78, front - .02], .007, black, 6)
    for (const x of [s.east - .83, s.east - .22]) rod(g, [x, .78, front - .02], [x, .8, front + .03], .006, black, 5)
    for (const [i, x] of [.74, .6, .47, .34].entries()) {
      const at = s.east - x, long = .2 + (i % 3) * .05
      wire(g, [[at, .795, front - .014], [at, .775, front - .03], [at, .78 - long, front - .025]], .005, i % 2 ? tin : black)
      const bowl = new T.Mesh(new T.SphereGeometry(.036 + (i % 2) * .008, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), i % 2 ? tin : black)
      bowl.position.set(at, .78 - long, front - .025)
      bowl.scale.z = .45
      bowl.material.side = T.DoubleSide
      g.add(bowl)
    }
    // White film bag with grey stripes, slumped on its own weight, hung by both handles from a nail.
    const bag = new T.SphereGeometry(.11, 20, 16), p = bag.attributes.position, colors = new Float32Array(p.count * 3)
    const white = new T.Color('#d8d6cc'), grey = new T.Color('#6f747a')
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), pinch = 1 - Math.max(0, y / .11) * .65
      p.setXYZ(k, x * pinch + Math.sin(y * 70) * .006, y * 1.25, z * pinch * .65)
      ;(Math.floor((x + 1) / .034) % 2 ? grey : white).toArray(colors, k * 3)
    }
    bag.setAttribute('color', new T.BufferAttribute(colors, 3))
    bag.computeVertexNormals()
    const sack = new T.Mesh(bag, new T.MeshStandardMaterial({ vertexColors: true, roughness: .45 }))
    sack.position.set(s.east - .08, .52, front - .09)
    g.add(sack)
    for (const dx of [-.035, .035]) wire(g, [[s.east - .08 + dx, .62, front - .09], [s.east - .08 + dx * .4, .74, front - .06], [s.east - .08, .79, front - .012]], .006, '#c9c7bd')
  })
}
