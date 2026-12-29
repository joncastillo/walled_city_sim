// The bottle shelving beside the passage mouth, after P39: a joined timber stand under a tin soft drink
// board, with salt bags hung off the post. P39 shows the shelves, the board and the salt. The kinds of
// bottle, their shapes and closures, the label wording and the joinery are inferred.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, tube, place, random, canvasMap, crinkled } from './kit'
import { glassBottle, shelfRing, type Bottled } from './rice-glass'
import { art, artMaterial } from './art'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// Each kind keeps to its own run of shelf. Glass and liquid are separate, so the fill line shows in the neck.
const kinds: Bottled[] = [
  { shape: 'sauce', tall: .26, girth: 1, glass: '#4a2408', liquid: '#160803', closure: 'crown', cap: '#a82a1e', name: '\u{751f}\u{62bd}', caption: 'SOY SAUCE', paper: '#dccb98', ink: '#8a1c10' },
  { shape: 'oil', tall: .24, girth: 1.06, glass: '#c8d4b8', liquid: '#985800', closure: 'screw', cap: '#a88c38', name: '\u{82b1}\u{751f}\u{6cb9}', caption: 'PEANUT OIL', paper: '#cda63c', ink: '#6e120a' },
  { shape: 'wine', tall: .262, girth: .96, glass: '#b4ccc0', liquid: '#dce4dc', clear: true, closure: 'cork', cap: '#9c2418', name: '\u{7c73}\u{9152}', caption: 'RICE WINE', paper: '#9e2a1c', ink: '#ecd494' },
  { shape: 'soda', tall: .236, girth: 1, glass: '#1f6a34', liquid: '#b8d8b0', clear: true, closure: 'crown', cap: '#b9b7ac', name: '\u{6c7d}\u{6c34}', caption: 'SODA', paper: '#d8d4bc', ink: '#1d5a3a' },
  { shape: 'sauce', tall: .228, girth: 1.04, glass: '#5a3010', liquid: '#0e0502', closure: 'screw', cap: '#27231d', name: '\u{8001}\u{62bd}', caption: 'DARK SOY', paper: '#2c466a', ink: '#e8dcb8' },
  { shape: 'wine', tall: .232, girth: 1, glass: '#c2d2cc', liquid: '#e2dcc0', clear: true, closure: 'screw', cap: '#2e5236', name: '\u{767d}\u{918b}', caption: 'VINEGAR', paper: '#d2cebc', ink: '#24406a' },
  { shape: 'oil', tall: .19, girth: .9, glass: '#b89860', liquid: '#6e2c00', closure: 'screw', cap: '#a88c38', name: '\u{9ebb}\u{6cb9}', caption: 'SESAME OIL', paper: '#dccd9c', ink: '#5a2a06' },
]

// Painted tin: rust bleeding in from the edges and nail heads, and years of flaking.
function weathered(w: number, h: number) {
  const map = canvasMap(512, Math.round(512 * h / w), c => {
    const r = random(3911), W = c.canvas.width, H = c.canvas.height
    for (let i = 0; i < 900; i++) {
      const edge = i % 4, deep = r() ** 4 * 30
      const x = edge === 0 ? deep : edge === 1 ? W - deep : r() * W
      const y = edge === 2 ? deep : edge === 3 ? H - deep : r() * H
      c.fillStyle = ['#6a2e10c0', '#3a1c0ca0', '#a8581c80'][i % 3]
      c.fillRect(x, y, 1 + r() * 5, 1 + r() * 4)
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * W, run = c.createLinearGradient(0, 0, 0, H)
      run.addColorStop(0, '#5a2a0c80')
      run.addColorStop(1, '#5a2a0c00')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 4, H * (.3 + r() * .7))
    }
    c.fillStyle = '#2a1c1030'
    c.fillRect(0, H * .8, W, H * .2)
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .7 }))
}

// P39 board. The depth, turned edges and mounting blocks are estimates.
// Keep the front behind the end of the stair rail and the bottom above the lamp.
function tinBoard(g: T.Group, shelfZ: number, wood: T.Material) {
  const tin = aged('#63342a'), lip = aged('#a88b67'), iron = aged('#48372a')
  const back = shelfZ + .166, depth = .048, face = back + depth
  for (const x of [.02, .66]) box(g, [x, 2.275, shelfZ + .1505], [.032, .16, .03], wood)
  const shell = new RoundedBoxGeometry(.7, .28, depth, 2, .004)
  place(g, new T.Mesh(shell, tin), .34, 2.33, back + depth / 2)
  place(g, art('coke', .68, .26), .34, 2.33, face + .0005)
  place(g, weathered(.68, .26), .34, 2.33, face + .001)

  // The rolled lip stands proud of the painted panel, with open joints at the corners.
  for (const side of [-1, 1]) {
    box(g, [.34, 2.33 + side * .1335, face + .0035], [.692, .006, .006], lip)
    box(g, [.34 + side * .3435, 2.33, face + .0035], [.006, .26, .006], lip)
  }
  for (const x of [.015, .665]) for (const y of [2.215, 2.445]) {
    rod(g, [x, y, face + .0013], [x, y, face + .0025], .007, iron, 12)
    rod(g, [x, y, face + .0028], [x, y, face + .005], .004, lip, 8)
  }
}

// One continuous paper envelope. The side panels tuck inward between the two
// printed edges. The last three rows turn the flattened mouth back on itself.
function saltPacket(seed: number, paper: T.Material, front: T.Material) {
  const filled = new T.BoxGeometry(.108, .24, .052, 20, 40, 8), at = filled.attributes.position
  for (let j = 0; j < at.count; j++) {
    const u = at.getX(j) / .054, v = at.getZ(j) / .026, up = at.getY(j) / .24 + .5
    const edge = Math.abs(u), shut = T.MathUtils.smoothstep(up, .56, .925)
    const foot = T.MathUtils.smoothstep(up, 0, .14)
    const load = Math.sin(Math.PI * Math.min(1, up * 1.5))
    const tuck = edge ** 2 * (1 - Math.abs(v)) * (.005 + .007 * shut)
    const x = u * (.054 - .004 * load - tuck)
    const y = .24 * up - .12 + .004 * edge ** 3 * (1 - foot)
    const depth = (.016 + .01 * foot + .009 * load) * (1 - .38 * u * u)
    // Fan folds run down from the two points where the string pulls on the seam.
    const pull = edge - .56 + (1 - up) * Math.sin(seed + u * 4)
    const pleat = Math.sin(32 * pull) * Math.exp(-5 * Math.abs(pull)) * shut * (1 - T.MathUtils.smoothstep(up, .85, .95))
    const wrinkle = Math.sin(11 * u + 23 * up + seed) * Math.sin(7 * u - 32 * up)
    const bulge = (depth + .0018 * wrinkle) * (1 - shut) + .0014 * shut
    const hem = .003 * T.MathUtils.smoothstep(up, .925, .95) - .002 * T.MathUtils.smoothstep(up, .975, 1)
    at.setXYZ(j, x, y, v * bulge + .003 * pleat + hem)
  }
  filled.computeVertexNormals()
  return new T.Mesh(filled, [paper, paper, paper, paper, front, paper])
}

export function bottles(g: T.Group, r: () => number) {
  const wood = reclaimed(3), worn = reclaimed(2), iron = aged('#3a342a'), shelfZ = -1.72

  // Post between the passage and the store front: a squared timber with a foot block and old nails.
  box(g, [-.07, 1.3, -.95], [.07, 2.6, .07], wood)
  box(g, [-.07, .06, -.95], [.095, .12, .095], wood)
  for (const y of [.74, 1.21, 1.5, 1.92]) rod(g, [-.07, y, -.915], [-.064, y + .012, -.895], .0035, iron, 6)

  // Uprights, plank backing between them, a plinth and a top rail.
  for (const x of [.02, .66]) box(g, [x, 1.18, shelfZ], [.036, 2.36, .27], wood)
  for (let i = 0; i < 5; i++) box(g, [.098 + i * .121, 1.18, shelfZ - .12 - (i % 2) * .003], [.119, 2.36, .012], reclaimed(1 + i % 3))
  box(g, [.34, .06, shelfZ + .1], [.6, .12, .03], wood)
  box(g, [.34, 2.167, shelfZ + .1505], [.68, .045, .03], wood)

  // The bottles draw their own chances, so the rest of the shop keeps the places it had.
  const own = random(5150)
  for (const [row, y] of [.42, .72, 1.02, 1.36, 1.66, 1.98].entries()) {
    // A plank with a paler rubbed nose, clear of the backing.
    box(g, [.34, y - .012, shelfZ + .008], [.604, .024, .243], wood)
    box(g, [.34, y - .013, shelfZ + .1345], [.604, .028, .008], worn)
    // Cleats carry each shelf, and a thin rail keeps the bottles from walking off.
    for (const x of [.047, .633]) box(g, [x, y - .034, shelfZ + .008], [.018, .02, .23], wood)
    for (const x of [.048, .632]) rod(g, [x, y, shelfZ + .122], [x, y + .058, shelfZ + .122], .004, iron, 6)
    rod(g, [.048, y + .055, shelfZ + .122], [.632, y + .055, shelfZ + .122], .0028, iron, 6)
    for (let depth = 0; depth < 2; depth++) for (let i = 0; i < 8; i++) {
      const x = .0765 + i * .0742 + depth * .007, z = shelfZ + .055 - depth * .095 + (own() - .5) * .014
      // Every place is marked by years of bottle bottoms.
      shelfRing(g, x, y + .0005, z)
      // Sold from the front: now and then a place stands empty. The shop's sequence is drawn as before.
      if (!depth && r() < .09) continue
      const kind = kinds[(row * 3 + Math.floor((i + depth * 2) / 3)) % kinds.length]
      r(); r(); r()
      glassBottle(g, x, y + .001, z, kind, Math.min(kind.tall, row === 4 ? .23 : .256) + (own() - .5) * .006, own)
    }
  }

  tinBoard(g, shelfZ, wood)

  // Keep the folds local to the salt packets. Other shops share the source art.
  const paper = new T.MeshStandardMaterial({ color: '#e3dece', map: crinkled(), roughness: .82 })
  const front = artMaterial('saxo').clone()
  const twine = new T.MeshStandardMaterial({ color: '#867450', map: crinkled(), roughness: .92 })
  for (const skin of [paper, front]) {
    skin.bumpMap = crinkled()
    skin.bumpScale = .0006
    skin.roughnessMap = crinkled()
  }
  for (const [i, [y, nail]] of ([[1.342, 1.512], [1.048, 1.222]] as const).entries()) {
    const x = -.074 - i * .004, yaw = .08 - i * .17
    const z = -.869
    place(g, saltPacket(i * 3 + 1, paper, front), x, y, z, yaw)
    // One length of cord runs over the nail and meets the turned edge at both ends.
    const end = (dx: number) => new T.Vector3(x + dx * Math.cos(yaw), y + .1208, z + .001 - dx * Math.sin(yaw))
    const cord = new T.CurvePath<T.Vector3>()
    const left = new T.Vector3(-.0692, nail + .005, -.896)
    const right = new T.Vector3(-.0598, nail + .005, -.896)
    cord.add(new T.LineCurve3(end(-.03), left))
    cord.add(new T.QuadraticBezierCurve3(left, new T.Vector3(-.065, nail + .0085, -.897), right))
    cord.add(new T.LineCurve3(right, end(.03)))
    g.add(new T.Mesh(new T.TubeGeometry(cord, 48, .0011, 6), twine))
  }
  tube(g, .34, 2.14, shelfZ + .28, .5, 1.5)
}
