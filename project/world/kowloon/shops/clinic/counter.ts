import type { CounterShop } from '../shared/counter-plan'
import { clinic } from './plan'
import { about } from '../../../../../engine/tag'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { floorContact } from '../../studies/shops/contact'
import { counterTools, deskThings, slips, stoolCushion } from './details'
import { medicineCabinet } from '../shared/medicine-cabinet'

export const counter: CounterShop = {
  ...clinic, seed: 702, tag: 'road-clinic', coolLight: true,
  fit(kit) {
    const { g, wood, r } = kit
    about(g, 'road-clinic-stools', () => { for (const z of [1.1,2.52]) stool(g,wood,.989,z); stoolCushion(g) })
    about(g, 'road-clinic-table', () => { table(g,wood,1.09,1.8); deskThings(g) })
    about(g, 'road-clinic-pulse-pillow', () => { pulsePillow(g,1.075,.791,1.8) })
    about(g, 'road-clinic-books', () => { books(g, r); slips(g) })
    about(g, 'road-clinic-counter', () => { counterTools(g) })
    about(g, 'road-clinic-walls', () => { hangings(g) })
    medicineCabinet(kit)
    floorContact(g)
  },
}

// Thread-bound medical books on the counter: soft paper covers, a pasted title slip and stitches down the spine.
function books(parent: T.Object3D, r: () => number) {
  const slip = (title: string) => new T.MeshLambertMaterial({ map: canvasMap(64, 256, c => {
    c.fillStyle = '#e4d8b4'
    c.fillRect(0, 0, 64, 256)
    c.strokeStyle = '#5a4630'
    c.lineWidth = 3
    c.strokeRect(5, 5, 54, 246)
    c.fillStyle = '#231a10'
    c.font = 'bold 42px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    c.textAlign = 'center'
    for (let i = 0; i < title.length; i++) c.fillText(title[i], 32, 54 + i * 52)
  }) })
  const titles = ['\u672c\u8349\u7db1\u76ee', '\u50b7\u5bd2\u8ad6', '\u9ec3\u5e1d\u5167\u7d93'].map(slip)
  let y = .844
  for (let i = 0; i < 7; i++) {
    const high = .024 + r() * .022, wide = .2 + r() * .05, long = .27 + r() * .05
    const book = new T.Group()
    book.position.set(-1.07 + r() * .03, y, 1.4 + r() * .05)
    book.rotation.y = (r() - .5) * .4
    parent.add(book)
    const cover = ['#2f4358', '#3d5650', '#6a4630', '#28384a'][i % 4]
    // Leaves a little inside the covers, ruled by their fold lines.
    box(book, [.004, high / 2, 0], [wide - .012, high - .007, long - .012], '#d8c9a0')
    for (let k = 1; k < 4; k++) box(book, [.004, .0035 + k * (high - .007) / 4, 0], [wide - .0105, .0007, long - .0105], '#a8966c')
    for (const at of [.002, high - .002]) box(book, [0, at, 0], [wide, .004, long], cover)
    box(book, [-wide / 2 + .004, high / 2, 0], [.008, high, long], cover)
    for (let k = 0; k < 4; k++) {
      const z = -long / 2 + .035 + k * (long - .07) / 3
      wire(book, [[-wide / 2 - .001, .001, z], [-wide / 2 - .002, high / 2, z], [-wide / 2 - .001, high + .0008, z], [-wide / 2 + .03, high + .0008, z]], .0013, '#d9cfae')
    }
    y += high + .0005
    if (i === 6) {
      const title = new T.Mesh(new T.PlaneGeometry(.045, .18), titles[0])
      title.rotation.x = -Math.PI / 2
      title.position.set(.045, high + .001, -.02)
      book.add(title)
    } else if (i % 2 === 0) {
      // The spine toward the customer carries its own slip.
      const title = new T.Mesh(new T.PlaneGeometry(.14, high * .8), titles[i % 3])
      title.position.set(0, high / 2, -long / 2 - .0008)
      title.rotation.y = Math.PI
      book.add(title)
    }
  }
}

// The wrist rest for taking a pulse: a stuffed cotton bolster that settles flat on the table, with piped ends.
function pulsePillow(parent: T.Object3D, x: number, y: number, z: number) {
  const r = random(41)
  const cloth = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 256, c => {
    c.fillStyle = '#8d3f2e'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 3) {
      c.fillStyle = i % 2 ? '#ffffff14' : '#00000020'
      c.fillRect(i, 0, 1, 256)
      c.fillRect(0, i, 256, 1)
    }
    c.strokeStyle = '#d6ac6060'
    c.lineWidth = 2
    for (let u = 16; u < 256; u += 42) for (let v = 20; v < 256; v += 44) {
      c.beginPath()
      for (let k = 0; k < 4; k++) c.ellipse(u + Math.cos(k * 1.571) * 6, v + Math.sin(k * 1.571) * 6, 6, 3, k * 1.571, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = '#e8c9a016'
      c.fillRect(90 + r() * 80, r() * 256, 2 + r() * 20, 2 + r() * 6)
    }
  }) })
  // Profile from one end centre to the other, turned about the long axis.
  const profile = [[0, -.162], [.035, -.166], [.052, -.16], [.063, -.146], [.069, -.11], [.066, -.04], [.064, 0], [.066, .04], [.069, .11], [.063, .146], [.052, .16], [.035, .166], [0, .162]]
  const body = new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 32)
  body.rotateZ(Math.PI / 2)
  const at = body.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i)
    const angle = Math.atan2(py, pz), crease = 1 + .045 * Math.sin(angle * 9 + px * 30) * Math.max(0, Math.abs(px) / .162 - .55)
    // Flattened where it rests, and pressed where many wrists have lain.
    const dent = py > 0 ? .011 * Math.exp(-((px / .06) ** 2)) * (py / .065) : 0
    at.setXYZ(i, px, Math.max(-.046, py * crease * .92) - dent, pz * crease * (py < -.02 ? 1.09 : 1))
  }
  body.computeVertexNormals()
  const pillow = new T.Mesh(body, cloth)
  pillow.position.set(x, y + .046, z)
  parent.add(pillow)
  for (const s of [-1, 1]) {
    const piping = new T.Mesh(new T.TorusGeometry(.0625, .0035, 6, 32), new T.MeshLambertMaterial({ color: '#c99f55' }))
    piping.rotation.y = Math.PI / 2
    piping.scale.set(1.04, .8, 1)
    piping.position.set(x + s * .146, y + .05, z)
    parent.add(piping)
    rod(parent, [x + s * .163, y + .046, z], [x + s * .171, y + .046, z], .009, '#c99f55', 10)
  }
}

// A round wooden stool: a dished seat with a rounded edge, splayed turned legs through it and two tiers of rails.
function stool(parent: T.Object3D, wood: T.Material, x: number, z: number) {
  const outline = [[0, .428], [.19, .428], [.212, .431], [.224, .441], [.229, .456], [.224, .471], [.212, .481], [.19, .484], [.12, .478], [0, .475]]
  const seat = new T.Mesh(new T.LatheGeometry(outline.map(([a, b]) => new T.Vector2(a, b)), 40), wood)
  seat.position.set(x, 0, z)
  parent.add(seat)
  const foot = .158, head = .105
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    const at = (y: number): [number, number, number] => [x + s * (foot - (foot - head) * y / .43), y, z + d * (foot - (foot - head) * y / .43)]
    rod(parent, at(0), at(.09), .0205, wood, 14)
    rod(parent, at(.09), at(.3), .025, wood, 14)
    rod(parent, at(.3), at(.43), .021, wood, 14)
    for (const y of [.09, .3]) rod(parent, at(y - .006), at(y + .006), .0275, wood, 14)
    // The end of each leg shows through the seat, wedged.
    rod(parent, [x + s * head, .476, z + d * head], [x + s * head, .4815, z + d * head], .016, '#3a2718', 10)
  }
  for (const [y, along] of [[.13, true], [.2, false]] as const) {
    const out = foot - (foot - head) * y / .43
    for (const s of [-1, 1]) rod(parent, along ? [x - out, y, z + s * out] : [x + s * out, y, z - out], along ? [x + out, y, z + s * out] : [x + s * out, y, z + out], .0125, wood, 10)
  }
}

// The doctor's table: a framed plank top with softened edges, square legs, aprons, one drawer and low rails.
function table(parent: T.Object3D, wood: T.Material, x: number, z: number) {
  const w = .65, d = .72, top = .791
  const slab = (at: [number, number, number], size: [number, number, number], round: number) => {
    const geometry = new RoundedBoxGeometry(...size, 2, round)
    const uv = geometry.attributes.uv, tile = wood.userData.grain
    if (tile) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(size[0], size[2]) / tile, uv.getY(i) * Math.min(size[0], size[2]) / tile + at[0] * 3)
    const mesh = new T.Mesh(geometry, wood)
    mesh.position.set(...at)
    parent.add(mesh)
  }
  slab([x, top - .018, z], [w, .036, d], .012)
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const lx = x + s * (w / 2 - .06), lz = z + e * (d / 2 - .06)
    slab([lx, (top - .036) / 2, lz], [.052, top - .036, .052], .008)
  }
  for (const e of [-1, 1]) box(parent, [x, top - .09, z + e * (d / 2 - .06)], [w - .172, .104, .02], wood)
  box(parent, [x + w / 2 - .06, top - .09, z], [.02, .104, d - .172], wood)
  // The drawer faces the doctor's chair side, toward the middle of the shop.
  box(parent, [x - w / 2 + .06, top - .09, z], [.016, .104, d - .172], '#2d2116')
  box(parent, [x - w / 2 + .044, top - .09, z], [.016, .086, d - .2], wood)
  rod(parent, [x - w / 2 + .036, top - .09, z], [x - w / 2 + .012, top - .09, z], .008, '#b08c4c', 10)
  rod(parent, [x - w / 2 + .016, top - .09, z], [x - w / 2 + .004, top - .09, z], .017, '#b08c4c', 14)
  for (const e of [-1, 1]) box(parent, [x, .15, z + e * (d / 2 - .06)], [w - .172, .036, .022], wood)
  box(parent, [x, .15, z], [.036, .036, d - .172], wood)
}

// What a practitioner hangs up: a lacquer board over the cabinet, a meridian chart and a pair of scrolls.
function hangings(parent: T.Object3D) {
  const hung = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, x: number, y: number, z: number, yaw: number) => {
    const map = canvasMap(Math.round(w * 512), Math.round(h * 512), draw)
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .8 }))
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    parent.add(mesh)
  }
  const serif = 'px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
  hung(1.3, .24, c => {
    c.fillStyle = '#2a1109'
    c.fillRect(0, 0, 666, 123)
    c.strokeStyle = '#b8933f'
    c.lineWidth = 7
    c.strokeRect(8, 8, 650, 107)
    c.fillStyle = '#d8b255'
    c.font = 'bold 76' + serif
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('\u5999 \u624b \u56de \u6625', 333, 65)
  }, 0, 2.252, 3.716, Math.PI)
  box(parent, [0, 2.252, 3.722], [1.34, .27, .008], '#1c0c06')
  const paper = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#d9cba3'
    c.fillRect(0, 0, w, h)
    const r = random(w + h)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < .5 ? '#7a5c2812' : '#fff6d81a'
      c.fillRect(r() * w, r() * h, 2 + r() * 16, 2 + r() * 10)
    }
  }
  // The chart faces into the room from the wall beside the table, with a timber rod at head and foot.
  const wall = 1.438
  hung(.46, .8, c => {
    paper(c, 236, 410)
    c.fillStyle = '#2a1c10'
    c.font = 'bold 30' + serif
    c.textAlign = 'center'
    c.fillText('\u7d93 \u7d61 \u5716', 118, 40)
    c.strokeStyle = '#3a2a1a'
    c.lineWidth = 3
    c.beginPath()
    c.ellipse(118, 90, 22, 28, 0, 0, Math.PI * 2)
    for (const s of [-1, 1]) {
      c.moveTo(118 + s * 14, 115)
      c.quadraticCurveTo(118 + s * 58, 130, 118 + s * 82, 230)
      c.moveTo(118 + s * 40, 150)
      c.quadraticCurveTo(118 + s * 30, 220, 118 + s * 40, 255)
      c.lineTo(118 + s * 30, 385)
      c.moveTo(118 + s * 3, 260)
      c.lineTo(118 + s * 9, 385)
    }
    c.stroke()
    for (const [s, ink] of [[-1, '#a1301f'], [1, '#24506a']] as const) {
      c.strokeStyle = ink
      c.lineWidth = 1.6
      c.beginPath()
      c.moveTo(118 + s * 6, 112)
      c.bezierCurveTo(118 + s * 28, 170, 118 + s * 6, 230, 118 + s * 20, 380)
      c.stroke()
      c.fillStyle = ink
      for (let y = 130; y < 370; y += 27) {
        const x = 118 + s * (13 + 4 * Math.sin(y / 30))
        c.fillRect(x - 2.5, y, 5, 5)
        c.fillRect(x + s * 8, y + 2, s * 34, 1)
        c.fillRect(x + s * 44, y - 2, 8, 9)
      }
    }
  }, wall, 1.55, 1.8, -Math.PI / 2)
  for (const [z, line] of [[1.19, '\u60ac\u58fa\u6fdf\u4e16'], [2.41, '\u674f\u6797\u6625\u6696']] as const) {
    hung(.19, .84, c => {
      c.fillStyle = '#9b2a1c'
      c.fillRect(0, 0, 97, 430)
      c.fillStyle = '#e8c46a'
      c.font = 'bold 66' + serif
      c.textAlign = 'center'
      for (let i = 0; i < 4; i++) c.fillText(line[i], 48, 92 + i * 92)
    }, wall, 1.53, z, -Math.PI / 2)
  }
  for (const [z, w, y, h] of [[1.8, .5, 1.55, .8], [1.19, .22, 1.53, .84], [2.41, .22, 1.53, .84]])
    for (const s of [-1, 1]) rod(parent, [wall - .006, y + s * h / 2, z - w / 2], [wall - .006, y + s * h / 2, z + w / 2], .011, '#4a2c18', 10)
}
