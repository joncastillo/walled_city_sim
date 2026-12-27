import * as T from 'three'
import { Bins, rectUV, type Rect, type V3 } from './lot-5-kit'
import { POST } from './post-box-and-phone-paint'

// A public telephone of the 1980s: a coin telephone under an open half-hood of orange glass fibre on a grey steel
// post, with a directory on a shelf. It faces the road (+z). Origin: the foot of the post's front face line; the
// hood is 0.62 m wide. Sizes are typical ones: no photograph of this kiosk is in the sources.
const WIDE = .62, BACK = -.27, LOW = 1.16, HIGH = 1.98, SKIN = .022
const FACE_ROAD: V3 = [0, Math.PI, 0], FACE_UP: V3 = [Math.PI / 2, 0, Math.PI]

export function kiosk(b: Bins, m: T.Material, x: number) {
  // The post behind the hood, on a base plate bolted to a concrete pad.
  const pz = BACK - .05
  b.box(m, [x, .012, pz], [.34, .024, .3], POST.concrete, '#efeee8')
  b.box(m, [x, .03, pz], [.2, .012, .18], POST.steel, '#9a9590')
  for (const [dx, dz] of [[-.075, -.065], [.075, -.065], [-.075, .065], [.075, .065]]) b.shape(m, new T.CylinderGeometry(.011, .011, .02, 6), POST.rust, '#9a8b80', [x + dx, .044, pz + dz])
  b.box(m, [x, 1.03, pz], [.09, 2.0, .09], POST.steel, '#ffffff')
  b.box(m, [x, .09, pz], [.092, .12, .092], POST.rust, '#a3948a')
  b.box(m, [x, 2.035, pz], [.1, .012, .1], POST.steel, '#c9c9c6')
  hood(b, m, x)
  telephone(b, m, x + .04)
  handset(b, m, x - .17)
  shelf(b, m, x)
}

// The hood: a back, a top and two cheeks cut away toward the bottom, lined with punched board. Each cheek is one
// outline drawn out to the thickness of the moulding.
function hood(b: Bins, m: T.Material, x: number) {
  const outline = (grow: number) => {
    const s = new T.Shape(), z0 = BACK + grow, pts: [number, number][] = [[z0, LOW + grow], [BACK + .25 - grow, LOW + grow], [BACK + .47 - grow, 1.6], [BACK + .47 - grow, HIGH - .07], [BACK + .4 - grow, HIGH - grow], [z0, HIGH - grow]]
    pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y))
    s.closePath()
    return s
  }
  for (const side of [-1, 1]) {
    // Extruded along its own z, then turned so that the outline's first axis lies along the world's z.
    const cheek = new T.ExtrudeGeometry(outline(0), { depth: SKIN, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 }).rotateY(-Math.PI / 2)
    b.shape(m, cheek, POST.orange, side < 0 ? '#ffffff' : '#f5ede4', [x + side * (WIDE / 2) + (side < 0 ? SKIN : 0), 0, 0])
    const liner = new T.ExtrudeGeometry(outline(.02), { depth: .004, bevelEnabled: false }).rotateY(-Math.PI / 2)
    b.shape(m, liner, POST.lining, '#e9e7df', [x + side * (WIDE / 2 - SKIN - .001) + (side < 0 ? .004 : 0), 0, 0])
  }
  b.box(m, [x, (LOW + HIGH) / 2, BACK + SKIN / 2], [WIDE - .01, HIGH - LOW, SKIN], POST.orange, '#f2e6dc')
  b.box(m, [x, HIGH - SKIN / 2, BACK + .2], [WIDE - .01, SKIN, .4], POST.orange, '#fbf4ec')
  // The front of the roof is chamfered down to the cheeks' corner.
  b.box(m, [x, HIGH - .04, BACK + .43], [WIDE - .01, SKIN, .1], POST.orange, '#ffffff', [.79, 0, 0])
  b.card(m, POST.lining, [x, (LOW + HIGH) / 2, BACK + SKIN + .002], WIDE - SKIN * 2 - .01, HIGH - LOW - .04, '#e4e2da', FACE_ROAD)
  b.card(m, POST.lining, [x, HIGH - SKIN - .002, BACK + .2], WIDE - SKIN * 2 - .01, .36, '#c9c7bf', [-Math.PI / 2, 0, 0])
  // Two straps clamp the hood's back to the post.
  for (const y of [1.3, 1.85]) b.box(m, [x, y, BACK - .004], [.2, .04, .008], POST.steel, '#b0b3b2')
  // The telephone sign on each cheek, and stickers lower down; one more inside.
  const sign: V3 = [.36, .12, .003]
  for (const side of [-1, 1]) {
    b.plate(m, POST.sign, [x + side * (WIDE / 2 + .0045), 1.84, BACK + .23], sign, '#ffffff', [0, side * -Math.PI / 2, 0])
    for (const [which, y, z, lean] of side < 0 ? [[0, 1.6, .2, .05], [2, 1.42, .14, -.08]] : [[1, 1.58, .19, -.04]]) b.card(m, third(POST.stickers, which), [x + side * (WIDE / 2 + .0055 + which * .0006), y, BACK + z], .1, .15, '#f2efe8', [0, side * -Math.PI / 2, lean])
  }
  b.card(m, third(POST.stickers, 0), [x + .2, 1.31, BACK + SKIN + .004], .08, .12, '#e6e2d8', [0, Math.PI, .1])
  b.card(m, third(POST.stickers, 2), [x - .22, 1.84, BACK + SKIN + .004], .08, .12, '#e6e2d8', [0, Math.PI, -.06])
}

function third([x, y, w, h]: Rect, i: number): Rect { return [x + i * w / 3, y, w / 3, h] }

// The coin telephone: a steel case with a sloped top, its painted face, twelve keys that stand proud, a coin slot
// bezel and the returned-coin cup.
function telephone(b: Bins, m: T.Material, x: number) {
  const w = .25, h = .5, d = .13, y = 1.56, z = BACK + SKIN + d / 2
  b.box(m, [x, y, z], [w, h, d], POST.steel, '#e9e9e6')
  b.box(m, [x, y + h / 2 + .012, z - .012], [w, .03, d], POST.steel, '#d4d6d4', [.35, 0, 0])
  b.card(m, POST.phone, [x, y, z + d / 2 + .0015], w - .008, h - .008, '#ffffff', FACE_ROAD)
  // Keys: 3 by 4 steel buttons in the well painted on the face (the well is at 56..200, 196..372 of 256 x 512).
  const px = (u: number) => x + (u / 256 - .5) * (w - .008), py = (v: number) => y + (.5 - v / 512) * (h - .008)
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const at: V3 = [px(84 + col * 44), py(222 + row * 42), z + d / 2 + .006]
    b.box(m, at, [.03, .028, .009], POST.steel, '#c9cbca')
    // The key's engraved figure: its own twelfth of the keys picture.
    const top = new T.PlaneGeometry(.028, .026), uv = top.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ...rectUV(POST.keys, (col + uv.getX(i)) / 3, 1 - (row + 1 - uv.getY(i)) / 4))
    b.shape(m, top, null, '#ffffff', [at[0], at[1], at[2] + .0052])
  }
  // Coin slot bezel and the cup for returned coins, each standing a little out of the face.
  b.box(m, [px(203), py(95), z + d / 2 + .004], [.02, .04, .006], POST.steel, '#5c5f60')
  for (const [u, v, bw, bh] of [[203, 430, .062, .008], [203, 488, .062, .008], [170, 459, .008, .058], [236, 459, .008, .058]]) b.box(m, [px(u), py(v), z + d / 2 + .006], [bw, bh, .012], POST.steel, '#b4b7b6')
  // The cradle on the left cheek of the case: two prongs the handset hangs in.
  for (const dy of [.0, .028]) b.box(m, [x - w / 2 - .02, y + .12 + dy * 0, z + .035 + dy], [.045, .012, .012], POST.steel, '#6a6d6e')
  // Lock barrel on the right cheek and four security screws.
  b.shape(m, new T.CylinderGeometry(.011, .011, .008, 10).rotateZ(Math.PI / 2), POST.galv, '#c9cbca', [x + w / 2 + .004, y - .08, z])
}

// The handset hangs in its cradle beside the case, and its armoured steel cord loops down and back to the case.
function handset(b: Bins, m: T.Material, x: number) {
  const z = BACK + SKIN + .075, top = 1.72, low = 1.5
  // A bowed handle between the two cups, which face the wall.
  b.tube(m, [[x, top, z], [x, (top + low) / 2 + .05, z + .022], [x, (top + low) / 2 - .05, z + .022], [x, low, z]], .016, POST.plastic, '#ffffff', 12, 18)
  for (const y of [top, low]) {
    b.lathe(m, [[0, 0], [.03, 0], [.033, .012], [.03, .03], [.018, .04], [0, .042]], POST.plastic, '#f2f2f2', [x, y, z - .03], 16, [Math.PI / 2, 0, 0])
  }
  // The cord: out of the lower cup, a long loop under the shelf line, up into the bottom of the case.
  b.tube(m, [[x, low - .015, z], [x - .012, low - .12, z + .02], [x + .02, low - .29, z + .06], [x + .07, low - .34, z + .075], [x + .115, low - .27, z + .04], [x + .12, low - .19, z - .01]], .0065, POST.galv, '#e2e4e3', 7, 44)
  b.lathe(m, [[.009, 0], [.009, .02]], POST.plastic, '#ffffff', [x, low - .03, z], 8)
}

// The directory shelf under the telephone: a steel tray with a lip, the Kowloon directory on it in a steel binder
// chained to the back.
function shelf(b: Bins, m: T.Material, x: number) {
  const y = LOW + .03, z = BACK + SKIN + .11
  b.box(m, [x, y, z], [WIDE - SKIN * 2 - .012, .004, .22], POST.steel, '#d2d4d2')
  b.box(m, [x, y + .012, z + .11], [WIDE - SKIN * 2 - .012, .028, .004], POST.steel, '#c4c6c4')
  for (const side of [-1, 1]) b.box(m, [x + side * .2, y - .05, z - .03], [.004, .1, .16], POST.steel, '#b4b6b4', [0, 0, 0])
  // The book lies a little askew, its pages swollen with damp.
  const at: V3 = [x + .06, y + .03, z + .005], turn = .14
  b.box(m, at, [.2, .052, .27], POST.lining, '#efe9d6', [0, turn, 0])
  b.box(m, [at[0], at[1] + .028, at[2]], [.206, .004, .276], POST.book, '#c9b24e', [0, turn, 0])
  b.card(m, POST.book, [at[0], at[1] + .0308, at[2]], .2, .27, '#fffaf0', [FACE_UP[0], turn, FACE_UP[2]])
  b.tube(m, [[at[0] - .09, at[1] + .02, at[2] - .13], [at[0] - .13, y + .006, z - .06], [x - .2, y + .006, z - .1]], .0035, POST.galv, '#b8bab9', 5, 12)
}
