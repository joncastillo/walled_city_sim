import * as T from 'three'
import { random } from '../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/canvas-map'

export type PatchKind = 'hollowblock' | 'oldhall' | 'stairplaster' | 'plaster' | 'lanefloor' | 'gate'

// A broken outline: uneven corners joined by nearly straight fracture runs, a bay or two where a lump has come
// away, then smaller breaks along each run. Angles only ever increase, so the face can be built in rings from the
// middle. Points are shares of the half width and half height.
function ragged(r: () => number) {
  const corners = 9 + Math.floor(r() * 3), square = 3 + r() * 3, turn = r()
  const bay = Math.floor(r() * corners), other = (bay + 3 + Math.floor(r() * (corners - 5))) % corners
  let points = Array.from({ length: corners }, (_, i) => {
    const a = (i + turn + (r() - .5) * .75) / corners * Math.PI * 2
    const full = Math.pow(Math.abs(Math.cos(a)) ** square + Math.abs(Math.sin(a)) ** square, -1 / square)
    const reach = full * (i === bay ? .54 + r() * .1 : i === other ? .66 + r() * .1 : .8 + r() * .2)
    return new T.Vector2(Math.cos(a) * reach, Math.sin(a) * reach)
  })
  for (const jump of [.15, .1, .06, .035]) points = points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length], long = p.distanceTo(q)
    const mid = p.clone().lerp(q, .3 + r() * .4)
    mid.multiplyScalar(1 + (r() - .5) * jump * Math.min(1, long * 2.5) / (mid.length() || 1))
    return [p, mid.clampScalar(-1, 1)]
  })
  return points
}

// Whether a point lies inside a closed outline.
function within(x: number, y: number, ring: T.Vector2[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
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

// Where a wall has been patched: a skin standing a few millimetres proud, with a broken edge, scales of old
// limewash still clinging to it and a shadow. The outline is kept in userData.rim for cracks to start from.
// 'centre' is the height of its middle above the floor, so that damp reaches only its low parts.
export function patch(kind: PatchKind, width: number, height: number, seed: number, tint: string, centre?: number) {
  // Kept shallow so that handbills pasted on the same wall stay on top.
  const r = random(seed), outline = ragged(r), proud = .003
  const small = Math.max(.4, Math.min(1, Math.min(width, height) / .4))
  const p1 = r() * 7, p2 = r() * 7
  // The trowel never left it flat.
  const level = (x: number, y: number) => proud + .0005 * Math.sin(x * 17 + p1) * Math.sin(y * 13 + p2)
  const rim = outline.map(p => new T.Vector2(p.x * width / 2, p.y * height / 2))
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

  // The way each corner of the edge faces, out of the patch.
  const facing = rim.map((_, i) => {
    const a = rim[(i + n - 1) % n], b = rim[(i + 1) % n]
    return new T.Vector2(b.y - a.y, a.x - b.x).normalize()
  })
  // The break slopes from the lip into the wall in two steps: the thin limewash skin, then the coarse render.
  let slope = .5
  const widths = rim.map(() => (slope = Math.min(1, Math.max(0, slope + (r() - .5) * .6)), (.005 + slope * .012) * small))
  const out = (i: number, far: number, z: number) => [rim[i].x + facing[i].x * far, rim[i].y + facing[i].y * far, z]
  const lip = rim.map(p => [p.x, p.y, level(p.x, p.y)])
  const skin = rim.map((_, i) => out(i, widths[i] * .25, proud * .55 + (r() - .5) * .0012))
  const foot = rim.map((_, i) => out(i, widths[i] * (.7 + r() * .6), -.004))
  const grit = rim.map(() => .8 + r() * .4)
  const add = (points: number[], tones: number[], warm: number) => {
    position.push(...points)
    normal.push(...flat(points).attributes.normal.array)
    for (const tone of tones) colour.push(tone, tone * (.5 + warm / 2), tone * warm)
  }
  // Lit from above: the upper broken edge is pale, the lower one shaded.
  for (const [inner, outer, base, light, warm] of [[lip, skin, 1.14, .24, .96], [skin, foot, .74, .34, .86]] as const) {
    const points: number[] = [], tones: number[] = []
    band(inner, outer, (ring, i) => {
      points.push(...(ring ? outer : inner)[i])
      tones.push((base + rise[i] * light) * grit[i])
    })
    add(points, tones, warm)
  }

  // Scales of the old limewash still cling to the render, thickest near the break. Each has a broken edge, one
  // side lifted, and a shadow under it.
  const shadow: number[] = [], suv: number[] = []
  const flakes: { x: number, y: number, size: number, ring: T.Vector2[] }[] = []
  const wanted = Math.min(26, Math.round(4 + width * height * 22))
  for (let tries = 0; tries < 400 && flakes.length < wanted; tries++) {
    const near = rim[Math.floor(r() * n)], deep = .5 + Math.sqrt(r()) * .45
    const x = near.x * deep, y = near.y * deep, size = (.012 + r() * r() * .05) * small
    if (flakes.some(f => Math.hypot(f.x - x, f.y - y) < f.size + size)) continue
    const lean = r() * Math.PI, long = 1 + r() * .7
    const points = 8 + Math.floor(r() * 6)
    const ring = Array.from({ length: points }, (_, k) => {
      const a = (k + (r() - .5) * .7) / points * Math.PI * 2, d = size * (.4 + r() * .6)
      return new T.Vector2(Math.cos(a) * d * long / 1.35, Math.sin(a) * d / long).rotateAround(new T.Vector2(), lean).add(new T.Vector2(x, y))
    })
    if (ring.some(p => !within(p.x, p.y, rim))) continue
    flakes.push({ x, y, size, ring })
    const lift = r() * Math.PI * 2, tone = 1.22 + r() * .34
    const high = (p: T.Vector2) => level(p.x, p.y) + .0007 + .0004 * Math.max(0, ((p.x - x) * Math.cos(lift) + (p.y - y) * Math.sin(lift)) / size)
    const face: number[] = [], sides: number[] = [], tones: number[] = [], light: number[] = []
    for (let k = 0; k < points; k++) {
      const a = ring[k], b = ring[(k + 1) % points]
      face.push(x, y, high(new T.Vector2(x, y)), a.x, a.y, high(a), b.x, b.y, high(b))
      tones.push(tone, tone * .97, tone * .95)
      const za = level(a.x, a.y) + .0004, zb = level(b.x, b.y) + .0004
      sides.push(a.x, a.y, high(a), a.x, a.y, za, b.x, b.y, zb, a.x, a.y, high(a), b.x, b.y, zb, b.x, b.y, high(b))
      // The side that faces up catches the light; the one that faces down is in shade.
      const up = (a.x - b.x) / (a.distanceTo(b) || 1), edge = up > 0 ? tone + up * .35 : tone + up * .6
      for (let v = 0; v < 6; v++) light.push(edge)
      if (up < -.2) {
        const drop = (.0025 + size * .12) * -up, z = level(x, y) + .00045
        shadow.push(a.x, a.y, z, a.x, a.y - drop, z, b.x, b.y - drop, z, a.x, a.y, z, b.x, b.y - drop, z, b.x, b.y, z)
        suv.push(.5, 1, .5, 0, .5, 0, .5, 1, .5, 0, .5, 1)
      }
    }
    add(face, tones, .92)
    add(sides, light, .9)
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
  mesh.add(new T.Mesh(film, new T.MeshStandardMaterial({ map: weathered(seed, tide, width, height), transparent: true, roughness: .95, depthWrite: false })))

  // The shadow lies close round the edge and falls further below it.
  const cast = foot.map((_, i) => {
    const under = Math.max(0, -rise[i]), [x, y] = out(i, widths[i] + (.004 + under * .012) * small, 0)
    return [x, y - under * .012 * small, .0005]
  })
  const start = rim.map((_, i) => out(i, widths[i] * .5, .0005))
  band(start, cast, (ring, i) => {
    shadow.push(...(ring ? cast : start)[i])
    suv.push(.5, 1 - ring)
  })
  mesh.add(new T.Mesh(flat(shadow, suv), edgeShadow()))

  // Hairline cracks run in from the broken edge, forking as they thin.
  const lines: number[] = []
  const inside = (x: number, y: number) => within(x / .97, y / .97, rim) && !flakes.some(f => Math.hypot(f.x - x, f.y - y) < f.size)
  const crack = (x: number, y: number, angle: number, length: number, thick: number) => {
    for (let i = 0; i < 7; i++) {
      angle += (r() - .5) * 1.1
      const nx = x + Math.cos(angle) * length / 7, ny = y + Math.sin(angle) * length / 7
      if (!inside(nx, ny)) break
      const w = thick * (1 - i / 8), ox = -Math.sin(angle) * w, oy = Math.cos(angle) * w
      const z = level(x, y) + .0006, nz = level(nx, ny) + .0006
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
  mesh.userData.rim = rim
  return mesh
}

// What years do to a skin: soot, paint flaked to a grey undercoat, pits, and damp climbing from the floor.
// 'tide' is where the damp stops, from 0 at the top of the skin to 1 at its foot; past 1 the skin is clear of it.
function weathered(seed: number, tide: number, width: number, height: number) {
  // The canvas keeps the skin's own proportions, so grit and pits stay round.
  const w = Math.round(Math.min(512, Math.max(128, width * 440))), h = Math.round(Math.min(640, Math.max(128, height * 440)))
  return canvasMap(w, h, c => {
    const r = random(seed + 5), much = w * h / 82000
    const blot = (x: number, y: number, size: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(' + tone + ')')
      g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 34; i++) blot(r() * w, r() * h, 14 + r() * 62, i % 3 ? '74,56,32,.3' : '226,214,188,.2')
    // The trowel's sweeps: each leaves a faint low ridge, lit above and shaded below. One hand laid them, so
    // they lean much the same way.
    c.lineCap = 'round'
    const hand = r() * Math.PI
    for (let i = 0; i < 9 * much; i++) {
      const x = r() * w, y = r() * h, lean = hand + (r() - .5) * .7, long = 24 + r() * 80, bow = (r() - .5) * 22
      for (const [dy, colour] of [[0, 'rgba(236,226,204,.08)'], [2.5, 'rgba(34,26,16,.11)']] as const) {
        c.strokeStyle = colour
        c.lineWidth = 1.5 + r() * 3
        c.beginPath()
        c.moveTo(x, y + dy)
        c.quadraticCurveTo(x + Math.cos(lean) * long / 2 - Math.sin(lean) * bow, y + Math.sin(lean) * long / 2 + Math.cos(lean) * bow + dy,
          x + Math.cos(lean) * long, y + Math.sin(lean) * long + dy)
        c.stroke()
      }
    }
    // Sand in the render.
    for (let i = 0; i < 5200 * much; i++) {
      c.fillStyle = i % 5 < 3 ? 'rgba(34,26,16,' + (.12 + r() * .3) + ')' : 'rgba(240,232,212,' + (.1 + r() * .24) + ')'
      c.fillRect(r() * w, r() * h, .6 + r() * r() * 2.4, .6 + r() * r() * 2)
    }
    const line = Math.max(0, tide) * h
    if (line < h) {
      const phase = seed % 7
      const edge = (x: number) => line + Math.sin(x / 31 + phase) * 11 + Math.sin(x / 11 + phase * 2) * 4
      // The damp fills everything below its ragged line.
      c.fillStyle = 'rgba(70,50,28,.26)'
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, edge(x) + r() * 7)
      c.lineTo(w, h)
      c.fill()
      for (let i = 0; i < 18; i++) blot(r() * w, line + 20 + r() * (h - line), 16 + r() * 36, '62,44,22,.34')
      // Salt furs the line where the damp dries out, in soft clumps.
      for (let i = 0; i < 420 * w / 256; i++) {
        const x = r() * w
        blot(x, edge(x) - r() * r() * 24 + r() * 4, .8 + r() * r() * r() * 7, '226,220,204,' + (.1 + r() * .3).toFixed(2))
      }
    }
    // Blow holes and old nail holes: uneven, with the light caught on the lower lip.
    for (let i = 0; i < 22 * much; i++) {
      const x = r() * w, y = r() * h, size = .7 + r() * r() * r() * 4, squash = .5 + r() * .5, lean = r() * 3
      for (const [dy, colour] of [[size * .5, 'rgba(236,228,208,.4)'], [0, 'rgba(28,20,12,.8)']] as const) {
        c.fillStyle = colour
        c.beginPath()
        c.ellipse(x, y + dy, size, size * squash, lean, 0, 7)
        c.fill()
      }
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
