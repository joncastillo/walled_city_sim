// Hanging packs above the left cases. The print and folds are inferred.
import { T, place, rod, wire, canvasMap, random, crinkled } from './kit'
import { grimy } from './flour-wear'
import { aged } from '../../../../materials/oxidation'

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
  return wrap = new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: .0006, roughness: .72 })
}

const radius = .058, halfLength = .073, sides = 48

// Fold the wrapper back into the hollow core. Pleats rise between the
// smooth outer rim and the lip, then die away inside the tube.
function foldedEnd() {
  const rings = [
    [radius, 0, 0], [.055, .001, .0006], [.037, .0018, .0022],
    [.019, .001, .0013], [.016, -.001, 0], [.016, -.009, 0]
  ]
  const shape = new T.CylinderGeometry(1, 1, 1, sides, rings.length - 1, true)
  const { position, uv } = shape.attributes
  rings.forEach(([width, depth, lift], i) => {
    for (let j = 0; j <= sides; j++) {
      const a = j * Math.PI * 2 / sides
      const fold = Math.sin(11 * a + i * .82 + .65 * Math.sin(3 * a))
      const k = (rings.length - 1 - i) * (sides + 1) + j
      position.setXYZ(k, width * Math.sin(a), depth + lift * fold, width * Math.cos(a))
      uv.setXY(k, .5 + .49 * Math.sin(a) * width / radius, .5 + .49 * Math.cos(a) * width / radius)
    }
  })
  shape.computeVertexNormals()
  return shape
}

// Horizontal sections from the pinched bottom seam up to the open frill.
// Draw in the film between rolls, leaving room for both folded ends.
function sleeve(phase: number) {
  const rows = [[-.064, .004, .072], [-.059, .026, .08]]
  for (let i = 0; i < 4; i++) {
    const y = i * radius * 2
    rows.push([y - .04, .057, .084], [y, .066, .085], [y + .04, .057, .084])
    if (i < 3) rows.push([y + radius, .048, .082])
  }
  rows.push([.41, .043, .082], [.424, .034, .058], [.45, .0103, .0103], [.458, .0103, .0103], [.486, .032, .028])
  const shape = new T.CylinderGeometry(1, 1, 1, sides, rows.length - 1, true)
  const { position, uv } = shape.attributes
  rows.forEach(([height, w, d], i) => {
    for (let j = 0; j <= sides; j++) {
      const a = j * 2 * Math.PI / sides, x = Math.sin(a), z = Math.cos(a)
      const crease = Math.sin(13 * a + phase + .46 * i) + .6 * Math.cos(7 * a - .63 * i)
      const neck = height === .45 || height === .458
      const scale = neck ? 1 : (1 + (i ? .022 * crease : 0)) / (x ** 10 + z ** 10) ** .1
      const k = (rows.length - 1 - i) * (sides + 1) + j
      const edge = i === rows.length - 1 ? .005 * crease : 0
      position.setXYZ(k, w * x * scale, height + edge, d * z * scale)
      uv.setXY(k, j / sides, (height + .064) / .55)
    }
  })
  const edge = (rows.length - 1) * (sides + 1)
  const indices = Array.from(shape.index!.array)
  for (let j = 1; j < sides - 1; j++) indices.push(edge, edge + j + 1, edge + j)
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}

export function hangingRolls(g: T.Object3D, r: () => number) {
  const body = new T.CylinderGeometry(radius, radius, 2 * halfLength, sides, 1, true)
  const end = foldedEnd()
  const bore = new T.CylinderGeometry(.016, .016, 2 * (halfLength - .009), sides, 1, true)
  const core = new T.MeshStandardMaterial({ color: '#56432e', roughness: 1, side: T.BackSide })
  const paper = new T.MeshStandardMaterial({ color: '#e3dbc6', map: crinkled(), roughness: .92 })
  const film = new T.MeshStandardMaterial({
    map: crinkled(), transparent: true, opacity: .14, roughness: .23, depthWrite: false, side: T.DoubleSide
  })
  const cord = grimy('#95805b', 713, { grain: true, flour: 0, dirt: .15 })
  for (let s = 0; s < 2; s++) {
    const pack = place(g, new T.Group(), -1.41 + s * .02, .97 - s * .026, -.66 - s * .275)
    for (let i = 0; i < 4; i++) {
      // Preserve the three draws per roll used by the rest of the store.
      const roll = place(pack, new T.Group(), 0, i * radius * 2, (r() - .5) * .003)
      roll.rotation.set(Math.PI / 2, Math.round(r() * sides) * 2 * Math.PI / sides, 0)
      roll.add(new T.Mesh(body, wrapper()), new T.Mesh(bore, core))
      for (const sign of [-1, 1]) {
        const cap = place(roll, new T.Mesh(end, paper), 0, sign * halfLength, 0)
        if (sign < 0) cap.rotation.x = Math.PI
      }
      pack.rotation.y += (r() - .5) * .07
    }
    pack.add(new T.Mesh(sleeve(s * 2), film))
    // A doubled loop runs from the gathered neck over the wall peg.
    const peg = 1.605 - pack.position.y
    rod(g, [-1.644, 1.605, pack.position.z], [pack.position.x + .018, 1.605, pack.position.z], .005, aged('#514335'))
    for (const y of [.452, .456]) {
      const tie = new T.TorusGeometry(.0121, .0016, 6, 32).rotateX(Math.PI / 2)
      place(pack, new T.Mesh(tie, cord), 0, y, 0)
    }
    for (const sign of [-1, 1]) {
      wire(pack, [
        [0, .459, sign * .014], [0, .486, sign * .036], [0, .502, sign * .041],
        [0, peg - .012, sign * .009], [0, peg, sign * .007]
      ], .0015, cord)
    }
    const loop = new T.TorusGeometry(.007, .0015, 6, 12, Math.PI).rotateY(Math.PI / 2)
    place(pack, new T.Mesh(loop, cord), 0, peg + .0005, 0)
  }
}
