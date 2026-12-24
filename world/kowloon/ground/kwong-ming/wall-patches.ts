import * as T from 'three'
import { random } from '../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/canvas-map'

export type PatchKind = 'hollowblock' | 'oldhall' | 'stairplaster' | 'plaster' | 'lanefloor' | 'gate'

// A broken outline, not a star: corners wander, and fine chips bite every edge.
function ragged(width: number, height: number, r: () => number) {
  const n = 96, points: T.Vector2[] = []
  const phase = [r() * 7, r() * 7, r() * 7]
  const box = 2.6 + r() * 2
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    const square = Math.pow(Math.abs(c) ** box + Math.abs(s) ** box, -1 / box)
    const far = square * (.82 + .09 * Math.sin(a * 2 + phase[0]) + .07 * Math.sin(a * 5 + phase[1])
      + .04 * Math.sin(a * 11 + phase[2]) + (r() - .5) * .032)
    points.push(new T.Vector2(c * width / 2 * far, s * height / 2 * far))
  }
  return points
}

// Where a wall has been patched: a skin standing a few millimetres proud, with a thickness and a shadow.
export function patch(kind: PatchKind, width: number, height: number, seed: number, tint: string) {
  const r = random(seed), points = ragged(width, height, r), proud = .0022
  const material = new T.MeshStandardMaterial({ map: paintedMap(kind, 'color'), normalMap: paintedMap(kind, 'normal'),
    roughnessMap: paintedMap(kind, 'rough'), color: tint, roughness: 1 })
  const skin = new T.ShapeGeometry(new T.Shape(points))
  const uv = skin.attributes.uv, dx = r(), dy = r()
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.1 + dx, uv.getY(i) / 1.1 + dy)
  skin.translate(0, 0, proud)
  const mesh = new T.Mesh(skin, material)
  const film = new T.ShapeGeometry(new T.Shape(points)), at = film.attributes.position, fuv = film.attributes.uv
  for (let i = 0; i < at.count; i++) fuv.setXY(i, at.getX(i) / width + .5, at.getY(i) / height + .5)
  film.translate(0, 0, proud + .0003)
  mesh.add(new T.Mesh(film, new T.MeshStandardMaterial({ map: weathered(seed), transparent: true, roughness: .95, depthWrite: false })))
  const sides: number[] = [], colours: number[] = [], shadow: number[] = []
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]
    sides.push(a.x, a.y, proud, a.x, a.y, -.004, b.x, b.y, -.004, a.x, a.y, proud, b.x, b.y, -.004, b.x, b.y, proud)
    // Lit from above: the upper broken edge is pale, the lower one dark.
    const tone = b.x - a.x < 0 ? .46 : .2
    for (let k = 0; k < 6; k++) colours.push(tone, tone * .92, tone * .8)
    if (b.x > a.x) {
      const drop = .009
      shadow.push(a.x, a.y - drop, .001, b.x, b.y - drop, .001, b.x, b.y, .001, a.x, a.y - drop, .001, b.x, b.y, .001, a.x, a.y, .001)
    }
  })
  const flat = (values: number[]) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(values, 3))
    geometry.computeVertexNormals()
    return geometry
  }
  const edge = flat(sides)
  edge.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  mesh.add(new T.Mesh(edge, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })))
  mesh.add(new T.Mesh(flat(shadow), new T.MeshBasicMaterial({ color: '#0d0a07', transparent: true, opacity: .45, depthWrite: false })))
  // Hairline cracks run in from the broken edge, forking as they thin.
  const lines: number[] = []
  const crack = (x: number, y: number, angle: number, length: number, thick: number) => {
    for (let i = 0; i < 7; i++) {
      angle += (r() - .5) * 1.1
      const nx = x + Math.cos(angle) * length / 7, ny = y + Math.sin(angle) * length / 7
      if (Math.hypot(nx / width, ny / height) > .4) break
      const w = thick * (1 - i / 8), ox = -Math.sin(angle) * w, oy = Math.cos(angle) * w, z = proud + .0006
      lines.push(x - ox, y - oy, z, nx - ox, ny - oy, z, nx + ox, ny + oy, z, x - ox, y - oy, z, nx + ox, ny + oy, z, x + ox, y + oy, z)
      x = nx; y = ny
      if (i === 3 && thick > .0016) crack(x, y, angle + (r() < .5 ? .9 : -.9), length * .45, thick * .55)
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = points[Math.floor(r() * points.length)]
    crack(a.x * .78, a.y * .78, Math.atan2(-a.y, -a.x) + (r() - .5), Math.min(width, height) * (.3 + r() * .4), .0024)
  }
  mesh.add(new T.Mesh(flat(lines), new T.MeshBasicMaterial({ color: '#1b150e', transparent: true, opacity: .6, depthWrite: false, side: T.DoubleSide })))
  return mesh
}

// What years do to a skin: damp climbing from its foot with a tide line, soot, paint flaked to a grey undercoat.
function weathered(seed: number) {
  return canvasMap(256, 320, c => {
    const r = random(seed + 5)
    const blot = (x: number, y: number, size: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(' + tone + ')')
      g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 34; i++) blot(r() * 256, r() * 320, 14 + r() * 62, i % 3 ? '74,56,32,.3' : '226,214,188,.2')
    for (let i = 0; i < 18; i++) blot(r() * 256, 320 - r() * r() * 130, 20 + r() * 40, '78,54,26,.42')
    c.strokeStyle = 'rgba(92,62,28,.5)'
    c.lineWidth = 2
    c.beginPath()
    for (let x = 0; x <= 256; x += 8) c.lineTo(x, 222 + Math.sin(x / 31 + seed) * 14 + r() * 8)
    c.stroke()
    // Flakes: an irregular grey bite with a pale lifted rim below it.
    for (let i = 0; i < 5; i++) {
      const x = 30 + r() * 196, y = 30 + r() * 260, size = 7 + r() * r() * 30
      const shape = Array.from({ length: 11 }, (_, k) => { const a = k / 11 * 6.283, d = size * (.45 + r() * .75); return [x + Math.cos(a) * d, y + Math.sin(a) * d * .7] })
      for (const [dy, colour] of [[2.5, 'rgba(238,228,204,.75)'], [0, 'rgba(96,90,78,.82)']] as const) {
        c.fillStyle = colour
        c.beginPath()
        for (const [px, py] of shape) c.lineTo(px, py + dy)
        c.fill()
      }
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 4 ? 'rgba(36,28,18,.26)' : 'rgba(238,230,208,.16)'
      c.beginPath()
      c.arc(r() * 256, r() * 320, .4 + r() * r() * 1.8, 0, 7)
      c.fill()
    }
  })
}

// Zinc gone to rust: brown blooms, runs below the nail lines and a corroded foot.
function rustedZinc(seed: number) {
  return canvasMap(512, 384, c => {
    const r = random(seed)
    c.fillStyle = '#8b8d86'
    c.fillRect(0, 0, 512, 384)
    const bloom = (x: number, y: number, s: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, 'rgba(' + tone + ',.85)')
      g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 130; i++) bloom(r() * 512, r() * 384, 8 + r() * 46, i % 3 ? '124,66,32' : '74,42,26')
    for (let i = 0; i < 70; i++) bloom(r() * 512, 384 - r() * r() * 150, 18 + r() * 44, '92,48,24')
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = i % 2 ? 18 : 190 + r() * 180
      c.fillStyle = 'rgba(96,50,22,' + (.2 + r() * .35) + ')'
      c.fillRect(x, y, 1 + r() * 5, 20 + r() * 110)
    }
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = i % 3 ? 'rgba(52,28,14,.6)' : 'rgba(196,140,92,.5)'
      c.fillRect(r() * 512, r() * 384, 1 + r() * 2.5, 1 + r() * 2.5)
    }
  })
}

// A nailed-up piece of corrugated sheet covering a hole, one corner sprung away from the wall.
export function tinSheet(width: number, height: number, seed: number) {
  const r = random(seed), pitch = .076, wave = .008
  const sheet = new T.PlaneGeometry(width, height, Math.round(width / pitch) * 8, 10)
  const position = sheet.attributes.position
  const sprung = r() < .5 ? -1 : 1
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    const corner = Math.max(0, 1 - Math.hypot(x - sprung * width / 2, y + height / 2) / .3)
    // The snips that cut it left an uneven top and bottom.
    if (Math.abs(y) > height / 2 - .001) position.setY(i, y + Math.sin(x * 23 + seed) * .006 + Math.sin(x * 7) * .008)
    position.setZ(i, wave + .002 + wave * Math.cos(x / pitch * Math.PI * 2) + corner ** 2 * .045)
  }
  sheet.computeVertexNormals()
  // Baked into colour so the ridges read under flat lane light.
  const shade: number[] = []
  for (let i = 0; i < position.count; i++) {
    const phase = position.getX(i) / pitch * Math.PI * 2
    const tone = .74 + .26 * Math.cos(phase) - .14 * Math.sin(phase)
    shade.push(tone, tone, tone)
  }
  sheet.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  const mesh = new T.Mesh(sheet, new T.MeshStandardMaterial({ map: rustedZinc(seed), vertexColors: true,
    metalness: .35, roughness: .62, side: T.DoubleSide }))
  const nail = new T.CylinderGeometry(.008, .01, .006, 10).rotateX(Math.PI / 2)
  const head = new T.MeshStandardMaterial({ color: '#4a3326', metalness: .5, roughness: .55 })
  const across = Math.floor((width - .06) / (pitch * 3))
  for (const y of [height / 2 - .045, -height / 2 + .05])
    for (let i = 0; i <= across; i++) {
      const x = (Math.round((i - across / 2) * 3)) * pitch
      if (y < 0 && Math.abs(x - sprung * width / 2) < .2) continue
      const stud = new T.Mesh(nail, head)
      stud.position.set(x, y + (r() - .5) * .012, wave * 2 + .004)
      mesh.add(stud)
    }
  const shadow = new T.Mesh(new T.PlaneGeometry(width, .035),
    new T.MeshBasicMaterial({ color: '#0d0a07', transparent: true, opacity: .42, depthWrite: false }))
  shadow.position.set(.012, -height / 2 - .014, .001)
  mesh.add(shadow)
  mesh.rotation.z = (r() - .5) * .05
  return mesh
}
