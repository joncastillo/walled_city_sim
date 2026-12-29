import * as T from 'three'
import { random, rod } from '../../../../../engine/objects'
import { fbm, noise, oldTimber, scrap, wad } from '../../../../components/props/ground'
import { canvasMap } from '../../../../materials/canvas-map'

// study-14, right foreground. Plan coordinates are x and distance out from the taps (-z).
// The break and the limits of the wet patches are inferred.
const top = .021, base = .0004
type Point = [number, number]
const breakLine: Point[] = [
  [-1.011, .64], [-1.008, .706], [-.988, .742], [-.994, .759], [-.971, .804],
  [-.977, .841], [-.961, .862], [-.965, .88], [-.948, .929], [-.956, .972], [-.93, 1.054],
]

function concrete() {
  const w = 768, h = 256, r = random(168)
  const smooth = T.MathUtils.smoothstep
  // Pack relief in red and roughness in green. Water fills pores without raising the surface.
  const data = new Uint8ClampedArray(w * h * 4)
  const map = canvasMap(w, h, c => {
    const pixels = c.createImageData(w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i / w * 1.32 - 1.44, d = 1.06 - j / h * .44
      const stain = fbm(x * 12, d * 12) - .5
      const grain = noise(x * 173, d * 173) - .5
      const grit = r() - .5
      const pit = smooth(grain + grit * .16, .32, .53)
      const pool = Math.min(Math.hypot((x + .3) / .2, (d - .93) / .105),
        Math.hypot((x + 1.2) / .165, (d - .78) / .14), (1.07 - d) / .06)
      const level = 1 - pool + stain * 1.25 + grain * .15
      const damp = smooth(level, -.52, .12), water = smooth(level, .05, .22)
      const grey = (113 + stain * 70 + grain * 35 + grit * 36 - pit * 48) * (1 - .42 * damp - .24 * water)
      const k = (j * w + i) * 4
      pixels.data[k] = grey + 4
      pixels.data[k + 1] = grey + 1
      pixels.data[k + 2] = grey - 6
      pixels.data[k + 3] = 255
      data[k] = 128 + (grain * 54 + grit * 28 - pit * 95) * (1 - water)
      data[k + 1] = T.MathUtils.lerp(211 + grit * 28 - damp * 62, 29, water)
      data[k + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
    // Limewash soaked into the concrete.
    c.fillStyle = 'rgba(226,222,206,.83)'
    c.beginPath()
    for (let i = 0; i < 22; i++) {
      const a = i * Math.PI / 11, radius = 8 + r() * 17
      c.lineTo(64 + Math.cos(a) * radius, 93 + Math.sin(a) * radius)
    }
    c.fill()
    for (let i = 0; i < 26; i++) {
      c.beginPath()
      c.arc(32 + r() * 64, 64 + r() * 58, .5 + r() * 2, 0, 7)
      c.fill()
    }
  })
  const surface = canvasMap(w, h, c => c.putImageData(new ImageData(data, w, h), 0, 0))
  surface.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: surface, bumpScale: .0016, roughnessMap: surface, vertexColors: true })
}

function fragment(outline: Point[], material: T.Material) {
  const shape = new T.Shape(outline.map(([x, d]) => new T.Vector2(x, d)))
  const bevel = .0015
  const geo = new T.ExtrudeGeometry(shape, {
    depth: top - base - 2 * bevel, bevelOffset: -bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
  })
  geo.translate(0, 0, base + bevel)
  geo.clearGroups()
  const { position: p, uv } = geo.attributes
  const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), d = p.getY(i), drop = top - p.getZ(i)
    uv.setXY(i, (x + 1.44 + drop * .5) / 1.32, (d - .62 + drop * .25) / .44)
    const value = 1 - .73 * T.MathUtils.smoothstep(drop, 0, top)
    colors.setXYZ(i, value, value, value)
  }
  geo.setAttribute('color', colors)
  const mesh = new T.Mesh(geo.rotateX(-Math.PI / 2), material)
  mesh.receiveShadow = mesh.castShadow = true
  return mesh
}

export function standpipeSlab(g: T.Group) {
  const finish = concrete()
  g.add(fragment([
    ...breakLine, [-1.33, 1.052], [-1.407, 1.029], [-1.425, .981], [-1.42, .736],
    [-1.398, .718], [-1.401, .677], [-1.36, .639], [-1.18, .633],
  ], finish))
  const other = breakLine.map(([x, d], i): Point => [x + (i % 3 ? .003 : .005), d])
  g.add(fragment([
    ...other, [-.65, 1.049], [-.623, 1.039], [-.579, 1.052], [-.215, 1.055], [-.145, 1.02],
    [-.14, .717], [-.175, .644], [-.406, .631], [-.44, .645], [-.81, .629],
  ], finish))

  // Keep the broken end and splinters below the hose runs in plan.
  const edge = [[-.31, -.05], [-.1, -.057], [.16, -.048], [.31, -.052], [.263, -.024],
    [.29, -.017], [.255, .004], [.28, .008], [.26, .042], [.04, .05], [-.18, .044], [-.3, .052]]
  const board = new T.Shape(edge.map(([x, y]) => new T.Vector2(x, y)))
  const wood = new T.ExtrudeGeometry(board, { depth: .008, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 1 })
  const timber = oldTimber(169)
  timber.map!.repeat.set(1.5, 7)
  timber.map!.offset.set(.5, .5)
  timber.bumpScale = .0008
  const plank = new T.Mesh(wood.rotateX(-Math.PI / 2), timber)
  plank.position.set(-.643, top + .0011, -.79)
  plank.receiveShadow = plank.castShadow = true
  g.add(plank)
  rod(g, [-.179, top + .0068, -1.015], [-.206, top + .0068, -.78], .0065,
    new T.MeshStandardMaterial({ color: '#cfc9b4', roughness: .5 }), 10)

  // Seat each irregular underside at its lowest point. Reserve space for the board, hoses and fracture.
  const occupied = [new T.Box3().setFromObject(plank)]
  function place(piece: T.Group, x: number, d: number, yaw: number) {
    piece.position.set(x, 0, -d)
    piece.rotation.y = yaw
    const bounds = new T.Box3().setFromObject(piece, true).expandByScalar(.0003)
    piece.position.y = top - bounds.min.y
    bounds.translate(new T.Vector3(0, piece.position.y, 0))
    if (occupied.some(box => box.intersectsBox(bounds))) return
    occupied.push(bounds)
    g.add(piece)
  }
  place(wad(.052, '#d8d3c0', 157), -1.157, .932, .7)
  const paper = scrap('paper', 162), card = scrap('card', 163)
  paper.scale.setScalar(.55)
  card.scale.setScalar(.46)
  place(paper, -.795, .948, .23)
  place(card, -1.324, .769, -.25)
  const r = random(160)
  for (let i = 0; i < 34; i++) {
    const x = -1.37 + r() * 1.12, d = .755 + r() * .26
    if ((x > -1.04 && x < -.91) || (x > -.39 && d < .856)) continue
    const tint = ['#b9b19c', '#8a806c', '#d6d0bd'][i % 3]
    place(wad(.0025 + r() * r() * .006, tint, i + 161), x, d, r() * 6)
  }
}
