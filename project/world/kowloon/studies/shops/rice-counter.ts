// The left side of the rice store, after P39: toilet rolls hung on cords, a narrow glazed cabinet, two
// glass display cases on drawer units with an abacus and old chits, and a barred window above. The
// cases' contents, drawers, window glazing and roll lettering are inferred.
import { T, box, rod, place, random, glassCase, canvasMap, wire } from './kit'
import { wares, tinStack, cartons, board } from './wares'
import { bag } from './crumple'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// Thin paper wrapping round a roll: brand bands round each end and the name along the roll.
let wrap: T.MeshStandardMaterial | undefined
function wrapper() {
  if (wrap) return wrap
  const paint = (relief: boolean) => canvasMap(512, 256, c => {
    const r = random(512)
    c.fillStyle = relief ? '#808080' : '#d8d2bf'
    c.fillRect(0, 0, 512, 256)
    if (!relief) for (const x of [128, 384]) {
      c.save()
      c.translate(x, 128)
      c.rotate(Math.PI / 2)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#8a2c20'
      c.font = '900 54px "Microsoft JhengHei", "PingFang TC", serif'
      c.fillText('\u{885b}\u{751f}\u{7d19}', 0, -18, 180)
      c.font = 'bold 30px Georgia, serif'
      c.fillText('TOILET ROLL', 0, 36, 180)
      c.restore()
    }
    if (!relief) {
      c.fillStyle = '#2e5a46'
      for (const y of [16, 226]) c.fillRect(0, y, 512, 14)
    }
    // Creases where the paper was folded and handled.
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = i % 2 ? r() * 40 + (i % 4 > 1 ? 216 : 0) : r() * 256
      c.strokeStyle = i % 3 ? (relief ? '#30303090' : '#6a5a3a28') : (relief ? '#d0d0d090' : '#fffaf055')
      c.lineWidth = .8 + r() * 2
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 46, y + (r() - .5) * 46)
      c.stroke()
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  return wrap = new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: 1.2, roughness: .72 })
}

// The end of a roll: the wound layers and the dark mouth of the core.
let wound: T.MeshStandardMaterial | undefined
function rollEnd() {
  return wound ??= new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(128, 128, c => {
    c.fillStyle = '#d4cebb'
    c.fillRect(0, 0, 128, 128)
    c.strokeStyle = '#8a826a66'
    for (let d = 20; d < 64; d += 3.5) {
      c.beginPath()
      c.arc(64, 64, d, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillStyle = '#6a5436'
    c.beginPath()
    c.arc(64, 64, 19, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#120e08'
    c.beginPath()
    c.arc(64, 66, 14, 0, Math.PI * 2)
    c.fill()
  }) })
}

// A paper parcel folded round dry goods and tied crosswise.
function parcel(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, tone: string, yaw: number) {
  const made = place(g, new T.Group(), x, y, z, yaw)
  box(made, [0, h / 2, 0], [w, h, d], tone)
  box(made, [0, h / 2, 0], [.004, h + .004, d + .004], '#8a2a1e')
  box(made, [0, h / 2, 0], [w + .004, h + .004, .004], '#8a2a1e')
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

  // Two strings of rolls, each roll in its own paper twisted shut at the ends.
  const film = new T.MeshPhysicalMaterial({ color: '#e8ecdf', transparent: true, opacity: .16, roughness: .12, depthWrite: false, side: T.DoubleSide })
  for (let s = 0; s < 2; s++) {
    const x = left + .24 + s * .02, z = -.72 - s * .2
    for (let i = 0; i < 4; i++) {
      const roll = new T.Mesh(new T.CylinderGeometry(.059, .059, .19, 24, 1), [wrapper(), rollEnd(), rollEnd()])
      roll.rotation.set(Math.PI / 2 + (r() - .5) * .2, 0, (r() - .5) * .08)
      roll.scale.z = .94
      place(g, roll, x, 1.38 - i * .117, z + (r() - .5) * .03)
      for (const e of [-1, 1]) {
        // The loose paper gathered into a pleated twist.
        const twist = new T.CylinderGeometry(.008, .04, .028, 18, 2, true), at = twist.attributes.position
        for (let j = 0; j < at.count; j++) {
          const a = Math.atan2(at.getZ(j), at.getX(j)), k = 1 + .3 * Math.sin(a * 9 + i)
          at.setXYZ(j, at.getX(j) * k, at.getY(j), at.getZ(j) * k)
        }
        twist.computeVertexNormals()
        const end = place(roll, new T.Mesh(twist, glossy({ color: '#cfc8b2', side: T.DoubleSide }, .05)), 0, e * .109, 0)
        end.rotation.x = e < 0 ? Math.PI : 0
      }
    }
    // The cord runs down behind the string and knots under the lowest roll.
    rod(g, [x - .055, 1.56, z], [x - .055, .98, z], .003, '#b8a880', 5)
    for (let i = 0; i < 4; i++) place(g, new T.Mesh(new T.TorusGeometry(.061, .0022, 5, 28), aged('#8a7a52')), x, 1.38 - i * .117, z)
    place(g, new T.Mesh(new T.CylinderGeometry(.045, .09, .66, 14, 4, true), film), x, 1.22, z)
    rod(g, [x, 1.55, z], [-1.62, 1.82, z - .08], .003, '#cfc8b4', 4)
    bag(g, x, .9, z, .05, .09, '#cfd0c4', s + 3)
  }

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
    for (let j = 0; j < 4; j++) parcel(g, left + .28 + (j % 2) * .17, .496, z - .17 + Math.floor(j / 2) * .2 + r() * .06, .1 + r() * .03, .045 + r() * .03, .09 + r() * .03, ['#a48a62', '#c9bc98', '#8f7a56'][(i + j) % 3], (r() - .5) * .6)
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
