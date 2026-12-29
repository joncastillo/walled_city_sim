// The left side of the rice store, after P39: toilet rolls hung on cords, a narrow glazed cabinet, two
// glass display cases on drawer units with an abacus and old chits, and a barred window above. The
// cases' contents, drawers, window glazing and roll lettering are inferred.
import { T, box, rod, place, glassCase, wire } from './kit'
import { wares, tinStack, cartons, board } from './wares'
import { hangingRolls } from './rice-rolls'
import { grimy } from './flour-wear'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// A paper parcel folded round dry goods and tied crosswise.
function parcel(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, tone: string, yaw: number) {
  const made = place(g, new T.Group(), x, y, z, yaw)
  const paper = grimy(tone, 712, { flour: 0, dirt: .26, grain: true })
  const body = new RoundedBoxGeometry(w, h, d, 2, .005)
  place(made, new T.Mesh(body, paper), 0, h / 2 + .0045, 0)

  // Follow the rounded corners with two separate loops. The outer one
  // rides over the first at the crossing, including under the parcel.
  for (const outer of [false, true]) {
    const span = outer ? w : d, bend = outer ? .0085 : .0064
    // Six samples round each bend, then a straight run to the next.
    const string = new T.TorusGeometry(bend, .00085, 6, 24)
    const at = string.attributes.position
    for (let j = 0; j <= 6; j++) {
      const angle = j * Math.PI / 3
      const reach = bend + .00085 * Math.cos(angle)
      for (let i = 0; i <= 24; i++) {
        const corner = Math.floor(i % 24 / 6)
        const u = (corner === 0 || corner === 3 ? 1 : -1) * (span / 2 - .005)
        const v = (corner < 2 ? 1 : -1) * (h / 2 - .005)
        const a = (corner + i % 6 / 5) * Math.PI / 2
        at.setXYZ(j * 25 + i, u + reach * Math.cos(a), v + reach * Math.sin(a), .00085 * Math.sin(angle))
      }
    }
    string.computeVertexNormals()
    const twine = grimy('#963b27', 714, { flour: 0, dirt: .18 })
    place(made, new T.Mesh(string, twine), 0, h / 2 + .0045, 0, outer ? 0 : Math.PI / 2)
  }
}

export function counter(g: T.Object3D, r: () => number) {
  const left = -1.65, wood = reclaimed(3), dark = '#3a2416', brass = glossy({ color: '#8a7038' }, .45)

  // A small window high on the wall: timber frame, dirty glass, iron bars and a sill.
  const pane = place(g, new T.Group(), left + .008, 2.02, -1.12, Math.PI / 2)
  box(pane, [0, 0, 0], [.44, .62, .006], '#0e100e')
  place(pane, new T.Mesh(new T.PlaneGeometry(.42, .6), glossy({ color: '#3a4440', transparent: true, opacity: .55, depthWrite: false }, .35)), 0, 0, .005)
  const frame = '#4c4a3c'
  for (const x of [-.232, 0, .232]) box(pane, [x, 0, .012], [x ? .034 : .022, .66, .02], frame)
  for (const y of [-.322, .322]) box(pane, [0, y, .012], [.5, .034, .022], frame)
  for (let i = 0; i < 4; i++) rod(pane, [-.165 + i * .11, -.31, .032], [-.165 + i * .11, .31, .032], .006, aged('#4a3a2a'), 8)
  box(pane, [0, -.35, .03], [.54, .028, .06], '#6e685a')

  for (let i = 0; i < 5; i++) wire(g, [[-1.6, 1.54, -.45 - i * .21], [-1.585, 1.45, -.45 - i * .21], [-1.57, 1.49, -.44 - i * .21]], .003, '#3a352c')
  rod(g, [left + .05, 1.56, -.3], [left + .05, 1.5, -1.6], .004, '#3a352c', 4)

  hangingRolls(g, r)

  // The narrow glazed cabinet: timber sides, shelves of packets and a framed door with a knob.
  const cabinet = place(g, new T.Group(), left + .14, 0, -1.55, Math.PI / 2)
  for (const x of [-.2, .2]) box(cabinet, [x, .72, 0], [.025, 1.44, .2], wood)
  box(cabinet, [0, .72, -.096], [.375, 1.44, .006], '#4a473c')
  box(cabinet, [0, 1.46, 0], [.45, .035, .23], wood)
  box(cabinet, [0, .09, .098], [.375, .18, .012], wood)
  for (const y of [.18, .5, .8, 1.1, 1.43]) {
    board(cabinet, -.188, .188, y, 0, .19, '#8d8a7c')
    if (y < 1.4) cartons(cabinet, [wares.snack, wares.candy, wares.milk, wares.soap][Math.floor(y * 3) % 4], -.17, y, 0, 3, 2, [.105, .08, .12], y * 10)
  }
  for (const x of [-.176, .176]) box(cabinet, [x, .8, .112], [.026, 1.25, .016], wood)
  for (const y of [.19, .8, 1.415]) box(cabinet, [0, y, .112], [.33, .026, .016], wood)
  place(cabinet, new T.Mesh(new T.PlaneGeometry(.33, 1.22), glossy({ color: '#9ab0a8', transparent: true, opacity: .14, depthWrite: false }, .5)), 0, .8, .112)
  place(cabinet, new T.Mesh(new T.SphereGeometry(.012, 12, 8), brass), .15, .8, .128)

  // Two glass cases on drawer units.
  const goods = [wares.cigarette, wares.soap, wares.sardine, wares.candy]
  for (const [i, z] of [-.32, -.94].entries()) {
    const unit = place(g, new T.Group(), left + .38, 0, z)
    box(unit, [-.01, .03, 0], [.4, .06, .55], '#1e160e')
    box(unit, [0, .27, 0], [.44, .42, .58], wood)
    box(unit, [.004, .486, 0], [.466, .016, .6], wood)
    for (const y of [.17, .375]) for (const d of [-.142, .142]) {
      box(unit, [.226, y, d], [.012, .185, .265], wood)
      rod(unit, [.232, y + .03, d - .035], [.232, y + .03, d + .035], .006, brass, 8)
    }
    place(g, glassCase(.44, .25, .58, '#8c897a'), left + .38, .494, z)
    // Paper parcels, tins and small boxes laid out below and on the glass shelf.
    for (let j = 0; j < 4; j++) {
      const at = z - .172 + Math.floor(j / 2) * .19 + r() * .022
      const tone = ['#a48a62', '#c9bc98', '#8f7a56'][(i + j) % 3]
      parcel(g, left + .29 + (j % 2) * .18, .4943, at, .1 + r() * .03, .045 + r() * .03, .09 + r() * .03, tone, (r() - .5) * .36)
    }
    tinStack(g, goods[i + 1], left + .22, .496, z + .18, 4, 1, .032, .055, 40 + i)
    cartons(g, goods[i * 2], left + .2, .621, z - .12, 4, 2, [.085, .026, .11], 60 + i)
    cartons(g, goods[i * 2 + 1], left + .26, .621, z + .11, 3, 1, [.1, .045, .13], 70 + i)
  }

  // The shopkeeper's abacus and a spike of old chits on the front case.
  const abacus = place(g, new T.Group(), left + .38, .755, -.3, 1.35)
  for (const e of [-1, 1]) {
    box(abacus, [0, 0, e * .07], [.34, .022, .016], dark)
    box(abacus, [e * .17, 0, 0], [.016, .022, .156], dark)
  }
  box(abacus, [0, .002, -.028], [.34, .016, .008], dark)
  const bead = new T.SphereGeometry(.0095, 10, 8), horn = glossy({ color: '#8a5a2c' }, .4)
  for (let i = 0; i < 13; i++) {
    const x = -.15 + i * .025
    rod(abacus, [x, 0, -.066], [x, 0, .066], .0018, '#b8a070', 5)
    for (const z of [-.056, -.042, -.012, .004, .02, .046, .06]) place(abacus, new T.Mesh(bead, horn), x, 0, z + (r() - .5) * .003).scale.z = .65
  }
  const chits = place(g, new T.Group(), left + .46, .745, -.12)
  rod(chits, [0, 0, 0], [0, .012, 0], .035, '#5a4a32', 14)
  rod(chits, [0, .012, 0], [0, .13, 0], .0025, '#8a8a80', 6)
  for (let i = 0; i < 9; i++) box(chits, [0, .018 + i * .006, 0], [.07, .0015, .05], ['#e2ddc8', '#d8c8a0', '#cfcabb'][i % 3]).rotation.y = r() * 1.2
}
