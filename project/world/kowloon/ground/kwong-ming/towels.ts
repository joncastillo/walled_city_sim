import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { tag } from '../../../../../engine/tag'
import { suspend } from '../../../../../engine/cloth'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// Three washing towels on the rail by the standpipe basin. The prints are inferred from common
// Hong Kong towels of the time, the "good morning" towel among them.
const rail = { x: 1.31, y: 2.18, wall: 1.5 }
// Where each towel's flat-woven border lies, in rows of its 512-row picture. The pile stops there.
const borders = [[368, 484], [376, 434], [388, 432]]

// One towel's colour and the relief of its pile, drawn from the same loops so that light and colour agree.
function terry(kind: number) {
  const r = random(93 + kind * 17)
  const [top, foot] = borders[kind]
  const loops: [number, number, number][] = []
  for (let y = 0; y < 512; y += 4) for (let x = 0; x < 256; x += 4)
    if (y < top || y > foot) loops.push([x + r() * 3, y + r() * 3, r()])

  const map = canvasMap(256, 512, c => {
    c.fillStyle = ['#e4dccb', '#c98b76', '#6f8d99'][kind]
    c.fillRect(0, 0, 256, 512)
    const band = (y: number, h: number, tone: string) => { c.fillStyle = tone; c.fillRect(0, y, 256, h) }
    if (kind === 0) {
      for (const [y, h] of [[372, 9], [388, 3], [462, 3], [472, 9]]) band(y, h, '#a5342a')
      c.fillStyle = '#b0281f'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 52px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText('\u795d\u541b\u65e9\u5b89', 128, 424)
      c.font = 'bold 17px Arial,sans-serif'
      c.fillText('GOOD MORNING', 128, 451)
    } else if (kind === 1) {
      for (const [y, h] of [[380, 26], [414, 5], [426, 5]]) band(y, h, '#ecd3bd')
      // A row of woven blossoms on the border.
      for (let x = 24; x < 256; x += 52) for (let p = 0; p < 6; p++) {
        c.fillStyle = p ? '#a2483f' : '#e8c98a'
        c.beginPath(); c.arc(x + (p ? 8 * Math.cos(p * 1.256) : 0), 393 + (p ? 8 * Math.sin(p * 1.256) : 0), p ? 5 : 4, 0, 7); c.fill()
      }
    } else {
      for (let x = 14; x < 256; x += 48) { c.fillStyle = '#d9dccf80'; c.fillRect(x, 0, 9, 512); c.fillStyle = '#33505e80'; c.fillRect(x + 15, 0, 4, 512) }
      for (const [y, h] of [[392, 20], [424, 6]]) band(y, h, '#d5d6c6')
    }
    for (const [x, y, s] of loops) {
      c.fillStyle = `rgba(48,36,24,${.16 + s * .2})`
      c.fillRect(x, y + 1.8, 2.8, 1.8)
      c.fillStyle = `rgba(255,250,236,${.18 + s * .34})`
      c.fillRect(x, y, 2.2, 2)
    }
    // The ribs of the flat weave, and the stitched hems.
    for (let y = top; y < foot; y += 3) band(y, 1, 'rgba(70,52,34,.15)')
    for (const y of [3, 503]) band(y, 5, 'rgba(120,100,76,.22)')
    for (const x of [7, 247]) for (let y = 0; y < 512; y += 7) { c.fillStyle = 'rgba(80,62,44,.5)'; c.fillRect(x, y, 1.6, 4) }
    // Grey hand marks, patches washed thin, a few pulled loops and a damp tide line near the bottom.
    const blot = (x: number, y: number, size: number, tone: string, fade: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, tone)
      g.addColorStop(1, fade)
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 26; i++) blot(r() * 256, 120 + r() * 250, 14 + r() * 42, 'rgba(92,74,48,.17)', 'rgba(92,74,48,0)')
    for (let i = 0; i < 5; i++) blot(40 + r() * 176, 160 + r() * 170, 18 + r() * 26, 'rgba(226,216,196,.22)', 'rgba(226,216,196,0)')
    for (let i = 0; i < 4; i++) {
      c.fillStyle = 'rgba(58,44,30,.34)'
      c.fillRect(20 + r() * 190, 60 + r() * 280, 8 + r() * 22, 1.4)
    }
    const damp = c.createLinearGradient(0, 430, 0, 512)
    damp.addColorStop(0, 'rgba(70,56,36,0)')
    damp.addColorStop(1, 'rgba(70,56,36,.34)')
    c.fillStyle = damp
    c.fillRect(0, 430, 256, 82)
  })

  const normalMap = canvasMap(256, 512, c => {
    c.fillStyle = '#606060'
    c.fillRect(0, 0, 256, 512)
    for (const [x, y, s] of loops) {
      const tone = Math.round(140 + s * 110)
      c.fillStyle = `rgb(${tone},${tone},${tone})`
      c.beginPath(); c.arc(x + 1, y + 1, 1.3 + s * .8, 0, 7); c.fill()
    }
    for (let y = top; y < foot; y++) { c.fillStyle = y % 3 ? '#707070' : '#404040'; c.fillRect(0, y, 256, 1) }
    for (const x of [2, 244]) { c.fillStyle = '#b0b0b0'; c.fillRect(x, 0, 10, 512) }
    // Turn the heights into slopes. Texture up is picture up.
    const image = c.getImageData(0, 0, 256, 512), { data } = image
    const height = new Float32Array(256 * 512)
    for (let i = 0; i < height.length; i++) height[i] = data[i * 4] / 255
    for (let y = 0; y < 512; y++) for (let x = 0; x < 256; x++) {
      const i = y * 256 + x
      const nx = (height[y * 256 + Math.max(0, x - 1)] - height[y * 256 + Math.min(255, x + 1)]) * 1.6
      const ny = (height[Math.min(511, y + 1) * 256 + x] - height[Math.max(0, y - 1) * 256 + x]) * 1.6
      const long = Math.hypot(nx, ny, 1)
      data[i * 4] = 127.5 + 127.5 * nx / long
      data[i * 4 + 1] = 127.5 + 127.5 * ny / long
      data[i * 4 + 2] = 127.5 + 127.5 / long
    }
    c.putImageData(image, 0, 0)
  })
  normalMap.colorSpace = T.NoColorSpace
  return { map, normalMap }
}

// A thick strip folded over the rail: a tail behind, the fold over the top and the long face in front.
// Local frame: x along the rail, +Z toward the lane, origin level with the rail's middle and .024 before it.
// The pile's loops along the edges and the loose threads are part of the same mesh, so they move with it.
function draped(kind: number, width: number, length: number, tail: number, phase: number) {
  const across = 26, over = .029, back = length * tail
  const r = random(61 + kind)
  const rows: [number, number][] = []   // part and share of that part
  for (let i = 0; i <= 10; i++) rows.push([0, i / 10])
  for (let i = 1; i <= 7; i++) rows.push([1, i / 7])
  for (let i = 1; i <= 40; i++) rows.push([2, i / 40])
  const curled = Math.sin(phase * 2.3) > 0 ? 1 : -1
  const middle = rows.map(([part, t]) => Array.from({ length: across + 1 }, (_, i) => {
    const u = i / across - .5
    if (part === 0) {
      const drop = back * (1 - t)
      return new T.Vector3(u * width * (1 - .05 * Math.sin(drop * 9)), -drop, -.024 - over - .004 * Math.sin(u * 19 + phase) * Math.min(1, drop * 9))
    }
    if (part === 1) {
      const a = Math.PI * (1 - t)
      return new T.Vector3(u * width, over * Math.sin(a), -.024 + over * Math.cos(a))
    }
    const drop = length * t, grow = T.MathUtils.smoothstep(drop, .015, .2)
    const fold = .019 * Math.sin(u * 17 + phase) + .008 * Math.sin(u * 37 + drop * 6) + .004 * Math.sin(u * 9 - drop * 15)
    // The creases it was last folded along, and one bottom corner that has dried curled.
    const crease = .003 * Math.exp(-(((drop - length * .52) / .016) ** 2)) - .003 * Math.exp(-((u / .045) ** 2))
    const curl = .02 * T.MathUtils.smoothstep(u * curled, .24, .5) * T.MathUtils.smoothstep(t, .72, 1)
    // The weight draws the sides in at the waist and lets one corner hang lower.
    const narrow = 1 - .11 * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (.7 + .3 * Math.sin(phase * 3))
    return new T.Vector3(u * width * narrow + .008 * Math.sin(drop * 11 + phase),
      -drop - t * t * (.022 * u * Math.sin(phase * 2 + 1) + .006 * Math.sin(u * 21)) + curl * .5,
      -.024 + over + (fold + crease + curl + .022) * grow)
  }))
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  const stride = across + 1, sheet = rows.length * stride
  const du = new T.Vector3(), dv = new T.Vector3(), n = new T.Vector3()
  // The print runs down the front face; the tail repeats the plain upper cloth.
  const down = (part: number, t: number) => part === 2 ? .94 * (1 - t) : part === 1 ? 1 - .06 * t : .55 + .45 * t
  // Less light reaches into the troughs of the folds and behind the front face.
  const shade = (part: number, p: T.Vector3) => part === 0 ? .72 : part === 1 ? 1 : T.MathUtils.clamp(.9 + (p.z - .027) * 4.5, .72, 1)
  const [top, foot] = borders[kind]
  const lumps = rows.map(() => Array.from({ length: stride }, () => r() - .5))
  for (const side of [1, -1]) for (const [j, [part, t]] of rows.entries()) for (let i = 0; i <= across; i++) {
    du.subVectors(middle[j][Math.min(across, i + 1)], middle[j][Math.max(0, i - 1)])
    dv.subVectors(middle[Math.min(rows.length - 1, j + 1)][i], middle[Math.max(0, j - 1)][i])
    n.crossVectors(dv, du).normalize()
    // The pile gives the cloth its depth; the woven border and the hems are pressed thinner.
    const row = 512 * (1 - down(part, t))
    const flat = part === 2 && row > top && row < foot || part === 2 && t > .97 || part === 0 && t < .05
    const thick = flat ? .0038 : i === 0 || i === across ? .005 : .0066 + lumps[j][i] * .0018
    const p = middle[j][i].clone().addScaledVector(n, side * thick / 2)
    position.push(p.x, p.y, p.z)
    uv.push(i / across, down(part, t))
    const s = shade(part, middle[j][i])
    color.push(s, s, s)
  }
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, c, b, d)
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < across; i++) {
    const a = j * stride + i
    quad(a, a + stride, a + 1, a + stride + 1)
    quad(sheet + a + 1, sheet + a + stride + 1, sheet + a, sheet + a + stride)
  }
  // Close the rim so the towel has an edge from the side.
  const rim: number[] = []
  for (let i = 0; i < across; i++) rim.push(i)
  for (let j = 0; j < rows.length - 1; j++) rim.push(j * stride + across)
  for (let i = across; i > 0; i--) rim.push((rows.length - 1) * stride + i)
  for (let j = rows.length - 1; j > 0; j--) rim.push(j * stride)
  rim.forEach((a, k) => { const b = rim[(k + 1) % rim.length]; quad(a, b, sheet + a, sheet + b) })

  // One small pointed piece: a loop of pile or an end of thread.
  const sliver = (points: T.Vector3[], u: number, v: number, s: number) => {
    const first = position.length / 3
    points.forEach((p, k) => {
      position.push(p.x, p.y, p.z)
      uv.push(u + (k === 1 ? .008 : 0), v + (k === 2 ? .004 : 0))
      color.push(s, s, s)
    })
    index.push(first, first + 1, first + 2)
  }
  const at = (k: number) => middle[Math.floor(k / stride)][k % stride]
  // The point one step in from an edge point, to tell which way is out.
  const inner = (k: number) => {
    const j = Math.floor(k / stride), i = k % stride
    return middle[j === 0 ? 1 : j === rows.length - 1 ? j - 1 : j][i === 0 ? 1 : i === across ? i - 1 : i]
  }
  rim.forEach((a, k) => {
    const b = rim[(k + 1) % rim.length]
    const out = at(a).clone().sub(inner(a)).add(at(b)).sub(inner(b)).normalize()
    const [part, t] = rows[Math.floor(a / stride)]
    for (const start of [.02, .5]) {
      const from = at(a).clone().lerp(at(b), start), to = at(a).clone().lerp(at(b), start + .44)
      const tip = from.clone().lerp(to, r()).addScaledVector(out, .0016 + r() * .0028)
      tip.z += (r() - .5) * .004
      sliver([from, to, tip], (a % stride) / across, down(part, t), shade(part, at(a)))
    }
  })
  // Loose ends along the two worn hems.
  for (const j of [0, rows.length - 1]) for (let k = 0; k < (j ? 22 : 8); k++) {
    const i = 1 + Math.floor(r() * (across - 1))
    const from = middle[j][i].clone()
    from.x += (r() - .5) * .012
    const to = from.clone().add(new T.Vector3(.0011, 0, 0))
    const tip = from.clone().add(new T.Vector3((r() - .5) * .008, -.006 - r() * r() * .024, (r() - .5) * .006))
    sliver([from, to, tip], i / across, down(rows[j][0], rows[j][1]), shade(rows[j][0], from))
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// The brown streak that rust from a bracket's lower screw leaves on the tiles.
function weep() {
  const r = random(211)
  return new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(64, 256, c => {
      for (let i = 0; i < 9; i++) {
        const x = 24 + r() * 16, long = 60 + r() * 190
        const run = c.createLinearGradient(0, 0, 0, long)
        run.addColorStop(0, 'rgba(112,56,22,.55)')
        run.addColorStop(1, 'rgba(112,56,22,0)')
        c.fillStyle = run
        c.fillRect(x, r() * 14, 1 + r() * 4, long)
      }
      for (let i = 0; i < 140; i++) {
        c.fillStyle = 'rgba(96,44,16,.35)'
        c.fillRect(32 + (r() - .5) * r() * 40, r() * r() * 70, 1 + r() * 2, 1 + r() * 2)
      }
    }) })
}

// A flat-iron bracket: a screwed wall plate, a level arm, a curled brace and an eye that holds the rail.
function bracket(scene: T.Scene, z: number, iron: T.Material, screw: T.Material, streak: T.Material) {
  const add = <M extends T.Object3D>(part: M) => { scene.add(tag(part, 'towel')); return part }
  // The plate stands just clear of the tiles.
  const face = rail.wall - .0085
  const outline = new T.Shape()
  outline.absarc(0, .085, .016, 0, Math.PI, false)
  outline.absarc(0, -.085, .016, Math.PI, Math.PI * 2, false)
  const plate = add(new T.Mesh(new T.ExtrudeGeometry(outline, { depth: .005, bevelEnabled: false, curveSegments: 8 }), iron))
  plate.rotation.y = -Math.PI / 2
  plate.position.set(rail.wall - .0035, rail.y - .07, z)
  for (const y of [.084, -.084]) {
    const head = add(new T.Mesh(new T.SphereGeometry(.0075, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), screw))
    head.rotation.z = Math.PI / 2
    head.scale.y = .6
    head.position.set(face + .0002, rail.y - .07 + y, z)
  }
  const long = face - rail.x + .012
  const arm = add(new T.Mesh(new T.BoxGeometry(long, .007, .022), iron))
  arm.position.set(face + .001 - long / 2, rail.y - .0335, z)
  const eye = add(new T.Mesh(new T.TorusGeometry(.028, .004, 8, 28), iron))
  eye.position.set(rail.x, rail.y, z)
  eye.scale.z = 2
  const curve = new T.CatmullRomCurve3([[face + .002, rail.y - .135], [face - .03, rail.y - .128], [face - .085, rail.y - .085],
    [rail.x + .05, rail.y - .047], [rail.x + .026, rail.y - .038], [rail.x + .019, rail.y - .052], [rail.x + .029, rail.y - .06],
    [rail.x + .036, rail.y - .053]].map(([x, y]) => new T.Vector3(x, y, 0)))
  const brace = add(new T.Mesh(new T.TubeGeometry(curve, 40, .0042, 6), iron))
  brace.position.z = z
  brace.scale.z = 2
  const shadow = add(contactShadow(.1, .28, 0))
  shadow.rotation.set(0, -Math.PI / 2, 0)
  shadow.position.set(rail.wall - .0028, rail.y - .08, z)
  const rust = add(new T.Mesh(new T.PlaneGeometry(.07, .42), streak))
  rust.rotation.y = -Math.PI / 2
  rust.position.set(rail.wall - .0017, rail.y - .36, z)
}

export function hangTowels(scene: T.Scene) {
  const iron = aged('#706753')
  tag(rod(scene, [rail.x, rail.y, 2.42], [rail.x, rail.y, 4.12], .024, iron, 16), 'towel')
  // Two brackets, outside the towels so that nothing passes through the cloth, and a cap on each rail end.
  const worn = aged('#8b8271'), screw = aged('#6e4128'), streak = weep()
  for (const z of [2.47, 4.07]) bracket(scene, z, worn, screw, streak)
  for (const z of [2.42, 4.12]) tag(rod(scene, [rail.x, rail.y, z - .008], [rail.x, rail.y, z + .008], .029, iron, 16), 'towel')
  ;[2.72, 3.2, 3.7].forEach((z, i) => {
    const width = [.37, .42, .39][i], length = .66 + [0, .09, .04][i]
    const geometry = draped(i, width, length, [.48, .37, .57][i], i * 2.3 + .6)
    const material = new T.MeshStandardMaterial({ ...terry(i), normalScale: new T.Vector2(.9, .9), vertexColors: true,
      roughness: 1, side: T.DoubleSide })
    const cloth = new T.Mesh(geometry, material)
    cloth.position.set(rail.x - .024, rail.y, z)
    cloth.rotation.y = -Math.PI / 2
    scene.add(tag(cloth, 'towel'))
    cloth.name = 'wash-towel-' + i
    // Swings in the breeze and when brushed; a tap flicks it (engine/cloth.ts).
    suspend(cloth, width, length, .075, .014, 1.9)
  })
}
