import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { tag } from '../../../../../engine/tag'
import { suspend } from '../../../../../engine/cloth'
import { rail, towelRail } from './towel-rail'

// Three washing towels on the rail by the standpipe basin. The prints are inferred from common
// Hong Kong towels of the time, the "good morning" towel among them.
// Where each towel's flat-woven border lies, in rows of its 512-row picture. The pile stops there.
const borders = [[368, 484], [376, 434], [388, 432]]

// One towel's colour and the relief of its pile, drawn from the same loops so that light and colour agree.
function terry(kind: number) {
  const r = random(93 + kind * 17)
  const [top, foot] = borders[kind]
  // Patchy wear flattens the nap and fades the dye where hands rub the cloth.
  const wear = Array.from({ length: 6 }, () => ({ x: 30 + r() * 196, y: 145 + r() * 208, size: 20 + r() * 36 }))
  const loops: [number, number, number, number][] = []
  for (let y = 8; y < 502; y += 3) for (let x = 10; x < 244; x += 3) {
    if (y >= top - 2 && y <= foot) continue
    let nap = .45 + .55 * r()
    for (const patch of wear) nap *= .3 + .7 * T.MathUtils.smoothstep(Math.hypot(x - patch.x, y - patch.y), 0, patch.size)
    loops.push([x + r() * 2, y + r() * 2, nap, (r() - .5) * 1.6])
  }
  const tuft = (c: CanvasRenderingContext2D, x: number, y: number, nap: number, angle: number) => {
    c.beginPath()
    c.ellipse(x, y, .72 + .55 * nap, 1 + .85 * nap, angle, 0, Math.PI * 2)
    c.fill()
  }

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
      for (let x = 14; x < 256; x += 48) {
        c.fillStyle = '#d9dccf80'
        c.fillRect(x, 0, 9, 512)
        c.fillStyle = '#33505e80'
        c.fillRect(x + 15, 0, 4, 512)
      }
      for (const [y, h] of [[392, 20], [424, 6]]) band(y, h, '#d5d6c6')
    }
    for (const [x, y, nap, angle] of loops) {
      c.fillStyle = `rgba(48,36,24,${.08 + nap * .15})`
      tuft(c, x, y + .7, nap, angle)
      c.fillStyle = `rgba(255,250,236,${.06 + nap * .18})`
      tuft(c, x, y, nap, angle)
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
    for (const { x, y, size } of wear) blot(x, y, size, 'rgba(226,216,196,.22)', 'rgba(226,216,196,0)')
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
    for (const [x, y, nap, angle] of loops) {
      const tone = Math.round(96 + nap * 150)
      c.fillStyle = `rgb(${tone},${tone},${tone})`
      tuft(c, x, y, nap, angle)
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
  for (const texture of [map, normalMap]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  normalMap.colorSpace = T.NoColorSpace
  return { map, normalMap }
}

// A thick strip folded over the rail: a tail behind, the fold over the top and the long face in front.
// Local frame: x along the rail, +Z toward the lane, origin level with the rail's middle and .024 before it.
// The loops and bound edges are part of the same mesh, so they move with it.
function draped(kind: number, width: number, length: number, tail: number, phase: number) {
  const across = 26, over = .028, back = length * tail
  const r = random(61 + kind)
  const rows: [number, number][] = []   // part and share of that part
  for (let i = 0; i <= 10; i++) rows.push([0, i / 10])
  for (let i = 1; i <= 12; i++) rows.push([1, i / 12])
  for (let i = 1; i < 40; i++) rows.push([2, i / 40])
  for (const inset of [.012, .007, .003, 0]) rows.push([2, 1 - inset / length])
  const curled = Math.sin(phase * 2.3) > 0 ? 1 : -1
  const middle = rows.map(([part, t]) => Array.from({ length: across + 1 }, (_, i) => {
    const u = i / across - .5
    if (part === 0) {
      const drop = back * (1 - t)
      const ripple = .004 * Math.sin(u * 19 + phase) * Math.min(1, drop * 9)
      return new T.Vector3(u * width * (1 - .05 * Math.sin(drop * 9)), -drop, -.024 - over - ripple)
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
    return new T.Vector3(u * width * narrow + .008 * grow * Math.sin(drop * 11 + phase),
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
    const hem = part === 2 && length * (1 - t) <= .008
    const onRail = part === 1 || part === 0 && t === 1
    const pile = i === 0 || i === across ? .005 : .0066 + lumps[j][i] * .0018
    const thick = onRail ? .007 : hem ? .0058 : flat ? .0038 : pile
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
  // Round the binding out past the cut edge, with a little puckering between stitches.
  const point = (k: number) => new T.Vector3().fromArray(position, 3 * k)
  const binding = position.length / 3
  rim.forEach((a, k) => {
    const before = rim[(k + rim.length - 1) % rim.length], after = rim[(k + 1) % rim.length]
    const p = point(a), q = point(a + sheet)
    const tangent = point(after).sub(point(before)).normalize()
    const out = tangent.cross(q.clone().sub(p)).normalize()
    p.lerp(q, .5).addScaledVector(out, .0012 + r() * .0009)
    position.push(p.x, p.y, p.z)
    uv.push(uv[a * 2], uv[a * 2 + 1])
    const tone = color[3 * a] * (.83 + r() * .13)
    color.push(tone, tone, tone)
  })
  rim.forEach((a, k) => {
    const next = (k + 1) % rim.length, b = rim[next]
    quad(a, b, binding + k, binding + next)
    quad(binding + k, binding + next, sheet + a, sheet + b)
  })

  // A few pulled loops break the silhouette in raking views. Both feet sit
  // on the same triangle, clear of the next tuft even in a deep fold.
  if (!lightGraphics) for (let j = 0; j < rows.length - 1; j++) {
    const [part, t] = rows[j], row = 512 * (1 - down(part, t))
    if (part !== 2 || row > 496 || (row > top - 14 && row < foot)) continue
    for (let i = 0; i < across; i++) {
      if (r() > .48) continue
      const a = j * stride + i, root = point(a)
      const along = point(a + 1).sub(root), drop = point(a + stride).sub(root)
      const normal = drop.clone().cross(along).normalize()
      const start = .12 + r() * .32, lift = .001 + r() ** 3 * .002
      const first = position.length / 3
      for (let step = 0; step <= 3; step++) {
        const v = .14 + step * .105
        const height = step === 0 || step === 3 ? 0 : lift
        for (const u of [start, start + .055]) {
          const p = root.clone().addScaledVector(drop, v).addScaledVector(along, u).addScaledVector(normal, height)
          position.push(p.x, p.y, p.z)
          uv.push((i + u) / across, T.MathUtils.lerp(uv[a * 2 + 1], uv[(a + stride) * 2 + 1], v))
          const tone = color[3 * a] * (height ? 1.09 : .78)
          color.push(tone, tone, tone)
        }
        const k = first + step * 2
        if (step) quad(k - 2, k, k - 1, k + 1)
      }
    }
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export function hangTowels(scene: T.Scene) {
  towelRail(scene)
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
