import * as T from 'three'
import { random } from '../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/canvas-map'

export type PatchKind = 'hollowblock' | 'oldhall' | 'stairplaster' | 'plaster' | 'lanefloor' | 'gate'

// A broken outline: a few big fracture corners, then smaller breaks between them. Each point is [angle, reach],
// with reach as a share of the half width and half height, so the outline never crosses itself.
function ragged(r: () => number) {
  const corners = 14, square = 2.6 + r() * 2
  let points = Array.from({ length: corners }, (_, i): [number, number] => {
    const a = (i + (r() - .5) * .6) / corners * Math.PI * 2
    const reach = Math.pow(Math.abs(Math.cos(a)) ** square + Math.abs(Math.sin(a)) ** square, -1 / square)
    // Here and there a whole lump has come away.
    return [a, reach * (r() < .16 ? .7 + r() * .08 : .83 + r() * .16)]
  })
  for (const jump of [.11, .06, .032]) points = points.flatMap((p, i): [number, number][] => {
    const q = points[(i + 1) % points.length], next = i + 1 < points.length ? q[0] : q[0] + Math.PI * 2
    const t = .35 + r() * .3
    return [p, [p[0] + (next - p[0]) * t, Math.min(1, Math.max(.6, p[1] + (q[1] - p[1]) * t + (r() - .5) * jump))]]
  })
  return points
}

const flat = (positions: number[], uvs?: number[]) => {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  if (uvs) geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  return geometry
}

// Join two closed rings of equal length. The outer ring is the second, so the faces look out of the wall.
function band(inner: number[][], outer: number[][], put: (ring: number, i: number) => void) {
  for (let i = 0; i < inner.length; i++) {
    const j = (i + 1) % inner.length
    for (const [ring, k] of [[0, i], [1, i], [1, j], [0, i], [1, j], [0, j]]) put(ring, k)
  }
}

let shade: T.MeshBasicMaterial | undefined
// Soft shadow, dark against the broken edge and fading out from it.
function edgeShadow() {
  if (!shade) {
    const map = canvasMap(4, 64, c => {
      const g = c.createLinearGradient(0, 0, 0, 64)
      g.addColorStop(0, 'rgba(13,10,7,.6)')
      g.addColorStop(.4, 'rgba(13,10,7,.26)')
      g.addColorStop(1, 'rgba(13,10,7,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 4, 64)
    })
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  }
  return shade
}

// Where a wall has been patched: a skin standing a few millimetres proud, with a broken edge and a shadow.
// 'centre' is the height of its middle above the floor, so that damp reaches only its low parts.
export function patch(kind: PatchKind, width: number, height: number, seed: number, tint: string, centre?: number) {
  // Kept shallow so that handbills pasted on the same wall stay on top.
  const r = random(seed), outline = ragged(r), proud = .0032
  const small = Math.max(.4, Math.min(1, Math.min(width, height) / .4))
  const p1 = r() * 7, p2 = r() * 7
  // The trowel never left it flat.
  const level = (x: number, y: number) => proud + .0006 * Math.sin(x * 17 + p1) * Math.sin(y * 13 + p2)
  const rim = outline.map(([a, reach]) => new T.Vector2(Math.cos(a) * width / 2 * reach, Math.sin(a) * height / 2 * reach))
  const n = rim.length
  // How far each stretch of edge faces up (1) or down (-1), eased over its neighbours.
  const rise = rim.map((_, i) => {
    const a = rim[(i + n - 2) % n], b = rim[(i + 2) % n]
    return -(b.x - a.x) / (a.distanceTo(b) || 1)
  })

  // The face, in rings from the middle to the lip.
  const rings = 6, face: number[] = [0, 0, level(0, 0)], index: number[] = []
  for (let k = 1; k <= rings; k++) for (const p of rim) face.push(p.x * k / rings, p.y * k / rings, level(p.x * k / rings, p.y * k / rings))
  const at = (k: number, i: number) => 1 + (k - 1) * n + i % n
  for (let i = 0; i < n; i++) {
    index.push(0, at(1, i), at(1, i + 1))
    for (let k = 1; k < rings; k++) index.push(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i), at(k + 1, i + 1), at(k, i + 1))
  }
  const sheet = flat(face)
  sheet.setIndex(index)
  sheet.computeVertexNormals()
  const top = sheet.toNonIndexed()
  const position = Array.from(top.attributes.position.array), normal = Array.from(top.attributes.normal.array)
  const colour: number[] = new Array(position.length).fill(1)

  // The break slopes from the lip into the wall in two steps: the thin limewash skin, then the coarse render.
  let slope = .5
  const widths = rim.map(() => (slope = Math.min(1, Math.max(0, slope + (r() - .5) * .45)), (.004 + slope * .01) * small))
  const out = (i: number, far: number, z: number) => {
    const p = rim[i], long = p.length() || 1
    return [p.x + p.x / long * far, p.y + p.y / long * far, z]
  }
  const lip = rim.map(p => [p.x, p.y, level(p.x, p.y)])
  const skin = rim.map((_, i) => out(i, widths[i] * .25, proud * .55 + (r() - .5) * .0008))
  const foot = rim.map((_, i) => out(i, widths[i] * (.8 + r() * .4), -.004))
  const grit = rim.map(() => .84 + r() * .32)
  // Lit from above: the upper broken edge is pale, the lower one shaded.
  for (const [inner, outer, base, light, warm] of [[lip, skin, 1.1, .2, .97], [skin, foot, .7, .3, .88]] as const) {
    const points: number[] = []
    band(inner, outer, (ring, i) => {
      points.push(...(ring ? outer : inner)[i])
      const tone = (base + rise[i] * light) * grit[i]
      colour.push(tone, tone * (.5 + warm / 2), tone * warm)
    })
    position.push(...points)
    normal.push(...flat(points).attributes.normal.array)
  }
  // One picture runs over face and break at true scale.
  const dx = r(), dy = r(), uv: number[] = []
  for (let i = 0; i < position.length; i += 3) uv.push(position[i] / 1.1 + dx, position[i + 1] / 1.1 + dy)
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  body.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  const mesh = new T.Mesh(body, new T.MeshStandardMaterial({ map: paintedMap(kind, 'color'), normalMap: paintedMap(kind, 'normal'),
    roughnessMap: paintedMap(kind, 'rough'), color: tint, roughness: 1, vertexColors: true }))

  const film = top.clone()
  const spot = film.attributes.position, fuv: number[] = []
  for (let i = 0; i < spot.count; i++) fuv.push(spot.getX(i) / width + .5, spot.getY(i) / height + .5)
  film.setAttribute('uv', new T.Float32BufferAttribute(fuv, 2))
  film.translate(0, 0, .0003)
  // The tide stands about half a metre up the wall. Give its place as a share of the skin, from the top down.
  const tide = centre === undefined ? .7 : (centre + height / 2 - .55) / height
  mesh.add(new T.Mesh(film, new T.MeshStandardMaterial({ map: weathered(seed, tide), transparent: true, roughness: .95, depthWrite: false })))

  // The shadow lies close round the edge and falls further below it.
  const cast = foot.map((p, i) => {
    const under = Math.max(0, -rise[i]), [x, y] = out(i, widths[i] + (.004 + under * .012) * small, 0)
    return [x, y - under * .012 * small, .0005]
  })
  const start = rim.map((_, i) => out(i, widths[i] * .5, .0005))
  const shadow: number[] = [], suv: number[] = []
  band(start, cast, (ring, i) => {
    shadow.push(...(ring ? cast : start)[i])
    suv.push(.5, 1 - ring)
  })
  mesh.add(new T.Mesh(flat(shadow, suv), edgeShadow()))

  // Hairline cracks run in from the broken edge, forking as they thin.
  const lines: number[] = []
  const inside = (x: number, y: number) => {
    const a = (Math.atan2(y / height, x / width) + Math.PI * 2) % (Math.PI * 2)
    let near = outline[0], gap = 9
    for (const p of outline) {
      const d = Math.abs(Math.atan2(Math.sin(p[0] - a), Math.cos(p[0] - a)))
      if (d < gap) { gap = d; near = p }
    }
    return Math.hypot(2 * x / width, 2 * y / height) < near[1] * .97
  }
  const crack = (x: number, y: number, angle: number, length: number, thick: number) => {
    for (let i = 0; i < 7; i++) {
      angle += (r() - .5) * 1.1
      const nx = x + Math.cos(angle) * length / 7, ny = y + Math.sin(angle) * length / 7
      if (!inside(nx, ny)) break
      const w = thick * (1 - i / 8), ox = -Math.sin(angle) * w, oy = Math.cos(angle) * w
      const z = level(x, y) + .0007, nz = level(nx, ny) + .0007
      lines.push(x - ox, y - oy, z, nx - ox, ny - oy, nz, nx + ox, ny + oy, nz, x - ox, y - oy, z, nx + ox, ny + oy, nz, x + ox, y + oy, z)
      x = nx; y = ny
      if (i === 3 && thick > .0008 * small) crack(x, y, angle + (r() < .5 ? .9 : -.9), length * .45, thick * .55)
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = rim[Math.floor(r() * n)]
    crack(a.x * .95, a.y * .95, Math.atan2(-a.y, -a.x) + (r() - .5), Math.min(width, height) * (.3 + r() * .4), .0016 * small)
  }
  mesh.add(new T.Mesh(flat(lines), new T.MeshBasicMaterial({ color: '#1b150e', transparent: true, opacity: .6, depthWrite: false, side: T.DoubleSide })))
  return mesh
}

// What years do to a skin: soot, paint flaked to a grey undercoat, pits, and damp climbing from the floor.
// 'tide' is where the damp stops, from 0 at the top of the skin to 1 at its foot; past 1 the skin is clear of it.
function weathered(seed: number, tide: number) {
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
    const line = Math.max(0, tide) * 320
    if (line < 320) {
      for (let i = 0; i < 18; i++) blot(r() * 256, line + r() * (320 - line), 20 + r() * 40, '78,54,26,.42')
      c.strokeStyle = 'rgba(92,62,28,.5)'
      c.lineWidth = 2
      c.beginPath()
      for (let x = 0; x <= 256; x += 8) c.lineTo(x, line + Math.sin(x / 31 + seed) * 14 + r() * 8)
      c.stroke()
      // Salt left behind where the damp dries out.
      for (let i = 0; i < 260; i++) {
        const x = r() * 256
        c.fillStyle = 'rgba(232,226,210,' + (.15 + r() * .4) + ')'
        c.fillRect(x, line + Math.sin(x / 31 + seed) * 14 - r() * r() * 22, .8 + r() * 2, .8 + r() * 1.6)
      }
    }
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
    // Blow holes and old nail holes: dark, with the light caught on the lower lip.
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = r() * 320, size = .9 + r() * r() * 2.6
      for (const [dy, colour] of [[size * .7, 'rgba(240,232,212,.6)'], [0, 'rgba(30,22,14,.85)']] as const) {
        c.fillStyle = colour
        c.beginPath()
        c.arc(x, y + dy, size, 0, 7)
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
