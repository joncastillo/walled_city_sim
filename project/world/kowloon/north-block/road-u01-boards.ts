import * as T from 'three'
import { tag } from '../../../../engine/tag'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tier } from '../../../../engine/quality'
import { weatherBoard } from '../../../components/signs/shop-board'

// The wall of name boards on the city's road front, copied from the 1980s photograph of the frontage with the taxis
// (research photo U01). Each board's place, size, colours and layout are measured from the photo, in its own pixels
// (1080 x 1604). Words marked read are legible there. The photo is too small to read the rest: their wording is
// invented in the trades the legible ones name (dentists and doctors). Which stretch of the front the photo shows is
// not recorded; here the joint between its two buildings stands at the passage mouth.
// Three boards at the pavement's edge, lower than a head, are left out so the walk stays clear.
const scale = 52 // photo pixels to a metre at the wall, from the storey heights
const ground = 1500, joint = 450 // the pavement line and the building joint in the photo
const paper = '#e9e2d2', black = '#1b1714', red = '#b3261c'
// LXGW WenKai TC Medium (SIL Open Font License, public/fonts/signs-brush-OFL.txt), cut to the characters in use.
// Regenerate public/fonts/signs-brush-shop.woff2 if the wording changes.
const brush = '"SignBrushShop", KaiTi, "Microsoft JhengHei", serif'

// Rows from the top, or columns from the left, each as it shows: [characters, ink, size against the other rows].
type Line = [string, string, number?]
type Board = { box: [number, number, number, number], lines: Line[], down?: boolean, kind?: 'cola' | 'tiles' | 'hex', ground?: string, edge?: string, cloth?: boolean, read?: boolean }
// Listed from the back of the stack to the front: a later board hangs in front of the ones it overlaps.
const boards: Board[] = [
  { box: [29, 1215, 100, 1240], lines: [['\u79d1\u7259\u5b89\u6c38', black]] },
  { box: [52, 1211, 80, 1326], lines: [['\u9b91\u99ac\u826f\u7259\u79d1', black]], down: true },
  { box: [147, 1207, 200, 1239], lines: [['\u79d1\u7259\u660c\u71be\u674e', black]], ground: '#bdb6a6' },
  { box: [219, 1192, 251, 1247], lines: [['\u7259\u91ab\u751f', red], ['\u5f35\u4fdd\u5065', red]], down: true, ground: '#e7c4b4' },
  { box: [170, 1265, 237, 1290], lines: [['\u91ab\u7259\u5bcc\u69ae\u5468', black]] },
  { box: [212, 1314, 277, 1346], lines: [['\u79d1\u7259\u5f37\u570b\u9ec3', black, 1.5], ['\u7259\u88dc\u7259\u9472', black]] },
  { box: [217, 1360, 265, 1376], lines: [['\u5ba4\u51b0\u57ce\u91d1', red]], ground: '#e0b030', edge: '#a8201a' },
  { box: [300, 1202, 360, 1233], lines: [['\u79d1\u7259\u5b89\u9577', black]] },
  { box: [352, 1264, 430, 1331], lines: [['\u591a\u58eb\u767c\u69ae', black]], kind: 'cola' },
  { box: [435, 1065, 457, 1132], lines: [['\u5468\u570b\u83ef\u7259\u79d1', black]], down: true },
  { box: [465, 1147, 520, 1192], lines: [['\u91ab\u7259\u96c4\u5c11\u912d', black, 1.3], ['\u7259\u88dc\u7259\u9472', black], ['\u7259\u812b\u75db\u7121', black]] },
  { box: [520, 1140, 592, 1185], lines: [['\u79d1\u7259\u6703\u6587\u99ac', red, 1.4], ['\u6a13\u4e0a\u6b64\u7531', black], ['\u6a13\u4e8c\u865f\u5341', black]] },
  { box: [595, 1130, 629, 1186], lines: [['\u91ab\u52d9\u6240', black], ['\u674e\u6210\u52c7', black]], down: true },
  { box: [455, 1200, 482, 1305], lines: [['\u5289\u91d1\u5408\u7259\u91ab', black]], down: true },
  { box: [485, 1215, 515, 1240], lines: [['\u6210\u6f22', red]] },
  { box: [515, 1212, 560, 1237], lines: [['\u79d1\u7259\u6d41\u9673', black]] },
  { box: [500, 1250, 560, 1265], lines: [['\u52d9\u91ab\u897f\u4e2d', black]] },
  { box: [561, 1200, 596, 1272], lines: [['\u5973\u7259\u91ab', black], ['\u6881\u9cf3\u5100', black]], down: true },
  { box: [637, 1235, 710, 1272], lines: [['\u6a11\u5bb6\u5433\u91ab\u897f', red, 1.3], ['\u79d1\u5152\u79d1\u5167', black]] },
  { box: [496, 1274, 545, 1317], lines: [['\u4ec1\u540c', red, 1.8], ['\u6240\u8a3a\u79d1\u7259', black]] },
  { box: [545, 1277, 597, 1317], lines: [['\u91ab\u7259\u660e\u5fd7\u8a31', black], ['\u7259\u88dc\u7259\u9472', black]] },
  { box: [601, 1280, 685, 1335], lines: [['\u52f3\u6a39\u9673', red, 1.8], ['\u6240\u52d9\u91ab\u79d1\u7259', black]] },
  { box: [450, 1312, 500, 1327], lines: [['\u6240\u8a3a\u91ab\u897f', black]] },
  { box: [514, 1325, 582, 1345], lines: [['\u6240\u52d9\u91ab\u79d1\u7259\u6c0f\u6881', black]] },
  { box: [391, 1345, 474, 1389], lines: [['\u79d1\u7259\u4eba\u5049\u4f55', black, 1.6], ['\u7259\u812b\u75db\u7121\u7259\u88dc\u7259\u9472', black]] },
  { box: [471, 1342, 502, 1367], lines: [['\u91ab\u99ac', red]] },
  { box: [522, 1361, 607, 1381], lines: [['\u884c\u8338\u53c3\u6750\u85e5\u6210\u548c', red]], ground: '#e6cfc4', cloth: true },
  { box: [690, 1235, 727, 1272], lines: [['\u79d1\u7259', red], ['\u6a13\u4e8c', red]] },
  { box: [710, 1260, 750, 1292], lines: [['\u751f\u91ab\u99ac', red]] },
  { box: [690, 1317, 772, 1335], lines: [['\u6240\u8a3a\u79d1\u7259\u6c0f\u9673', black]] },
  { box: [735, 1207, 807, 1247], lines: [['\u9928\u91ab\u6253\u8dcc\u6c0f\u674e', red]], ground: '#c9a79a', cloth: true },
  { box: [786, 1273, 861, 1312], lines: [['\u79d1\u7259\u5fb7\u540c', black, 1.4], ['\u7259\u812b\u7259\u88dc\u7259\u9472', black]] },
  { box: [789, 1316, 885, 1336], lines: [['\u6240\u52d9\u91ab\u5091\u6587\u6881\u91ab\u897f', black]] },
  { box: [807, 997, 840, 1197], lines: [['\u6881\u9326\u68e0\u7259\u79d1\u91ab\u52d9\u6240', paper]], down: true, ground: '#2a2622', edge: '#e9e2d2' },
  { box: [840, 1032, 869, 1207], lines: [['\u9ec3\u666f\u5fd7\u7259\u91ab', red]], kind: 'tiles', read: true },
  { box: [879, 1070, 905, 1245], lines: [['\u9ec3\u666f\u5fd7\u7259\u91ab', red]], kind: 'tiles', read: true },
  { box: [870, 1185, 925, 1240], lines: [['\u79d1\u7259', paper], ['\u7259\u9472', paper]], kind: 'hex', ground: '#2b4fa3' },
  { box: [910, 975, 1058, 1022], lines: [['\u897f\u91ab\u9673\u6770\u751f', black]], read: true },
  { box: [934, 1032, 965, 1155], lines: [['\u5b6b\u5764\u5149\u7259\u79d1', black]], down: true, read: true },
  { box: [991, 1035, 1024, 1157], lines: [['\u897f\u91ab\u9673\u6770\u751f', red]], down: true, read: true },
  { box: [1060, 960, 1090, 1135], lines: [['\u8dcc\u6253\u9aa8\u79d1', black]], down: true, ground: '#d8a928' },
  { box: [1029, 1155, 1105, 1187], lines: [['\u5433\u65b0\u6c11\u7259\u79d1', black]] },
  { box: [932, 1187, 1017, 1242], lines: [['\u91ab\u7259\u8f1d\u6f22\u9673', red, 1.3], ['\u7259\u88dc\u7259\u9472', black], ['\u7259\u812b\u75db\u7121', black]] },
  { box: [940, 1257, 1062, 1292], lines: [['\u5b6b\u5764\u5149\u9472\u7259', red]], read: true },
  { box: [981, 1304, 1012, 1320], lines: [['\u4e0a\u6a13', black]], ground: '#b89a6a' },
  { box: [949, 1322, 1032, 1340], lines: [['\u91ab\u7259\u69ae\u5bb6\u4f55', black]] },
  { box: [950, 1342, 1032, 1360], lines: [['\u5149X\u79d1\u7259', black]] },
]

// Where each board sits in the one shared picture, packed in rows.
function pack(detail: number, wide: number) {
  const order = boards.map((_, i) => i).sort((a, b) => (boards[b].box[3] - boards[b].box[1]) - (boards[a].box[3] - boards[a].box[1]))
  const slots: [number, number, number, number][] = []
  let x = 0, y = 0, row = 0
  for (const i of order) {
    const [l, t, r, b] = boards[i].box, w = (r - l) * detail, h = (b - t) * detail
    if (x + w > wide) { x = 0; y += row + 2; row = 0 }
    slots[i] = [x, y, w, h]
    x += w + 2
    row = Math.max(row, h)
  }
  return { slots, high: y + row }
}

function letters(c: CanvasRenderingContext2D, text: string, ink: string, x: number, y: number, w: number, h: number, down: boolean) {
  const all = Array.from(text), n = all.length
  const size = down ? Math.min(w * .92, h / n * .96) : Math.min(h * .9, w / n * .98)
  c.font = size + 'px ' + brush
  c.fillStyle = c.strokeStyle = ink
  c.lineWidth = size * .035
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  all.forEach((ch, j) => {
    const cx = down ? x + w / 2 : x + (j + .5) * w / n, cy = down ? y + (j + .5) * h / n : y + h / 2
    c.strokeText(ch, cx, cy)
    c.fillText(ch, cx, cy)
  })
}

function paint(c: CanvasRenderingContext2D, b: Board, w: number, h: number, seed: number) {
  const pad = Math.min(w, h) * .07
  c.fillStyle = b.ground ?? paper
  c.fillRect(0, 0, w, h)
  if (b.kind === 'tiles') {
    // One enamel square to a character, with the dark frame showing between them.
    const n = Array.from(b.lines[0][0]).length, step = h / n
    c.fillStyle = '#2b2622'
    c.fillRect(0, 0, w, h)
    Array.from(b.lines[0][0]).forEach((ch, j) => {
      c.fillStyle = paper
      c.fillRect(w * .04, j * step + step * .05, w * .92, step * .9)
      letters(c, ch, b.lines[0][1], w * .04, j * step + step * .05, w * .92, step * .9, false)
    })
  } else if (b.kind === 'cola') {
    // The red enamel drinks sign with the shop's own name on the white strip below it.
    const band = h * .76
    c.fillStyle = '#c4161c'
    c.fillRect(0, 0, w, band)
    c.fillStyle = '#f4efe6'
    c.font = 'italic 700 ' + band * .4 + 'px "Brush Script MT", "Segoe Script", cursive'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('Coca-Cola', w / 2, band * .4, w * .88)
    c.strokeStyle = '#f4efe6'
    c.lineWidth = band * .075
    c.beginPath()
    c.moveTo(w * .08, band * .82)
    c.bezierCurveTo(w * .35, band * .6, w * .6, band * .98, w * .92, band * .7)
    c.stroke()
    letters(c, b.lines[0][0], b.lines[0][1], pad, band + pad * .4, w - 2 * pad, h - band - pad * .8, false)
  } else {
    const total = b.lines.reduce((sum, line) => sum + (line[2] ?? 1), 0)
    let at = 0
    for (const [text, ink, share = 1] of b.lines) {
      const part = share / total
      if (b.down) letters(c, text, ink, pad + at * (w - 2 * pad), pad, part * (w - 2 * pad), h - 2 * pad, true)
      else letters(c, text, ink, pad, pad + at * (h - 2 * pad), w - 2 * pad, part * (h - 2 * pad) * .96, false)
      at += part
    }
    if (b.kind !== 'hex' && !b.cloth) {
      c.strokeStyle = b.edge ?? '#2b2622'
      c.lineWidth = pad * .35
      c.strokeRect(pad * .3, pad * .3, w - pad * .6, h - pad * .6)
    }
  }
  // Rain, rust and soot over the finished lettering.
  const unit = 224 / Math.max(w, h)
  c.save()
  c.scale(1 / unit, 1 / unit)
  weatherBoard(c, w * unit, h * unit, { kind: b.cloth ? 'plank' : seed % 3 ? 'tin' : 'enamel', seed, frame: '' })
  c.restore()
}

// True where the photographed boards hang, so the invented shop boards give way to them.
export const u01Covers = (x: number) => x > (joint - 1105) / scale - .4 && x < (joint - 29) / scale + .4

// wallAt gives the wall's face (z) at a place along the road, or null where the passage mouth has no wall.
export function u01Boards(g: T.Group, wallAt: (x: number) => number | null) {
  const detail = tier === 'high' ? 6 : 3, wide = 2048
  const { slots, high } = pack(detail, wide)
  const map = canvasMap(wide, high, c => {
    c.fillStyle = '#2b2622'
    c.fillRect(0, 0, wide, high)
    boards.forEach((b, i) => {
      const [x, y, w, h] = slots[i]
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      paint(c, b, w, h, i + 3)
      c.restore()
    })
  })
  const face = new T.MeshStandardMaterial({ map, roughness: .62, metalness: .08 })
  const iron = '#3d3a34'
  const layers: number[] = []
  boards.forEach((b, i) => {
    const [l, t, r, bottom] = b.box
    // In front of every earlier board it overlaps in the photo.
    layers[i] = 1 + Math.max(-1, ...boards.slice(0, i).map((o, j) => o.box[0] < r && o.box[2] > l && o.box[1] < bottom && o.box[3] > t ? layers[j] : -1))
    const w = (r - l) / scale, h = (bottom - t) / scale
    const x = (joint - (l + r) / 2) / scale, y = (ground - (t + bottom) / 2) / scale, z = -1.72 - layers[i] * .09 - (i % 7) * .006 // no two neighbours in one plane
    const sign = new T.Group()
    sign.name = 'road-u01-board-' + i
    const geometry = b.kind === 'hex' ? new T.CircleGeometry(.5, 6).scale(w * 1.08, h * 1.08, 1) : new T.PlaneGeometry(w, h)
    const uv = geometry.attributes.uv, [sx, sy, sw, sh] = slots[i]
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (sx + uv.getX(j) * sw) / wide, 1 - (sy + (1 - uv.getY(j)) * sh) / high)
    const front = new T.Mesh(geometry, face)
    front.position.set(x, y, z - .022)
    front.rotation.y = Math.PI
    sign.add(front)
    if (b.kind !== 'hex') box(sign, [x, y, z], [w - .008, h - .008, b.cloth ? .008 : .04], iron)
    else { const back = new T.Mesh(new T.CylinderGeometry(w * .54, w * .54, .04, 6), new T.MeshLambertMaterial({ color: iron })); back.rotation.x = Math.PI / 2; back.scale.y = 1; back.position.set(x, y, z); sign.add(back) }
    // Two irons back to the wall. Over the passage mouth a board hangs from a tube set across it instead.
    const r2 = random(i * 31 + 7)
    for (const dx of [-w * .3, w * .3]) {
      const wall = wallAt(x + dx), yy = y + h * (.2 + r2() * .2)
      if (wall != null) rod(sign, [x + dx, yy, z + .02], [x + dx, yy, wall], .012, iron, 6)
    }
    if (wallAt(x - w * .3) == null || wallAt(x + w * .3) == null) rod(sign, [x - w / 2 - 1.5, y + h * .3, z + .035], [x + w / 2 + 1.5, y + h * .3, z + .035], .02, iron, 8)
    g.add(tag(sign, 'road-sign-u01'))
  })
}
