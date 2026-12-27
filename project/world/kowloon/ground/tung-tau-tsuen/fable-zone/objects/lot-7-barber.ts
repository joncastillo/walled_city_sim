import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glow, random } from '../../../../../../engine/objects'
import { drape, Kit, Rect } from './lot-7-kit'
import { boardGround, brushLine, clearGlass, cloth, iron, lettered, matte, mosaic, render, speckle, streaks } from './lot-7-paint'
import { cooler, corrugated, plant, sheet, W } from './lot-7-floors'

// The barber on the ground floor of lot 7: tiled piers, a glazed door and window set back from the wall line,
// a striped pole, and the room behind with two chairs before a mirrored wall. The shop and its name are invented:
// no record says which trade stood in this lot. The fittings follow Hong Kong barbers of the 1980s.
export const DEEP = 2.6
const S = 1024, part = (x0: number, y0: number, x1: number, y1: number): Rect => [x0 / S, y0 / S, x1 / S, y1 / S]
export const regions = {
  fascia: part(0, 0, 1024, 196), board1: part(0, 200, 1024, 424), board2: part(0, 428, 1024, 652),
  back: part(2, 658, 510, 1022), floor: part(518, 658, 770, 910), pole: part(778, 660, 838, 908),
  prices: part(846, 658, 1018, 910), transom: part(518, 918, 1018, 1022),
}

let sheetOfSigns: T.MeshStandardMaterial | undefined
// One picture holds every lettered or patterned face of the lot.
export function signs() {
  return sheetOfSigns ??= new T.MeshStandardMaterial({ roughness: .72, map: lettered(S, S, c => {
    c.fillStyle = '#d8d2c2'; c.fillRect(0, 0, S, S)
    // Shop board: Mei Wah barber (invented), red on white, read right to left, with "perms" small at the left.
    boardGround(c, 0, 0, 1024, 196, 11)
    brushLine(c, '\u{7f8e}\u{83ef}\u{7406}\u{9aee}', 250, 102, 750, 150, '#a5211b')
    brushLine(c, '\u{96fb}\u{9aee}', 120, 30, 130, 58, '#1b1815', true)
    c.strokeStyle = '#a5211b'; c.lineWidth = 5; c.strokeRect(14, 12, 996, 172)
    speckle(c, 1024, 196, 12, 1500, .2, .2)
    // Hung board 1: Wing On watches and clocks (invented), black on white.
    boardGround(c, 0, 200, 1024, 224, 21)
    brushLine(c, '\u{6c38}\u{5b89}\u{9418}\u{9336}\u{884c}', 30, 314, 964, 168, '#191613')
    // Hung board 2: Kwong Yik tailor (invented), red on white with a green edge.
    boardGround(c, 0, 428, 1024, 224, 31, '#e9e4d2')
    brushLine(c, '\u{5ee3}\u{76ca}\u{6d0b}\u{670d}', 40, 542, 944, 172, '#ab241c')
    c.strokeStyle = '#2f6a4c'; c.lineWidth = 9; c.strokeRect(12, 440, 1000, 200)
    for (const y of [200, 428]) { c.save(); c.translate(0, y); streaks(c, 1024, 224, y, 40, '40,38,30', 0, 6, 200, .3); speckle(c, 1024, 224, y, 1800, .2, .25); c.restore() }
    backWall(c)
    floorTiles(c)
    // The pole's band: red, white and blue wound as a spiral. It joins up round the tube.
    for (let y = 0; y < 256; y += 2) for (let x = 0; x < 64; x += 2) {
      const t = ((x + y * .5) % 64 + 64) % 64
      c.fillStyle = t < 13 ? '#b3261e' : t < 32 ? '#ebe6d8' : t < 45 ? '#2c4f8f' : '#ebe6d8'
      c.fillRect(776 + x, 656 + y, 2, 2)
    }
    // Price card in the window, hand ruled: haircut, shave, wash, perm (prices invented).
    c.save(); c.translate(844, 656)
    c.fillStyle = '#e9dfc2'; c.fillRect(0, 0, 176, 256)
    c.strokeStyle = '#8a2a20'; c.lineWidth = 3; c.strokeRect(6, 6, 164, 244)
    ;['\u{7406}\u{9aee}', '\u{96fb}\u{9aee}', '\u{6cb9}\u{982d}', '\u{4fee}\u{9aee}'].forEach((t, i) => {
      brushLine(c, t, 60, 44 + i * 56, 90, 34, '#1d1915')
      c.font = '700 26px Georgia, serif'; c.fillStyle = '#8a2a20'; c.fillText(['$12', '$45', '$8', '$9'][i], 36, 46 + i * 56)
    })
    speckle(c, 176, 256, 77, 300, .2, .1)
    c.restore()
    // Frosted transom glass with red characters: hair cut, perm.
    c.save(); c.translate(516, 916)
    const frost = c.createLinearGradient(0, 0, 0, 108); frost.addColorStop(0, '#aebbb4'); frost.addColorStop(1, '#8c9a94')
    c.fillStyle = frost; c.fillRect(0, 0, 508, 108)
    brushLine(c, '\u{7406}\u{9aee}', 300, 56, 180, 74, '#a5211b')
    brushLine(c, '\u{96fb}\u{9aee}', 30, 56, 180, 74, '#a5211b')
    c.fillStyle = '#5d6a66'; for (const x of [0, 252, 504]) c.fillRect(x, 0, 4, 108)
    streaks(c, 508, 108, 91, 30, '70,66,52', 0, 4, 100, .35)
    c.restore()
  }) })
}

// The far wall of the shop: two mirrors over a shelf, a green dado, a calendar and a row of hooks with towels.
function backWall(c: CanvasRenderingContext2D) {
  c.save(); c.translate(0, 656)
  const w = 512, h = 368
  c.fillStyle = '#cfc8ac'; c.fillRect(0, 0, w, h)
  c.fillStyle = '#5c8474'; c.fillRect(0, 210, w, h - 210)
  c.fillStyle = '#3f5c50'; c.fillRect(0, 206, w, 6)
  for (const x of [44, 280]) {
    c.fillStyle = '#5a4630'; c.fillRect(x - 6, 34, 196, 160)
    const m = c.createLinearGradient(x, 40, x + 184, 188); m.addColorStop(0, '#b4c2c0'); m.addColorStop(.5, '#7d8c8c'); m.addColorStop(1, '#a3b0ac')
    c.fillStyle = m; c.fillRect(x, 40, 184, 148)
    c.fillStyle = 'rgba(240,246,240,.35)'; c.beginPath(); c.moveTo(x + 20, 188); c.lineTo(x + 70, 40); c.lineTo(x + 96, 40); c.lineTo(x + 46, 188); c.fill()
    c.fillStyle = 'rgba(60,54,44,.4)'; for (let i = 0; i < 30; i++) c.fillRect(x + (i * 53) % 184, 40 + (i * 31) % 148, 2, 2)
  }
  c.fillStyle = '#b9342a'; c.fillRect(236, 52, 36, 20); c.fillStyle = '#efe8d2'; c.fillRect(236, 72, 36, 44)
  c.fillStyle = '#2a2622'; c.font = '700 26px Georgia, serif'; c.textAlign = 'center'; c.fillText('24', 254, 104)
  // Tube light spill at the top and dirt above the skirting.
  const spill = c.createLinearGradient(0, 0, 0, 80); spill.addColorStop(0, 'rgba(255,255,236,.3)'); spill.addColorStop(1, 'rgba(255,255,236,0)')
  c.fillStyle = spill; c.fillRect(0, 0, w, 80)
  const dirt = c.createLinearGradient(0, h - 70, 0, h); dirt.addColorStop(0, 'rgba(40,34,26,0)'); dirt.addColorStop(1, 'rgba(40,34,26,.5)')
  c.fillStyle = dirt; c.fillRect(0, h - 70, w, 70)
  speckle(c, w, h, 61, 1600, .16, .08)
  c.restore()
}

// Cement floor tiles in green and cream squares, scuffed along the walk from the door.
function floorTiles(c: CanvasRenderingContext2D) {
  c.save(); c.translate(516, 656)
  const r = random(19)
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = r() * 16
    c.fillStyle = (x + y) % 2 ? 'rgb(' + (92 + v) + ',' + (128 + v) + ',' + (108 + v) + ')' : 'rgb(' + (204 + v) + ',' + (196 + v) + ',' + (168 + v) + ')'
    c.fillRect(x * 32, y * 32, 32, 32)
    c.strokeStyle = 'rgba(50,46,38,.6)'; c.lineWidth = 1; c.strokeRect(x * 32 + .5, y * 32 + .5, 31, 31)
  }
  speckle(c, 256, 256, 23, 1400, .3, .1)
  c.fillStyle = 'rgba(60,52,40,.22)'; for (let i = 0; i < 40; i++) c.fillRect(r() * 256, r() * 256, 12 + r() * 30, 2)
  c.restore()
}

// A barber's chair of the time: pressed steel base, a column, a padded seat and back in oxblood hide with
// rounded edges, a quilted back in three rolls, a headrest on a chrome stem, chrome arms with white pads, a
// footplate on two stays and the pump lever at its side.
function chair(k: Kit, x: number, z: number, floor: number) {
  const M = matte(), I = iron(), chrome = '#c9ccc8', hide = '#6e2a26', worn = '#84403a'
  const pad = (w: number, h: number, d: number, r: number, cut = 2) => new RoundedBoxGeometry(w, h, d, cut, r)
  k.drum(I, x, floor + .025, z, .24, .29, .05, '#a9aba6', 18)
  k.drum(I, x, floor + .065, z, .12, .2, .03, '#9a9c96', 18)
  k.drum(I, x, floor + .26, z, .055, .075, .36, chrome, 12)
  k.solid(M, pad(.52, .13, .5, .045).translate(x, floor + .5, z), [hide, worn])
  // Piping round the seat's edge.
  k.solid(M, new T.TorusGeometry(.245, .008, 4, 20).rotateX(Math.PI / 2).scale(1.02, 1, .98).translate(x, floor + .565, z), '#57201d')
  for (let i = 0; i < 3; i++) k.solid(M, pad(.46 - i * .04, .215, .095, .045).rotateX(.16).translate(x, floor + .68 + i * .2, z - .245 - i * .033), [hide, worn])
  k.solid(I, new T.BoxGeometry(.4, .56, .02).rotateX(.16).translate(x, floor + .88, z - .325), '#4c2622')
  k.solid(M, pad(.24, .13, .08, .035).translate(x, floor + 1.24, z - .33), [hide, worn])
  k.bar(I, x, floor + 1.14, z - .32, .03, .12, .02, chrome)
  for (const e of [-1, 1]) {
    k.pipe(I, [[x + e * .28, floor + .5, z + .16], [x + e * .28, floor + .735, z + .16], [x + e * .28, floor + .735, z - .2], [x + e * .26, floor + .6, z - .25]], .014, chrome, 6)
    k.solid(M, pad(.07, .04, .4, .018, 1).translate(x + e * .28, floor + .765, z - .02), ['#cfcabb', '#e6e1d2'])
    k.strut(I, [x + e * .18, floor + .44, z + .22], [x + e * .18, floor + .2, z + .5], .025, .025, chrome)
  }
  k.block(I, x, floor + .2, z + .52, .42, .02, .16, '#8f918c', [.3, .3])
  // Pump lever on the right of the column.
  k.pipe(I, [[x + .07, floor + .14, z], [x + .3, floor + .2, z + .04], [x + .36, floor + .36, z + .06]], .011, chrome, 6)
  k.solid(M, new T.SphereGeometry(.022, 8, 6).translate(x + .36, floor + .375, z + .06), '#1c1b1a')
}

// The striped pole on the pier by the door, about head height, as barbers showed their trade.
function pole(k: Kit, x: number, y: number, z: number) {
  const I = iron(), A = signs(), chrome = '#c4c7c2'
  k.block(I, x, y + .31, -.012, .12, .78, .02, '#8b8e88', [.3, .3])
  for (const yy of [y + .02, y + .6]) {
    k.bar(I, x, yy, z / 2, .03, .03, -z, chrome)
    k.drum(I, x, yy, z, .088, .088, .07, chrome, 16)
  }
  const band = new T.CylinderGeometry(.066, .066, .52, 20, 1, true).translate(x, y + .31, z), uv = band.getAttribute('uv'), p = regions.pole
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p[0] + uv.getX(i) * (p[2] - p[0]), 1 - p[3] + uv.getY(i) * (p[3] - p[1]))
  k.solid(A, band)
  k.solid(clearGlass(), new T.CylinderGeometry(.078, .078, .52, 20, 1, true).translate(x, y + .31, z))
  k.solid(matte(), new T.SphereGeometry(.082, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + .635, z), '#ece8da')
  k.solid(I, new T.SphereGeometry(.04, 10, 6).translate(x, y - .03, z), chrome)
}

// A towel thrown over a rail: one strip of cloth going up the near side, over the rail and down the far side,
// each fall with its own length, soft folds that deepen toward the hem and a little sag between its edges.
// (x, y, z) is the middle of the rail under it; front and back are the lengths of the two falls.
function towelOver(w: number, front: number, back: number, rail: number, seed: number) {
  const cols = 8, rows = 14, long = front + back + Math.PI * rail, pos: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const u = j / cols, s = i / rows * long, across = (u - .5) * w
    let y: number, z: number, hang: number
    if (s < front) { hang = 1 - s / front; y = -(front - s); z = -rail }
    else if (s < front + Math.PI * rail) { const a = (s - front) / rail; hang = 0; y = Math.sin(a) * rail; z = -Math.cos(a) * rail }
    else { hang = (s - front - Math.PI * rail) / back; y = -(s - front - Math.PI * rail); z = rail }
    // Folds run down the cloth and open out toward the hem; the hem itself is never quite level.
    const side = z < 0 ? -1 : 1, fold = (Math.sin(u * 9.4 + seed) * .02 + Math.sin(u * 4.1 + seed * 2.3) * .014) * hang * (.3 + .7 * hang)
    pos.push(across * (1 - .05 * hang * Math.sin(seed * 3)), y + (hang > 0 ? Math.sin(u * 3.1 + seed) * .012 * hang : 0) - Math.sin(u * Math.PI) * .004, z + side * (.002 + fold * (side < 0 ? 1 : -1) * side + hang * .004))
    uv.push(u * w / .09, s / .09)
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const p = i * (cols + 1) + j, q = p + cols + 1; index.push(p, q, p + 1, p + 1, q, q + 1) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals()
  return geo
}

// Towels drying on a wooden horse at the pavement edge of the shop: thin cotton face towels, white gone grey
// with washing, some with a woven stripe near the hem, each thrown over its rail.
function towelHorse(k: Kit, x0: number, x1: number, z: number) {
  const M = matte(), C = cloth(), wood = '#8a6c48', r = random(5)
  for (const x of [x0, x1]) {
    for (const e of [-1, 1]) k.strut(M, [x, 0, z + e * .22], [x, 1.02, z + e * .03], .03, .022, wood)
    // A stretcher ties each pair of legs.
    k.bar(M, x, .32, z, .02, .02, .3, wood)
  }
  for (const [y, dz] of [[1.0, 0], [.7, .09], [.7, -.09]] as const) {
    k.pipe(M, [[x0 - .04, y, z + dz], [x1 + .04, y, z + dz]], .012, wood, 6)
    for (let x = x0 + .04; x < x1 - .22; x += .25 + r() * .03) {
      if (r() < .2) continue
      const wide = .2 + r() * .03, front = .24 + r() * .12, back = .16 + r() * .14, skew = (r() - .5) * .12
      const tint = ['#e6e3d6', '#dcd8c6', '#c9d3d8', '#e8dcc0'][Math.floor(r() * 4)], at = new T.Matrix4().makeRotationY(skew).setPosition(x + .11, y, z + dz)
      const towel = towelOver(wide, front, back, .016, x * 9)
      // The woven stripe: a band of the same cloth two rows above the street-side hem, a hair proud of it.
      if (r() < .6) {
        const from = towel.getAttribute('position'), pos: number[] = [], uv: number[] = [], index: number[] = []
        for (let i = 1; i <= 2; i++) for (let j = 0; j <= 8; j++) { pos.push(from.getX(i * 9 + j), from.getY(i * 9 + j) + (i === 1 ? .012 : -.012), from.getZ(i * 9 + j) - .0015); uv.push(j / 8, i) }
        for (let j = 0; j < 8; j++) index.push(j, j + 9, j + 1, j + 1, j + 9, j + 10)
        const band = new T.BufferGeometry()
        band.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); band.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); band.setIndex(index); band.computeVertexNormals()
        k.solid(C, band.applyMatrix4(at), ['#8d3a34', '#3d5f86', '#4f7a5c'][Math.floor(r() * 3)])
      }
      k.solid(C, towel.applyMatrix4(at), [new T.Color(tint).multiplyScalar(.86).getStyle(), tint])
    }
  }
}

export function barber(k: Kit) {
  const R = render(), M = matte(), I = iron(), Mo = mosaic(), A = signs(), G = clearGlass(), lamp = glow('#f3fff2', 1)
  const tile: [number, number] = [.32, .32], floor = .09, front = .3, paint = '#9fb5a4', green = '#b4d2c0'
  // Piers in small tile, dirty at the foot, and the beam over the shop with its board.
  for (const x of [.1, W - .1]) {
    k.block(Mo, x, .3, front / 2 - .003, .2, .6, front + .006, ['#6f7a6c', green], tile)
    k.block(Mo, x, 1.6, front / 2 - .003, .2, 2.0, front + .006, green, tile)
  }
  k.block(R, W / 2, 2.9, front / 2 + .01, W, .6, front + .02, '#c5bfae', [W, 2.72], [0, .2])
  k.block(M, W / 2, 2.89, -.035, W - .16, .5, .05, '#6a5a44', [.6, .6])
  k.card(A, W / 2, 2.89, -.062, W - .2, .46, regions.fascia)
  // A tin rain canopy over the board on three angle brackets, rusted along its lower edge.
  k.solid(sheet(), corrugated(W - .1, .86).rotateX(-.2).translate(W / 2, 3.36, -.4), ['#8a7a66', '#9a9c94'])
  for (const x of [.25, W / 2, W - .25]) {
    k.strut(I, [x, 3.42, 0], [x, 3.27, -.8], .03, .03, '#5c4a3c')
    k.strut(I, [x, 3.14, 0], [x, 3.3, -.62], .025, .025, '#5c4a3c')
  }
  // A bare tube on a batten lights the board after dark.
  k.bar(M, W / 2, 3.17, -.1, 1.3, .03, .05, '#d9d6cc')
  k.bar(lamp, W / 2, 3.145, -.1, 1.2, .028, .028)
  // Threshold and floor.
  k.block(M, W / 2, floor / 2, front + .02, W - .4, floor, .3, ['#6c675c', '#8e897c'], [.5, .5])
  k.card(A, W / 2, floor + .001, (front + DEEP) / 2 + .08, W - .4, DEEP - front - .16, regions.floor, 0, '#ffffff', -Math.PI / 2)
  // The party walls run back from the piers, and the slab closes the room above its ceiling.
  for (const x of [.1, W - .1]) k.block(R, x, 1.6, (front + DEEP) / 2 + .005, .2 - .004, 3.2, DEEP - front + .01, '#bdb8a9', [W, 2.72])
  k.block(R, W / 2, 2.9, (front + DEEP) / 2 + .02, W - .41, .59, DEEP - front - .04, '#bdb8a9', [W, 2.72])
  // Room: side walls in two coats, a ceiling, the far wall as painted with a real shelf of bottles before it.
  for (const [x, turn] of [[.2, 1], [W - .2, -1]]) {
    k.block(M, x + turn * .008, .7, (front + DEEP) / 2 + .1, .012, 1.4, DEEP - front, ['#3f5c50', '#5c8474'], [.8, .8])
    k.block(M, x + turn * .008, 1.98, (front + DEEP) / 2 + .1, .012, 1.16, DEEP - front, '#cbc4a8', [.8, .8])
  }
  k.block(M, W / 2, 2.585, (front + DEEP) / 2 + .1, W - .4, .03, DEEP - front, '#c9c3ac', [.9, .9])
  k.card(A, W / 2, 1.33, DEEP - .002, W - .4, 2.48, regions.back)
  k.block(M, W / 2, 1.0, DEEP - .13, W - .5, .03, .24, '#7a5e3e', [.5, .5])
  const r = random(3)
  for (let x = .5; x < W - .5; x += .1 + r() * .16) k.drum(M, x, 1.015 + .07, DEEP - .1 - r() * .08, .022, .03, .14 + r() * .05, ['#3d6a8a', '#b9a14a', '#e3dfd0', '#7a3a34', '#4f7f5c'][Math.floor(r() * 5)], 7)
  chair(k, .95, 1.62, floor)
  chair(k, 2.15, 1.62, floor)
  // A waiting bench by the west wall with a folded paper on it, a basin on the east wall, a clock over the mirrors.
  k.block(M, .42, floor + .42, .95, .34, .04, 1.0, '#7a5e3e', [.5, .5])
  for (const zz of [.52, 1.38]) k.block(M, .42, floor + .2, zz, .3, .4, .04, '#6a5034', [.5, .5])
  k.block(M, .43, floor + .448, .8, .24, .012, .32, '#d9d4c2', [.3, .3])
  k.block(M, W - .42, floor + .82, 2.1, .4, .14, .46, '#e2dfd4', [.4, .4])
  k.block(M, W - .42, floor + .892, 2.1, .3, .006, .36, '#8f9a98', [.4, .4])
  k.pipe(I, [[W - .26, floor + .9, 2.1], [W - .26, floor + 1.04, 2.1], [W - .36, floor + 1.04, 2.1]], .012, '#c9ccc8', 6)
  k.pipe(I, [[W - .42, floor + .75, 2.1], [W - .42, floor + .3, 2.1], [W - .22, floor + .3, 2.1]], .02, '#8a8c86', 6)
  k.solid(M, new T.CylinderGeometry(.13, .13, .03, 16).rotateX(Math.PI / 2).translate(W / 2, 2.28, DEEP - .03), '#2c2824')
  k.solid(M, new T.CircleGeometry(.115, 16).rotateY(Math.PI).translate(W / 2, 2.28, DEEP - .047), '#e6e2d4')
  k.bar(I, W / 2 + .02, 2.3, DEEP - .05, .008, .08, .004, '#1c1a18', [0, 0, .5])
  k.bar(I, W / 2 - .03, 2.28, DEEP - .05, .006, .1, .004, '#1c1a18', [0, 0, -1.2])
  // Tube lights on the ceiling.
  for (const x of [.95, 2.15]) { k.bar(lamp, x, 2.53, 1.4, .03, .03, 1.2); k.bar(M, x, 2.555, 1.4, .07, .025, 1.26, '#d9d6cc') }
  // Shop front, 30 cm back: door at the west end, a window over a tiled riser, lettered transom glass above.
  const z = front + .03, dx0 = .28, dx1 = 1.2, wx0 = 1.3, wx1 = W - .28, head = 2.1, top = 2.56
  for (const x of [dx0 - .03, dx1 + .05, wx1 + .03]) k.bar(M, x, top / 2, z, .07, top, .08, paint)
  k.bar(M, W / 2, head + .03, z, W - .42, .06, .08, paint)
  k.bar(M, W / 2, top + .02, z, W - .42, .06, .08, paint)
  k.card(A, (dx0 + wx1) / 2, (head + top) / 2 + .03, z, wx1 - dx0, top - head - .06, regions.transom)
  k.block(Mo, (wx0 + wx1) / 2 - .02, .4, z, wx1 - wx0 + .04, .8, .1, ['#6f7a6c', green], tile)
  k.block(M, (wx0 + wx1) / 2 - .02, .815, z - .01, wx1 - wx0 + .06, .03, .16, '#9a958a', [.5, .5])
  k.card(G, (wx0 + wx1) / 2, (.83 + head) / 2, z + .005, wx1 - wx0 - .04, head - .83, [0, 0, 1, 1])
  k.card(A, wx0 + .32, 1.2, z + .05, .34, .5, regions.prices, Math.PI, '#ffffff', -.12)
  // The glazed door: painted stiles, a kick panel, one tall pane and a chrome pull.
  const dw = dx1 - dx0 - .04, dm = (dx0 + dx1) / 2 + .01, dz = z + .012
  for (const x of [dm - dw / 2 + .045, dm + dw / 2 - .045]) k.bar(M, x, floor + 1.0, dz, .09, 2.0, .045, paint)
  k.bar(M, dm, floor + 1.955, dz, dw, .09, .045, paint)
  k.bar(M, dm, floor + .17, dz, dw, .34, .045, paint)
  k.bar(I, dm, floor + .15, dz - .025, dw - .2, .22, .004, '#9a9c96')
  k.card(G, dm, floor + 1.13, dz, dw - .18, 1.58, [0, 0, 1, 1])
  k.pipe(I, [[dm + dw / 2 - .12, floor + .85, dz - .03], [dm + dw / 2 - .12, floor + .85, dz - .07], [dm + dw / 2 - .12, floor + 1.25, dz - .07], [dm + dw / 2 - .12, floor + 1.25, dz - .03]], .011, '#c9ccc8', 6)
  // A folded scissor gate stacked against the pier, for the night.
  for (let i = 0; i < 7; i++) k.bar(I, wx1 + .1 - i * .001, 1.2, .03 + i * .026, .03, 2.34, .014, '#4f5a55')
  k.bar(I, wx1 + .1, 2.4, .11, .04, .04, .22, '#4f5a55')
  pole(k, .1, 1.45, -.2)
  cooler(k, 2.35, 2.33, 1, z - .02)
  // Meter box and conduit on the east pier.
  k.block(M, W - .1, 1.75, -.04, .16, .26, .08, ['#77756c', '#8a887e'], [.3, .3])
  k.pipe(I, [[W - .1, 1.88, -.03], [W - .1, 3.1, -.03]], .011, '#6b6a62', 6)
  // On the pavement: towels drying, a bucket, a stool and a plant by the door.
  towelHorse(k, 1.95, 2.8, -.38)
  // A plastic bucket with a rolled rim, its inside seen from above, a little grey water in it and a wire handle.
  k.drum(M, 1.55, .13, -.3, .13, .1, .26, ['#8a3026', '#a43a2e'], 16, true)
  k.solid(M, new T.CylinderGeometry(.126, .097, .25, 16, 1, true).scale(-1, 1, 1).translate(1.55, .135, -.3), ['#6c241c', '#96352a'])
  k.solid(M, new T.TorusGeometry(.131, .006, 5, 16).rotateX(Math.PI / 2).translate(1.55, .26, -.3), '#a43a2e')
  k.drum(M, 1.55, .012, -.3, .1, .1, .012, '#8a3026', 16)
  k.drum(M, 1.55, .1, -.3, .108, .108, .004, '#5d605a', 16)
  k.solid(I, new T.TorusGeometry(.132, .003, 4, 14, Math.PI).rotateX(-1.25).translate(1.55, .25, -.3), '#8a8c86')
  k.drum(M, .62, .43, -.42, .15, .15, .03, '#7b5c3a', 12)
  for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.strut(M, [.62 + ex * .14, 0, -.42 + ez * .14], [.62 + ex * .09, .42, -.42 + ez * .09], .028, .028, '#6f5234')
  plant(k, 1.32, 0, -.2, 4)
}
