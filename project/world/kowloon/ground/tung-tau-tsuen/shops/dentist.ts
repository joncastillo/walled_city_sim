import { about } from '../../../../../../engine/tag'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, glow, random, rod, wire } from '../../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { aged } from '../../../../../materials/oxidation'
import { canvasMap } from '../../../../../materials/surfaces'
import { dentalDetails } from './dentist-details'

export function dentalWindow(g: T.Group, x: number, z: number) {
  const frame = '#607976'
  const enamel = '#dfdfc8'
  about(g, 'road-dentist-backroom', () => { backroom(g, x, z + .81) })
  about(g, 'road-dentist-cabinet', () => { cabinet(g, x + .48, z + .34, enamel) })
  about(g, 'road-dentist-door', () => { door(g, x - .82, z + .11, frame) })
  about(g, 'road-dentist-window', () => { showcase(g, x, z, frame) })
  about(g, 'road-dentist-tube', () => { fitting(g, x + .48, z + .31) })
  const glass = new T.Mesh(new T.PlaneGeometry(1.62, 1.52),
    new T.MeshBasicMaterial({ color: '#c4e7e5', transparent: true, opacity: .14, depthWrite: false }))
  glass.rotation.y = Math.PI
  glass.position.set(x + .48, 1.635, z + .029)
  g.add(glass)
  about(g, 'road-dentures', () => { dentures(g, x, z) })
  dentalDetails(g, x, z)
}

// The wall behind the window: a tiled dado, distempered plaster, the dentist's papers and a shelf of bottles.
function backroom(g: T.Group, x: number, z: number) {
  box(g, [x, 1.24, z], [2.63, 2.45, .06], wallFinish('paint', 57, '#a9bcae'))
  const face = z - .03
  box(g, [x, .72, face - .006], [2.6, 1.34, .012], wallFinish('ceramic', 58, '#d8d9c8'))
  box(g, [x, 1.405, face - .012], [2.586, .035, .024], '#4f6c64')
  const hung = (map: T.Texture, at: [number, number], size: [number, number]) => {
    box(g, [x + at[0], at[1], face - .01], [size[0] + .035, size[1] + .035, .02], '#4a3020')
    const sheet = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshLambertMaterial({ map }))
    sheet.position.set(x + at[0], at[1], face - .022)
    sheet.rotation.y = Math.PI
    g.add(sheet)
  }
  const serif = 'px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
  hung(canvasMap(256, 320, c => {
    c.fillStyle = '#e4dcc0'
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#20303a'
    c.font = 'bold 30' + serif
    c.textAlign = 'center'
    c.fillText('\u7259\u9f52\u69cb\u9020', 128, 38)
    // A molar cut down the middle: enamel, dentine, pulp and two roots in the gum.
    const tooth = (s: number, fill: string) => {
      c.save()
      c.translate(128, 165)
      c.scale(s, s)
      c.beginPath()
      c.moveTo(-70, -55)
      c.bezierCurveTo(-55, -95, -20, -60, 0, -68)
      c.bezierCurveTo(20, -60, 55, -95, 70, -55)
      c.bezierCurveTo(85, -5, 45, 30, 45, 55)
      c.bezierCurveTo(50, 130, 20, 135, 0, 45)
      c.bezierCurveTo(-20, 135, -50, 130, -45, 55)
      c.bezierCurveTo(-45, 30, -85, -5, -70, -55)
      c.fillStyle = fill
      c.fill()
      c.restore()
    }
    c.fillStyle = '#c06a62'
    c.fillRect(30, 190, 196, 100)
    tooth(1, '#fbf6e6')
    tooth(.76, '#e2c47c')
    tooth(.42, '#b6423c')
    c.strokeStyle = '#20303a'
    c.fillStyle = '#20303a'
    c.font = '18' + serif
    for (const [name, y, to] of [['\u7409\u746f\u8cea', 90, 82], ['\u9f52\u9ad3', 160, 128], ['\u7259\u9f66', 236, 60]] as const) {
      c.beginPath()
      c.moveTo(to, y + (y < 100 ? 18 : 0))
      c.lineTo(34, y - 6)
      c.stroke()
      c.fillText(name, 34, y - 12)
    }
  }), [.82, 1.82], [.4, .5])
  hung(canvasMap(384, 272, c => {
    c.fillStyle = '#ebe2c4'
    c.fillRect(0, 0, 384, 272)
    c.strokeStyle = '#9b7a32'
    c.lineWidth = 9
    c.strokeRect(14, 14, 356, 244)
    c.fillStyle = '#2b1a10'
    c.textAlign = 'center'
    c.font = 'bold 46' + serif
    c.fillText('\u7562 \u696d \u8b49 \u66f8', 192, 76)
    for (let y = 108; y < 205; y += 22) c.fillRect(56, y, 272 - (y > 190 ? 110 : 0), 4)
    c.fillStyle = '#a32a1c'
    c.fillRect(262, 188, 50, 50)
  }), [.12, 1.86], [.42, .3])
  box(g, [x + .48, 1.35, face - .08], [1.3, .03, .15], '#5a4634')
  for (const [i, dx] of [-.55, -.42, -.3, -.1, .16, .3, .46, .58].entries()) {
    const high = .08 + (i * 37 % 9) * .012, at = x + .48 + dx
    rod(g, [at, 1.365, face - .085], [at, 1.365 + high, face - .085], .032, ['#6d3b1c', '#c9d4cc', '#356058'][i % 3], 12)
    rod(g, [at, 1.365 + high, face - .085], [at, 1.39 + high, face - .085], .014, '#e6e2d2', 10)
  }
}

// An enamelled steel cabinet on a kick plinth: two sliding leaves below a drawer row, with chromed pulls.
function cabinet(g: T.Group, x: number, z: number, enamel: string) {
  const front = z - .32, chrome = aged('#a9aaa2'), shade = '#c7c8b4'
  box(g, [x, .475, z], [1.63, .77, .64], enamel)
  box(g, [x, .045, z + .02], [1.57, .09, .58], '#3c4a47')
  box(g, [x, .874, z], [1.63, .028, .64], "#aab2aa")
  for (const s of [-1, 1]) {
    const at = x + s * .405
    // Drawer front, then the door with a raised rim and a sunk panel.
    box(g, [at, .762, front - .008], [.775, .15, .016], enamel)
    rod(g, [at - .09, .762, front - .034], [at + .09, .762, front - .034], .009, chrome, 10)
    for (const d of [-.08, .08]) rod(g, [at + d, .762, front - .016], [at + d, .762, front - .034], .006, chrome, 8)
    box(g, [at, .385, front - .004], [.775, .557, .008], shade)
    for (const u of [-1, 1]) box(g, [at + u * .36, .385, front - .013], [.055, .571, .016], enamel)
    for (const v of [-1, 1]) box(g, [at, .385 + v * .255, front - .013], [.662, .055, .014], enamel)
    box(g, [at, .385, front - .012], [.56, .36, .008], enamel)
    rod(g, [x + s * .075, .33, front - .033], [x + s * .075, .47, front - .033], .009, chrome, 10)
    for (const v of [.34, .46]) rod(g, [x + s * .075, v, front - .016], [x + s * .075, v, front - .033], .006, chrome, 8)
    rod(g, [at + s * .25, .66, front - .012], [at + s * .25, .66, front - .022], .013, '#8d8f86', 12)
  }
}

// A half-glazed timber door in its frame: hinges, lever handle, letter slot, kick plate and gold lettering.
function door(g: T.Group, x: number, z: number, paint: string) {
  const skin = wallFinish('paint', 59, paint), jamb = '#465b58', brass = '#b59a58', face = z - .03
  // Stiles and rails round a real opening for the glass.
  for (const s of [-1, 1]) box(g, [x + s * .39, 1.16, z], [.13, 2.3, .06], skin)
  for (const [y, h] of [[2.255, .11], [.71, .16], [.1, .18]]) box(g, [x, y, z], [.65, h, .06], skin)
  box(g, [x, .41, z + .006], [.65, .44, .032], skin)
  box(g, [x, .41, face + .004], [.5, .3, .012], skin)
  box(g, [x, 1.495, z], [.65, 1.41, .012], '#9cb7a9')
  for (const s of [-1, 1]) box(g, [x + s * .312, 1.495, face + .012], [.026, 1.41, .024], jamb)
  for (const y of [.803, 2.187]) box(g, [x, y, face + .012], [.598, .026, .024], jamb)
  for (const s of [-1, 1]) box(g, [x + s * .487, 1.175, z - .012], [.055, 2.35, .088], jamb)
  box(g, [x, 2.367, z - .012], [1.03, .06, .094], jamb)
  for (const y of [.35, 1.2, 2.05]) rod(g, [x - .456, y - .055, face - .006], [x - .456, y + .055, face - .006], .011, brass, 8)
  // Handle on a long plate, with its keyhole.
  box(g, [x + .39, 1.05, face - .006], [.048, .24, .012], brass)
  rod(g, [x + .39, 1.09, face - .012], [x + .39, 1.09, face - .055], .012, brass, 10)
  rod(g, [x + .39, 1.09, face - .055], [x + .29, 1.09, face - .055], .013, brass, 10)
  rod(g, [x + .39, .985, face - .012], [x + .39, .985, face - .016], .01, '#1d1b16', 10)
  box(g, [x, .71, face - .005], [.26, .05, .01], brass)
  box(g, [x, .71, face - .012], [.2, .012, .004], '#1d1b16')
  box(g, [x, .1, face - .005], [.84, .13, .01], aged('#8b8d84'))
  const words = canvasMap(256, 512, c => {
    c.fillStyle = '#8f1d16'
    c.textAlign = 'center'
    c.font = 'bold 92px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    for (const [i, word] of ['\u7259', '\u79d1'].entries()) c.fillText(word, 128, 130 + i * 118)
    c.font = 'bold 44px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    c.fillText('\u88dc \u7259 \u93b6 \u7259', 128, 362)
    c.fillText('\u8acb \u9032', 128, 440)
  })
  const sign = new T.Mesh(new T.PlaneGeometry(.46, .92), new T.MeshLambertMaterial({ map: words, transparent: true, depthWrite: false }))
  sign.rotation.y = Math.PI
  sign.position.set(x, 1.52, z - .008)
  g.add(sign)
}

// A bare fluorescent batten: a folded tin body under the top shelf, two end holders and the glass tube.
function fitting(g: T.Group, x: number, z: number) {
  const body = '#cfd0c2', tube = glow('#dffff7', 2)
  box(g, [x, 2.366, z], [1.56, .024, .105], body)
  for (const s of [-1, 1]) {
    box(g, [x + s * .745, 2.33, z], [.05, .048, .06], body)
    rod(g, [x + s * .72, 2.326, z], [x + s * .693, 2.326, z], .02, aged('#8c8d84'), 16)
  }
  rod(g, [x - .694, 2.326, z], [x + .694, 2.326, z], .017, tube, 14)
  // The starter can and a tired flex running to the corner.
  rod(g, [x + .5, 2.354, z + .045], [x + .5, 2.31, z + .045], .014, '#b9bbb0', 10)
  wire(g, [[x + .77, 2.362, z], [x + .8, 2.33, z + .05], [x + .808, 2.2, z + .2], [x + .808, 2.36, z + .42]], .004, '#2a2822')
}

// The show window: painted timber mullions and rails with glazing beads, a sill board, glass shelves and a fascia.
function showcase(g: T.Group, x: number, z: number, paint: string) {
  const skin = wallFinish('paint', 60, paint), bead = '#8ba19a', chrome = aged('#a9aaa2')
  for (const offset of [-.33, .48, 1.29]) {
    box(g, [x + offset, 1.23, z + .04], [.046, 2.46, .066], skin)
    rod(g, [x + offset, .9, z + .006], [x + offset, 2.4, z + .006], .009, bead, 8)
  }
  for (const y of [.875, 2.425]) {
    box(g, [x + .48, y, z + .034], [1.57, .06, .05], skin)
    rod(g, [x - .305, y, z + .008], [x + 1.265, y, z + .008], .009, bead, 8)
  }
  box(g, [x + .48, .862, z - .004], [1.7, .026, .075], skin)
  // Thin shelves with a polished front edge, carried on pegs at each upright.
  for (const y of [.86, 1.18, 1.51, 2.09, 2.39]) {
    box(g, [x + .48, y, z + .25], [1.586, .018, .37], '#7f9891')
    rod(g, [x - .313, y, z + .065], [x + 1.273, y, z + .065], .011, chrome, 8)
    for (const offset of [-.3, .45, .51, 1.26]) box(g, [x + offset, y - .018, z + .1], [.016, .018, .05], chrome)
  }
}

// Sample sets on plaster bases: two horseshoes of rounded teeth in wax-pink gum, some shown a little open.
function dentures(g: T.Group, x: number, z: number) {
  const q = random(1789)
  const enamel = ['#efe6cc', '#f7f1dc', '#e4d6b0'].map(color => new T.MeshPhongMaterial({ color, shininess: 70, specular: '#8a8678' }))
  const gum = new T.MeshPhongMaterial({ color: '#b9605c', shininess: 55, specular: '#6a4440' })
  const gold = new T.MeshPhongMaterial({ color: '#c59a3e', shininess: 110, specular: '#fff0b0' })
  const plaster = new T.MeshLambertMaterial({ color: '#d9d3c2' })
  // The arch in plan: u from -1 to 1 runs round the horseshoe, its front toward the street.
  const arch = (u: number) => new T.Vector3(.072 * Math.sin(u * 1.45), 0, -.062 * Math.cos(u * 1.45) + .022)
  const ridge = new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => arch(i / 6 - 1))), 20, .0135, 8)
  const cap = new T.SphereGeometry(.0135, 8, 6)
  const crown = new T.SphereGeometry(1, 8, 6)
  const base = new RoundedBoxGeometry(.182, .024, .14, 2, .008)
  for (const y of [.87, 1.19, 1.52]) for (const dx of [-.133, .208, .738, 1.085]) {
    const set = new T.Group()
    set.position.set(x + dx, y, z + .2)
    set.rotation.y = (q() - .5) * .3
    g.add(set)
    const add = (parent: T.Object3D, geometry: T.BufferGeometry, finish: T.Material, at: T.Vector3) => {
      const mesh = new T.Mesh(geometry, finish)
      mesh.position.copy(at)
      parent.add(mesh)
      return mesh
    }
    add(set, base, plaster, new T.Vector3(0, .012, 0))
    const gilt = q() < .3 ? Math.floor(q() * 8) + 2 : -1
    for (const upper of [false, true]) {
      // The upper jaw hinges at the back.
      const jaw = new T.Group()
      jaw.position.set(0, upper ? .074 : .037, .03)
      jaw.rotation.x = upper && q() < .5 ? .2 + q() * .15 : 0
      set.add(jaw)
      add(jaw, ridge, gum, new T.Vector3(0, 0, -.03))
      for (const u of [-1, 1]) add(jaw, cap, gum, arch(u).setZ(arch(u).z - .03))
      for (let j = 0; j < 12; j++) {
        const u = (j + .5) / 6 - 1, at = arch(u), back = Math.abs(u)
        at.y = upper ? -.0165 : .0165
        at.z -= .03
        const tooth = add(jaw, crown, upper && j === gilt ? gold : enamel[Math.floor(q() * 3)], at)
        tooth.scale.set(back > .55 ? .0085 : .0068, back > .55 ? .0085 : .0115 - back * .003, back > .55 ? .0085 : .0052)
        tooth.rotation.y = -u * 1.3
      }
    }
    // A little written price card in front of the base.
    box(set, [0, .012, -.0725], [.06, .017, .003], '#efe4bc')
  }
}
