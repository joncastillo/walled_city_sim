import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const shades = new WeakMap<T.Texture, T.MeshBasicMaterial>()

// A new plane covers its whole picture. Keep it to the part 'from' showed, for sheets cut from one painted strip.
function keepCut(to: T.BufferGeometry, from: T.BufferGeometry) {
  const was = new T.Box2().setFromPoints(Array.from({ length: from.attributes.uv.count }, (_, i) =>
    new T.Vector2().fromBufferAttribute(from.attributes.uv as T.BufferAttribute, i)))
  const size = was.getSize(new T.Vector2()), uv = to.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, was.min.x + uv.getX(i) * size.x, was.min.y + uv.getY(i) * size.y)
}

/** The shade a lifted sheet throws on the surface behind it, so it sits on the wall instead of floating. It takes
 *  the sheet's own torn outline from its picture. */
export function sheetShadow(sheet: T.Mesh, width: number, height: number, behind = -.0015) {
  const map = (sheet.material as T.MeshStandardMaterial).map!
  let material = shades.get(map)
  if (!material) shades.set(map, material = new T.MeshBasicMaterial({ map, color: '#000000', transparent: true, opacity: .42, alphaTest: .15, depthWrite: false }))
  const shade = new T.Mesh(new T.PlaneGeometry(width * 1.02, height * 1.01), material)
  keepCut(shade.geometry, sheet.geometry)
  shade.position.set(.006, -.009, behind)
  shade.raycast = () => {}
  sheet.add(shade)
}

const smears: T.MeshStandardMaterial[] = []

/** The brush strokes of paste round a bill and the torn scraps of bills that hung there before. */
export function pasteSmear(sheet: T.Mesh, width: number, height: number, seed: number) {
  const k = seed % 4
  const material = smears[k] ??= new T.MeshStandardMaterial({ roughness: .55, transparent: true, depthWrite: false,
    map: canvasMap(256, 320, c => {
      const r = random(811 + k * 17)
      // Paste dries to a glossy yellow-brown where the brush ran past the paper.
      for (let i = 0; i < 26; i++) {
        c.strokeStyle = i % 4 ? 'rgba(72,48,18,.13)' : 'rgba(232,210,160,.12)'
        c.lineWidth = 10 + r() * 22
        c.lineCap = 'round'
        const x = 45 + r() * 166, y = 45 + r() * 230
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + r() * 60 - 30, y + r() * 30 - 15, x + r() * 90 - 45, y + r() * 50 - 25)
        c.stroke()
      }
      // Older bills, mostly scraped away: ragged scraps along the sides and corners.
      for (let i = 0; i < 9; i++) {
        const side = i % 2 ? 1 : -1, x = 128 + side * (78 + r() * 26), y = 30 + r() * 260, size = 6 + r() * 20
        c.fillStyle = ['#cfc4a6e6', '#b98a6ad0', '#bfae80d8', '#d8d2c0c8'][i % 4]
        c.beginPath()
        for (let n = 0; n < 9; n++) { const d = size * (.35 + r() * .8); c.lineTo(x + Math.cos(n * .7) * d * .7, y + Math.sin(n * .7) * d) }
        c.fill()
      }
    }) })
  const smear = new T.Mesh(new T.PlaneGeometry(width * 1.34, height * 1.22), material)
  smear.position.z = -.0017
  smear.raycast = () => {}
  sheet.add(smear)
}

/** Cockles left by wet paste, for the light to catch: a bump map 256 wide. */
export function cockle(height: number, seed: number) {
  const map = canvasMap(256, height, c => {
    const r = random(seed)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 256, height)
    for (let i = 0; i < 120; i++) {
      c.strokeStyle = r() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'
      c.lineWidth = 2 + r() * 9
      c.lineCap = 'round'
      const x = r() * 256, y = r() * height
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - .5) * 30, y + 14, x + (r() - .5) * 22, y + 14 + r() * 30); c.stroke()
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

/** Swaps a flat sheet's plane for one with cockled paper and a lifted corner or two, and shades it. */
export function loosen(mesh: T.Mesh, seed: number, curl = .014, contact = false) {
  const { width, height } = (mesh.geometry as T.PlaneGeometry).parameters, r = random(seed)
  const side = r() < .5 ? -1 : 1, up = r() < .3 ? 1 : -1, phase = r() * 6
  const geometry = new T.PlaneGeometry(width, height, 14, 18), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width, v = at.getY(i) / height
    const corner = Math.max(0, u * side + v * up - .55) / .45
    at.setZ(i, corner * corner * curl + .0011 * (1 + Math.sin(u * 17 + v * 7 + phase)) + .0007 * (1 + Math.sin(v * 29 + u * 11)))
  }
  geometry.computeVertexNormals()
  keepCut(geometry, mesh.geometry)
  mesh.geometry.dispose()
  mesh.geometry = geometry
  sheetShadow(mesh, width, height)
  if (!contact) return
  // Pasted paper touches the wall: the shade is a hairline there and widens only where the sheet has lifted.
  const shade = mesh.children[mesh.children.length - 1] as T.Mesh, cast = geometry.clone(), to = cast.attributes.position
  for (let i = 0; i < to.count; i++) {
    const high = at.getZ(i)
    to.setXYZ(i, to.getX(i) + .0008 + high * .5, to.getY(i) - .0012 - high * .8, high - .0003)
  }
  shade.geometry.dispose()
  shade.geometry = cast
  shade.position.set(0, 0, 0)
}

// Height of a loosened sheet's paper at a point of its own plane; points past an edge take the edge's height.
function heightAt(sheet: T.Mesh, x: number, y: number) {
  const { parameters: { width, height, widthSegments: across, heightSegments: down }, attributes } = sheet.geometry as T.PlaneGeometry
  const u = T.MathUtils.clamp(x / width + .5, 0, 1) * across, v = T.MathUtils.clamp(.5 - y / height, 0, 1) * down
  const i = Math.min(across - 1, Math.floor(u)), j = Math.min(down - 1, Math.floor(v))
  const z = (a: number, b: number) => attributes.position.getZ(b * (across + 1) + a)
  return T.MathUtils.lerp(T.MathUtils.lerp(z(i, j), z(i + 1, j), u - i), T.MathUtils.lerp(z(i, j + 1), z(i + 1, j + 1), u - i), v - j)
}

/** Whether a point of one sheet's plane falls on another sheet on the same wall, or within 'margin' of it. */
function covers(over: T.Mesh, sheet: T.Mesh, point: T.Vector3, margin = 0) {
  const { width, height } = (over.geometry as T.PlaneGeometry).parameters
  over.updateMatrix()
  sheet.updateMatrix()
  const p = point.clone().applyMatrix4(sheet.matrix).applyMatrix4(over.matrix.clone().invert())
  return Math.abs(p.x) < width / 2 + margin && Math.abs(p.y) < height / 2 + margin ? p : null
}

/** Presses a loosened sheet down over the ones pasted before it, so it rides on their paper and never cuts through.
 *  Both face out of the same wall. */
export function layOver(sheet: T.Mesh, below: T.Mesh[], gap = .0009) {
  const shades = sheet.children.map(child => (child as T.Mesh).geometry).filter(g => g.attributes.position.count === sheet.geometry.attributes.position.count)
  const at = sheet.geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    let rise = 0
    for (const under of below) {
      const p = covers(under, sheet, new T.Vector3().fromBufferAttribute(at as T.BufferAttribute, i), .02)
      if (p) rise = Math.max(rise, heightAt(under, p.x, p.y) + gap - p.z)
    }
    at.setZ(i, at.getZ(i) + rise)
    for (const shade of shades) shade.attributes.position.setZ(i, shade.attributes.position.getZ(i) + rise)
  }
  sheet.geometry.computeVertexNormals()
}

/** A top corner that has let go: cut from the sheet along a crease and folded forward, so its plain back shows.
 *  'side' is -1 for the left corner, 1 for the right. Skipped when a later sheet is pasted over that corner. */
export function turnCorner(sheet: T.Mesh, side: number, size: number, back: string, over: T.Mesh[] = []) {
  const { width, height } = (sheet.geometry as T.PlaneGeometry).parameters
  // The torn outline sits a little inside the plane, so the fold starts there.
  const cx = side * (width / 2 - .007), cy = height / 2 - .007
  if (over.some(other => covers(other, sheet, new T.Vector3(cx - side * size / 2, cy - size / 2, 0), .012))) return
  const top = new T.Vector2(cx - side * size, cy), foot = new T.Vector2(cx, cy - size * 1.25)
  const crease = foot.clone().sub(top).normalize()
  const corner = new T.Vector2(cx, cy).sub(top)
  const tip = crease.clone().multiplyScalar(2 * corner.dot(crease)).sub(corner).add(top)

  const map = (sheet.material as T.MeshStandardMaterial).map!, canvas = map.image as HTMLCanvasElement
  const c = canvas.getContext('2d')!
  c.save()
  // The canvas keeps whatever scale its painter left on it.
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000'
  c.beginPath()
  for (const [x, y] of [[top.x, top.y], [top.x, height], [side * width, height], [side * width, foot.y], [foot.x, foot.y]])
    c.lineTo((x / width + .5) * canvas.width, (.5 - y / height) * canvas.height)
  c.fill()
  c.restore()
  map.needsUpdate = true

  // Rows from the crease to the tip, each standing a little further off, so the fold is a curve and not a plate.
  const flap = (lift: number, shift: number, material: T.Material) => {
    const rows = 6, points: number[] = [], index: number[] = []
    for (let k = 0; k <= rows; k++) {
      const t = k / rows
      for (const end of [top, foot]) {
        // The free edge runs a little ragged.
        const ragged = k && k < rows ? .0012 * Math.sin(k * 2.7 + end.y * 900) : 0
        const x = T.MathUtils.lerp(end.x, tip.x, t) + ragged + shift * t, y = T.MathUtils.lerp(end.y, tip.y, t) - shift * t * 1.6
        points.push(x, y, heightAt(sheet, x, y) + .0004 + lift * t * t)
      }
    }
    for (let k = 0; k < rows; k++) {
      const a = k * 2
      if (side > 0) index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      else index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, material)
    mesh.raycast = () => {}
    sheet.add(mesh)
  }
  flap(.0006, .005, under)
  flap(.009, 0, new T.MeshLambertMaterial({ color: new T.Color(back).lerp(new T.Color('#b5a888'), .45), side: T.DoubleSide }))
}

// A sheet brushed onto a wall with paste. Width and height in metres, front on +Z.
// The back stays at or in front of z = 0, so it can sit a millimetre off the wall.
export function pastedPaper(width: number, height: number, seed: number, base: string,
  draw: (c: CanvasRenderingContext2D) => void) {
  const w = 512, h = Math.round(512 * height / width), r = random(seed)
  const creases = Array.from({ length: 9 }, () => ({ y: r(), tilt: r() * .7 - .35, phase: r() * 6 }))
  const lift = (u: number, v: number) => {
    const corner = Math.max(0, 1 - Math.hypot((1 - u) * width, v * height) / (.4 * width))
    const top = Math.max(0, 1 - Math.hypot(u * width, (1 - v) * height) / (.25 * width))
    let wrinkle = 0
    for (const c of creases) wrinkle += Math.max(0, 1 - Math.abs(v - c.y - c.tilt * (u - .5)) * 28) * Math.sin(u * 7 + c.phase)
    return .0012 + Math.abs(wrinkle) * .0022 + corner * corner * .024 + top * top * .009
  }
  const geometry = new T.PlaneGeometry(width, height, 28, 40)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) position.setZ(i, lift(uv.getX(i), uv.getY(i)))
  geometry.computeVertexNormals()

  const map = canvasMap(w, h, c => {
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    // Paste soaks through where the brush went and dries darker.
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, size = 30 + r() * 110
      const stain = c.createRadialGradient(x, y, 0, x, y, size)
      stain.addColorStop(0, i % 4 ? '#8a6a3018' : '#fff6da30')
      stain.addColorStop(.8, i % 4 ? '#8a6a3022' : '#fff6da10')
      stain.addColorStop(1, '#8a6a3000')
      c.fillStyle = stain
      c.fillRect(x - size, y - size, 2 * size, 2 * size)
    }
    c.save()
    draw(c)
    c.restore()
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 3 ? '#39210d1c' : '#f4e8c830'
      c.fillRect(r() * w, r() * h, 1 + 2 * r(), i % 7 ? 1 + 2 * r() : 10 * r())
    }
    for (const crease of creases) {
      c.lineWidth = 4
      for (const [offset, colour] of [[0, '#fff4d412'], [3, '#4a351c0e']] as const) {
        c.strokeStyle = colour
        c.beginPath()
        for (let x = 0; x <= w; x += 32)
          c.lineTo(x, h * (1 - crease.y - crease.tilt * (x / w - .5)) + offset + 3 * r())
        c.stroke()
      }
    }
    // Damp rises from the foot and leaves a tide line.
    c.fillStyle = '#6a4a1c1c'
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 24) c.lineTo(x, h * (.86 + .012 * r() + .025 * Math.sin(x / 60 + seed) - .06 * x / w))
    c.lineTo(w, h)
    c.fill()
    c.strokeStyle = '#5a3a1428'
    c.stroke()
    // Torn, ragged edges and a missing corner.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (const [length, turn] of [[w, 0], [h, 1], [w, 2], [h, 3]]) {
      c.save()
      if (turn === 1) { c.translate(w, 0); c.rotate(Math.PI / 2) }
      if (turn === 2) { c.translate(w, h); c.rotate(Math.PI) }
      if (turn === 3) { c.translate(0, h); c.rotate(-Math.PI / 2) }
      c.beginPath()
      c.moveTo(0, -2)
      for (let x = 0; x <= length; x += 11) c.lineTo(x, 1 + 8 * r() * r())
      c.lineTo(length, -2)
      c.fill()
      c.restore()
    }
    c.beginPath()
    c.moveTo(0, 0); c.lineTo(58, 0); c.lineTo(31, 19); c.lineTo(17, 17); c.lineTo(0, 49)
    c.fill()
  })
  const sheet = new T.Mesh(geometry, new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: 1.4, roughness: .86, alphaTest: .48, side: T.DoubleSide }))
  sheet.userData.lift = lift
  sheetShadow(sheet, width, height, .0002)
  return sheet
}

const backs = new T.MeshLambertMaterial({ color: '#c9bc9a', side: T.DoubleSide })
const under = new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .35, depthWrite: false, side: T.DoubleSide })

/** A top corner that has let go and folded forward, showing the plain back of the paper and its shadow. */
export function dogEar(sheet: T.Mesh, width: number, height: number, seed: number, z = .017, scale = 1, back?: string) {
  const r = random(seed * 7 + 3), side = r() < .5 ? -1 : 1, size = width * (.22 + r() * .14) * scale
  const x = side * width / 2, y = height / 2
  const flap = (dx: number, dy: number, lift: number, material: T.Material) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([
      x - side * size + dx, y + dy, z, x + dx, y - size + dy, z, x - side * size * .82 + dx, y - size * .9 + dy, z + lift], 3))
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, material)
    mesh.raycast = () => {}
    sheet.add(mesh)
  }
  flap(.005, -.008, 0, under)
  // A coloured bill shows its own colour on the back, not white.
  flap(0, 0, .012, back ? new T.MeshLambertMaterial({ color: back, side: T.DoubleSide }) : backs)
}
