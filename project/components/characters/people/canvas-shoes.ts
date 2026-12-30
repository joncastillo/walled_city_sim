import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'

// A canvas shoe in the boy's ankle frame, in mm. Each cross section gives the
// toe, heel, half width, and height at the toe, instep and heel respectively.
const sections = [
  [-131,50,33,4,0,1,'#574e42'],
  [-134,52,35,5,1,2,'#898277'],
  [-135,52,35.5,6,2,3,'#c8bfab'],
  [-135,52,35.6,9,5,6,'#ddd6c7'],
  [-135,52,35.6,10,6,7,'#4b4943'],
  [-135,52,35.6,11,7,8,'#494a48'],
  [-135,52,35.5,12,8,9,'#ddd6c7'],
  [-134,52,35.5,15,12,13,'#d9d1c0'],
  [-133,51.5,35.4,16,13,14,'#b5aa95'],
  [-132,51,34,16,13,14,'#716656'],
  [-132,51,34,17,14,15,'#373838'],
  [-131,51,33.8,22,20,21,'#474747'],
  [-127,50,33,29,27,26,'#49494a'],
  [-117,49,32,33,30,33,'#515151'],
  [-92,47,31,36,33,40,'#434445'],
  [-78,44,30,41,35,43,'#404144'],
  [-64,42,30,47,38,46,'#39393a'],
  [-47,40,30,56,40,48,'#404141'],
  [-33,38,29,63,42,48,'#3a3a3a'],
  [-30,37,29,64,43,48,'#586064'],
  [-29,36,28.5,64,43,47,'#474749'],
  [-28,35,28,62,42,46,'#19191b'],
  [-25,30,25,48,27,31,'#121318'],
] as const

function sneaker() {
  const n = 56, next = random(39061)
  const group: T.BufferGeometry[] = []
  const uv: number[] = [], position: number[] = [], index: number[] = [], colour: number[] = []
  const paint = new T.Color()
  for (const [row, [toe, heel, radius, front, side, rear, tint]] of sections.entries()) {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n, c = Math.cos(a)
      const z = (toe * (1 + c) + heel * (1 - c)) / 2
      const shape = 1 + c ** 2 * (c > 0 ? .56 : .19) + .081 * c
      const x = radius * Math.sin(a) * shape
      const y = side + ((c > 0 ? front : rear) - side) * c ** 2
      const seam = .57 * Math.sin(4 * a) * Math.sin(row * .73)
      position.push(x + (row > 11 ? seam : 0), y, z)
      paint.set(tint)
      const canvas = row > 9 && row < 21
      if (canvas) paint.multiplyScalar(13.7)
      uv.push(canvas ? (x + 42) / 84 : .99, canvas ? (z + 141 + .24 * y) / 216 : .99)
      paint.multiplyScalar(.89 + .17 * next() + .08 * Math.sin(6 * a + row * .5))
      colour.push(paint.r, paint.g, paint.b)
      const j = row * n + i, k = row * n + (i + 1) % n
      if (row) index.push(j - n, j, k, j - n, k, k - n)
      else if (i > 0 && i < n - 1) index.push(0, i, i + 1)
    }
  }
  const upper = new T.BufferGeometry()
  upper.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  upper.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  upper.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  upper.setIndex(index)
  upper.computeVertexNormals()
  group.push(upper)

  function add(part: T.BufferGeometry, tint: string) {
    const count = part.attributes.position.count, colors = new Float32Array(count * 3)
    paint.set(tint)
    for (let k = 0; k < count; k++) paint.toArray(colors, k * 3)
    part.setAttribute('color', new T.BufferAttribute(colors, 3))
    part.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(count * 2).fill(.99), 2))
    group.push(part)
  }
  function cord(way: number[][], width = 1.24, tint = '#d4cbb8') {
    const curve = new T.CatmullRomCurve3(way.map(([x,y,z]) => new T.Vector3(x, y, z)))
    add(new T.TubeGeometry(curve, way.length * 3, width, 5), tint)
  }
  const holes = [[11,42,-77], [12,47,-65], [12,53,-53], [13,59,-41]]
  for (const sign of [-1, 1]) {
    const eye = holes.map(([x,y,z]) => [sign * x, y, z])
    cord(eye.map(([x,y,z]) => [x * 1.47, y - 1.2, z]), .52, '#9e9683')
    for (const [i,[x,y,z]] of eye.entries()) {
      add(new T.TorusGeometry(2.13, .53, 5, 10).rotateX(-2.03).translate(x,y,z), '#a59a85')
      if (!i) continue
      const [a,b,c] = eye[i - 1]
      cord([[-a,b-2,c], [-a*.6,b+2,c+2], [0,(y+b)*.5+3+sign*1.28,(z+c)*.5],
        [x*.69,y+1,z-2], [x,y-2,z]], 1.44)
    }
    cord([[sign*13,57,-41],[sign*8,62,-41],[0,64,-41],[sign*6,67,-46],[sign*19,61,-51],
      [sign*19,61,-45],[sign*10,65,-42],[0,63,-41],[sign*10,60,-45],[sign*19,53,-57],[sign*26,40,-56]])
  }
  cord([[-11,40,-77],[-7,43,-78],[0,43,-78],[7,43,-78],[11,40,-77]],1.45)
  return mergeGeometries(group).scale(.001,.001,.001)
}

let shoes: T.BufferGeometry | undefined
// A continuous cap edge in the shoe's own coordinates. Keep the laces
// and leather edging in the white corner. Mipmaps filter the weave.
function cloth() {
  const w = 192, h = 512, next = random(510)
  const pixels = new Uint8Array(w * h * 4)
  const paint = new T.Color()
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / w - .5) * 84, z = j / h * 216 - 141
    const rim = z + 92 - .0064 * x ** 2
    const knit = Math.cos(i * Math.PI * .94) * Math.cos(j * Math.PI * .91)
    const cotton = .92 + .19 * knit + .24 * next()
    const chalk = .89 + .094 * next() - .12 * Math.sin(i * .15 + j * .081)
    paint.set(rim < 0 ? '#b9b5a9' : '#454648')
    paint.multiplyScalar(rim < 0 ? chalk : cotton)
    if (rim >= 0 && rim <= 1.1) paint.multiplyScalar(.39)
    if (rim > 2.3 && rim < 2.95 && (i % 8) < 5) paint.multiplyScalar(2.2)
    if (j > .93 * h || i > .98 * w) paint.set(0xffffff)
    paint.convertLinearToSRGB()
    const channels = [paint.r, paint.g, paint.b, 1].map(v => Math.min(255, v * 255))
    pixels.set(channels, (j * w + i) * 4)
  }
  const map = new T.DataTexture(pixels, w, h)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, map })
}
let fabric: T.MeshStandardMaterial | undefined

// On this rig the baked sole belongs to the shirt and the upper belongs
// to the hands. Drop only their triangles, keeping the shirt seam indices.
export function canvasShoes(shirt: T.SkinnedMesh) {
  const hands = shirt.parent!.getObjectByName('boyLimbs') as T.SkinnedMesh
  hands.geometry = hands.geometry.clone()
  for (const mesh of [shirt, hands]) {
    const g = mesh.geometry, keep: number[] = []
    const points = g.attributes.position, list = g.index!
    for (let i = 0; i < list.count; i += 3) {
      const a = list.getX(i)
      if (points.getY(a) > .1) keep.push(a, list.getX(i + 1), list.getX(i + 2))
    }
    g.setIndex(keep)
  }
  for (const side of ['L','R']) {
    const ankle = shirt.skeleton.bones.find(b => b.name === 'ankle' + side)!
    const shoe = new T.Mesh(shoes ??= sneaker(), fabric ??= cloth())
    shoe.name = 'canvasShoe' + side
    shoe.position.y = -.06484
    shoe.rotation.y = side === 'L' ? .053 : -.053
    shoe.receiveShadow = shoe.castShadow = true
    ankle.add(shoe)
  }
}
