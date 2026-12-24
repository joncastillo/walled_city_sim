import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded, sheet } from './canvas-lorry-kit'

// What the four pedestrians carry: a striped plastic carrier of vegetables, a crook-handled stick and a school bag.
// All three are invented dressing; the photograph shows only that people on this pavement carried bags.
const mat = (name: string, map: T.Texture, roughness: number, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ name, map, roughness, ...more })

// The thin red and white striped carrier of every Hong Kong market, full and hanging from its two handles.
// Origin: where the handles gather in the fingers; the bag hangs to about -0.42.
export function carrierBag() {
  const g = new T.Group(), r = seeded(5)
  const skin = mat('carrier-bag', canvasMap(256, 256, c => {
    for (let x = 0; x < 256; x += 8) { c.fillStyle = x % 16 ? '#c9302a' : '#e9e4d8'; c.fillRect(x, 0, 8, 256) }
    // Creases catch the light; the load shows darker through the thin film low down.
    for (let i = 0; i < 90; i++) { c.strokeStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(70,10,8,.28)'; c.lineWidth = 1 + r() * 2; const x = r() * 256, y = r() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 60, y + 20 + r() * 70); c.stroke() }
    const shade = c.createLinearGradient(0, 0, 0, 256); shade.addColorStop(0, 'rgba(40,30,20,0)'); shade.addColorStop(1, 'rgba(40,30,20,.3)')
    c.fillStyle = shade; c.fillRect(0, 0, 256, 256)
  }), .32, { side: T.DoubleSide })
  // The belly: turned on a lathe, flattened front to back and made lumpy by what is inside.
  const belly = new T.LatheGeometry([[.004, -.42], [.07, -.415], [.125, -.38], [.148, -.31], [.14, -.24], [.105, -.17], [.062, -.12], [.04, -.1]].map(([x, y]) => new T.Vector2(x, y)), 20), p = belly.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), lump = 1 + .1 * Math.sin(a * 3 + y * 20) * Math.sin(y * 31 + 1)
    p.setXYZ(i, p.getX(i) * lump, y, p.getZ(i) * .62 * lump)
  }
  belly.computeVertexNormals()
  g.add(new T.Mesh(belly, skin))
  // Two stretched handles up to the fingers.
  for (const s of [-1, 1]) {
    const loop = new T.CatmullRomCurve3([[s * .04, -.1, .012], [s * .03, -.05, .006], [s * .008, -.004, 0], [s * .03, -.05, -.006], [s * .04, -.1, -.012]].map(v => new T.Vector3(...v)))
    g.add(new T.Mesh(new T.TubeGeometry(loop, 16, .0055, 5), skin))
  }
  // Spring onions and a head of choi sum stand out of the top.
  const green = mat('carrier-greens', canvasMap(64, 64, c => {
    const fade = c.createLinearGradient(0, 0, 0, 64); fade.addColorStop(0, '#3f7a34'); fade.addColorStop(.7, '#7fa052'); fade.addColorStop(1, '#e4e6cf')
    c.fillStyle = fade; c.fillRect(0, 0, 64, 64)
    for (let x = 0; x < 64; x += 5) { c.fillStyle = 'rgba(20,50,16,.25)'; c.fillRect(x, 0, 1.5, 64) }
  }), .7, { side: T.DoubleSide })
  for (let i = 0; i < 7; i++) {
    const lean = (r() - .5) * .5, out = (r() - .5) * .5, long = .2 + r() * .1
    const blade = new T.Mesh(new T.CylinderGeometry(.002, .006, long, 5), green)
    blade.position.set(-.02 + i * .008 + Math.sin(lean) * long / 2, -.12 + long / 2 * .9, (r() - .5) * .02 + Math.sin(out) * long / 3)
    blade.rotation.set(out * .7, 0, -lean)
    g.add(blade)
  }
  for (let i = 0; i < 4; i++) {
    const leaf = new T.Mesh(new T.SphereGeometry(.05, 8, 6).scale(1, 1.5, .25), green)
    leaf.position.set(.03 + (r() - .5) * .04, -.06 + r() * .04, (r() - .5) * .03)
    leaf.rotation.set(r() - .5, r() * 3, (r() - .5) * .8)
    g.add(leaf)
  }
  return g
}

// A crook-handled walking stick of varnished wood with a rubber ferrule. Origin: the foot of the stick; it stands
// up +y for long metres, then the crook turns over toward -z.
export function walkingStick(long = .88) {
  const g = new T.Group()
  const wood = mat('stick-wood', canvasMap(64, 256, c => {
    const r = seeded(9)
    c.fillStyle = '#6a4324'; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 160; i++) { c.fillStyle = r() < .5 ? 'rgba(30,16,6,.3)' : 'rgba(190,130,70,.22)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 2, 6 + r() * 40) }
    // Varnish worn pale where the hand goes and at the foot.
    for (const [y, h] of [[0, 46], [226, 30]]) { c.fillStyle = 'rgba(206,170,120,.35)'; c.fillRect(0, y, 64, h) }
  }), .42)
  const crook = .052, path = new T.CurvePath<T.Vector3>()
  path.add(new T.LineCurve3(new T.Vector3(0, .02, 0), new T.Vector3(0, long - crook, 0)))
  const arc: T.Vector3[] = []
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 1.08; arc.push(new T.Vector3(0, long - crook + Math.sin(a) * crook, -crook + Math.cos(a) * crook)) }
  path.add(new T.CatmullRomCurve3(arc))
  const shaft = new T.TubeGeometry(path, 40, .0105, 8), uv = shaft.attributes.uv
  // The picture runs from the crook (top of the picture) down to the foot.
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i))
  g.add(new T.Mesh(shaft, wood))
  const cap = new T.Mesh(new T.SphereGeometry(.0105, 8, 6), wood)
  cap.position.copy(arc[10])
  const ferrule = new T.Mesh(new T.CylinderGeometry(.0125, .015, .035, 10), new T.MeshStandardMaterial({ name: 'stick-rubber', color: '#1d1c1b', roughness: .9 }))
  ferrule.position.y = .0175
  g.add(cap, ferrule)
  return g
}

// A boy's school bag of the 1980s: a stiff oblong satchel worn on the back, a flap with two straps and buckles,
// two shoulder straps. Origin: the middle of the face that lies against the back; +z is away from the back.
// wide, high and deep are in metres. The straps go over shoulders span apart and rise above the origin, round
// a chest that deep, front to back.
export function schoolBag(wide = .26, high = .3, deep = .1, span = .2, chest = .15, rise = .15) {
  const g = new T.Group()
  const skin = mat('school-bag', canvasMap(256, 256, c => {
    const r = seeded(13)
    // Left half: the brown leathercloth body. Right half: the flap with its two straps, buckles and a name card.
    c.fillStyle = '#5b3a22'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(24,12,4,.22)' : 'rgba(180,130,84,.16)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2) }
    c.strokeStyle = 'rgba(214,180,120,.6)'; c.lineWidth = 1; c.setLineDash([4, 3]); c.strokeRect(134, 6, 116, 244); c.setLineDash([])
    for (const x of [160, 224]) {
      c.fillStyle = '#3b2414'; c.fillRect(x - 9, 0, 18, 256)
      c.fillStyle = '#b9b3a2'; c.fillRect(x - 12, 196, 24, 20); c.fillStyle = '#3b2414'; c.fillRect(x - 7, 201, 14, 10)
    }
    c.fillStyle = '#d9d2ba'; c.fillRect(176, 60, 32, 22); c.fillStyle = '#2b3550'; c.fillRect(180, 66, 24, 2); c.fillRect(180, 72, 18, 2)
    for (const [x, w] of [[0, 128], [128, 128]]) { const scuff = c.createLinearGradient(0, 200, 0, 256); scuff.addColorStop(0, 'rgba(200,170,130,0)'); scuff.addColorStop(1, 'rgba(200,170,130,.3)'); c.fillStyle = scuff; c.fillRect(x, 200, w, 56) }
  }), .6)
  const half = (geo: T.BufferGeometry, right: boolean) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (right ? .5 : 0) + uv.getX(i) * .5); return geo }
  const box = new T.Mesh(half(new T.BoxGeometry(wide, high, deep, 2, 2, 2), false), skin)
  // Soften the box: a full bag bulges.
  const p = box.geometry.attributes.position
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .01 && Math.abs(p.getY(i)) < .01 && p.getZ(i) > 0) p.setZ(i, p.getZ(i) + .012)
  box.geometry.computeVertexNormals()
  box.position.z = deep / 2
  // The flap comes over the top and two thirds of the way down the outer face.
  const flap = new T.Mesh(half(new T.BoxGeometry(wide + .008, high * .68, .006), true), skin)
  flap.position.set(0, high * .17, deep + .011)
  const lid = new T.Mesh(half(new T.BoxGeometry(wide + .008, .006, deep + .012), false), skin)
  lid.position.set(0, high / 2 + .004, deep / 2 + .004)
  g.add(box, flap, lid)
  // Shoulder straps: from the top of the bag over each shoulder, down the chest and back under the arm.
  // Flat webbing 30 mm wide, lying on the shirt: a ribbon with its width across the body.
  const strap = new T.MeshStandardMaterial({ name: 'school-bag-strap', color: '#3b2414', roughness: .7, side: T.DoubleSide })
  for (const s of [-1, 1]) {
    const x = s * span / 2, line = new T.CatmullRomCurve3([[x * .9, high * .46, .015], [x, rise, -.02], [x, rise - .015, -chest * .55], [x * 1.05, rise - .07, -chest * .97], [x * 1.25, rise - .16, -chest * .9], [x * 1.62, rise - .22, -chest * .45], [x * 1.3, -high * .4, .012]].map(v => new T.Vector3(...v)), false, 'catmullrom', .45).getSpacedPoints(26)
    g.add(new T.Mesh(sheet(27, 2, (i, j) => [[line[i].x + (j - .5) * .03, line[i].y, line[i].z], [j, i / 26], null]), strap))
  }
  return g
}
