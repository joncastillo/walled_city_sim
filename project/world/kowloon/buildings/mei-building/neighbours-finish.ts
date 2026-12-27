// The street wall of the neighbours' flat on 4 / F, from inside: distemper over a painted dado, the damp, soot and
// knocks of a cooking corner, a cement skirting, a sliding timber window in the shell's opening with a half curtain,
// and a surface-run cable. No photograph or note records this flat's finishes: all of it is inferred.
import * as T from 'three'
import { liftedFlakes } from '../../../../components/architecture/flaked-wall/flakes'
import { skirting } from '../../../../components/architecture/skirting'
import { slidingWindow } from '../../../../components/architecture/sliding-window'
import { suspend } from '../../../../../engine/cloth'
import { asCloth } from '../../../../materials/grain'
import { scan } from '../../../../materials/scans'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// x is the wall's inner face; north and south are the room's ends along z. The window is in world z, with sill and
// head above the floor. stove is the world z of the cooking corner.
export type EastWall = {
  x: number, floor: number, ceiling: number, north: number, south: number
  window: { from: number, to: number, sill: number, head: number }
  stove: number
}

const dadoHigh = 1.12

// The whole wall painted once, u along it from the north end and v up from the floor.
function paintWall(long: number, high: number, window: EastWall['window'], from: number, to: number, stove: number) {
  const px = 420
  return canvasMap(Math.round(long * px), Math.round(high * px), c => {
    const r = random(4471), w = long * px, h = high * px
    const X = (u: number) => u * px, Y = (v: number) => h - v * px
    const soft = (u: number, v: number, a: number, b: number, colour: string, strength: number) => {
      c.save()
      c.translate(X(u), Y(v))
      c.scale(a * px, b * px)
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, `rgba(${colour},${strength})`)
      fade.addColorStop(.6, `rgba(${colour},${strength * .5})`)
      fade.addColorStop(1, `rgba(${colour},0)`)
      c.fillStyle = fade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    const ragged = (u: number, v: number, size: number, fill: string, squash = .7) => {
      c.fillStyle = fill
      c.beginPath()
      for (let i = 0; i < 17; i++) {
        const a = i / 17 * Math.PI * 2, far = size * (.55 + r() * .7)
        c.lineTo(X(u + Math.cos(a) * far), Y(v + Math.sin(a) * far * squash))
      }
      c.fill()
    }
    // Cream distemper yellowed by years of cooking, over green oil paint.
    c.fillStyle = '#c8c0a2'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 240; i++) soft(r() * long, r() * high, .05 + r() * .22, .05 + r() * .18, r() < .5 ? '222,216,188' : '128,112,78', .08 + r() * .14)
    c.fillStyle = '#718b74'
    c.fillRect(0, Y(dadoHigh), w, h)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = r() < .5 ? `rgba(160,178,150,${r() * .12})` : `rgba(22,34,24,${r() * .15})`
      c.fillRect(r() * w, Y(r() * dadoHigh), 1 + r() * r() * 12, 3 + r() * 24)
    }
    // The brush line along the top of the dado wanders.
    c.strokeStyle = '#3c4d3f'
    c.lineWidth = .014 * px
    c.beginPath()
    for (let u = 0; u <= long + .05; u += .07) c.lineTo(X(u), Y(dadoHigh + (r() - .5) * .008))
    c.stroke()
    // Rubbed by chair backs, shoulders and the drawers: older coats showing through the green.
    for (let i = 0; i < 90; i++) {
      const u = r() * long, v = r() < .6 ? .45 + r() * .35 : r() * .3
      ragged(u, v, .004 + r() * r() * .03, r() < .4 ? '#8f9a86' : r() < .6 ? '#b5aa8c' : '#7d735f', .45)
    }
    // Rising damp: a tide mark and salts blooming above the floor.
    for (let u = 0; u < long; u += .06) {
      const top = .1 + .09 * Math.sin(u * 2.7 + 1) ** 2 + r() * .04
      soft(u, 0, .09, top * 1.5, '34,30,18', .5)
      for (let i = 0; i < 5; i++) ragged(u + r() * .06, top + (r() - .5) * .04, .003 + r() * .007, `rgba(214,208,186,${.25 + r() * .45})`)
    }
    // Water gets in at the sill's two corners and under its middle, and runs down.
    for (const [u, size] of [[from + .03, 1], [to - .05, 1.5], [(from + to) / 2 + .12, .7]]) {
      soft(u, window.sill - .08, .11 * size, .2 * size, '76,58,30', .42)
      for (let i = 0; i < 9 * size; i++) {
        const at = u + (r() - .5) * .14, drop = .08 + r() * r() * .55
        const run = c.createLinearGradient(0, Y(window.sill), 0, Y(window.sill - drop))
        run.addColorStop(0, `rgba(72,48,22,${.25 + r() * .35})`)
        run.addColorStop(1, 'rgba(72,48,22,0)')
        c.fillStyle = run
        c.fillRect(X(at), Y(window.sill), 2 + r() * 6, drop * px)
      }
    }
    // Black mould in the cold corners and over the window.
    for (const [u, v, a, b, count] of [[.05, 2.36, .3, .2, 260], [long - .08, 2.3, .34, .28, 420], [to + .06, window.head + .08, .18, .12, 150], [long - .05, .2, .2, .25, 160]]) {
      soft(u, v, a, b, '52,52,36', .3)
      for (let i = 0; i < count; i++) {
        c.fillStyle = `rgba(26,28,18,${.2 + r() * .55})`
        c.beginPath()
        c.arc(X(u + (r() - .5) * r() * a * 2), Y(v + (r() - .5) * r() * b * 2), .6 + r() * r() * 4, 0, 7)
        c.fill()
      }
    }
    // Soot from the burner climbs the pier and gathers over the window; grease spits round the stove.
    soft(stove, window.head + .18, .55, .34, '48,30,10', .66)
    soft(from - .1, 1.55, .25, .75, '60,38,12', .46)
    soft(stove, .95, .5, .4, '92,58,14', .28)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(104,64,14,${.15 + r() * .45})`
      c.beginPath()
      c.arc(X(stove + (r() - .5) * r() * 1.3), Y(.62 + r() * r() * .9), .5 + r() * r() * 3.5, 0, 7)
      c.fill()
    }
    // Fallen coats, the broken edge catching light below and shaded above.
    for (const [u, v, size] of [[from - .14, 1.34, .055], [to + .19, .74, .07], [long - .4, 2.19, .09], [from + .65, .22, .1], [.3, .34, .06]]) {
      const seed = r()
      ragged(u, v + .007, size, 'rgba(45,34,20,.75)')
      ragged(u, v - .005, size * .98, 'rgba(232,224,196,.8)')
      ragged(u, v, size * .9, seed < .5 ? '#8b8270' : '#99917d')
      for (let i = 0; i < 160; i++) {
        c.fillStyle = r() < .5 ? 'rgba(55,45,30,.55)' : 'rgba(205,196,170,.45)'
        c.fillRect(X(u + (r() - .5) * size * 1.2), Y(v + (r() - .5) * size * .8), 1 + r() * 3, 1 + r() * 3)
      }
    }
    // A later cement repair where a pipe or bracket once went through.
    c.fillStyle = '#a39c88'
    c.beginPath()
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, far = .075 * (.9 + r() * .2)
      c.lineTo(X(to + .42 + Math.cos(a) * far), Y(1.5 + Math.sin(a) * far * 1.15))
    }
    c.fill()
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .5 ? 'rgba(80,72,55,.4)' : 'rgba(215,208,188,.35)'
      c.fillRect(X(to + .42 + (r() - .5) * .12), Y(1.5 + (r() - .5) * .14), 1 + r() * 3, 1 + r() * 2)
    }
    // Cracks off the window's corners, where a thin wall settles.
    for (const [u, v, du, dv] of [[from, window.head, -.3, .25], [to, window.head, .42, .3], [to, window.sill, .3, -.36]]) {
      c.strokeStyle = 'rgba(52,40,24,.75)'
      c.lineWidth = 1.6
      c.beginPath()
      let a = u, b = v
      c.moveTo(X(a), Y(b))
      for (let i = 0; i < 14; i++) c.lineTo(X(a += du / 14 + (r() - .5) * .018), Y(b += dv / 14 + (r() - .5) * .018))
      c.stroke()
    }
    // Old tape corners and nail holes left by things since moved.
    for (const [u, v] of [[to + .14, 1.86], [to + .37, 1.86], [to + .14, 1.55]]) {
      c.fillStyle = 'rgba(160,122,58,.55)'
      c.fillRect(X(u), Y(v), .03 * px, .016 * px)
    }
    for (let i = 0; i < 34; i++) {
      const u = r() * long, v = 1.2 + r() * 1.1
      soft(u, v - .012, .008, .022, '90,60,30', .5)
      c.fillStyle = '#2e261a'
      c.fillRect(X(u), Y(v), 3, 3)
    }
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = r() < .4 ? `rgba(240,234,210,${r() * .2})` : `rgba(40,30,16,${r() * .25})`
      c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
    }
  })
}

// A thin cotton half curtain: faded checks, a stitched hem, grease along the foot.
function curtainMap() {
  return canvasMap(256, 512, c => {
    const r = random(83)
    c.fillStyle = '#c9bea0'
    c.fillRect(0, 0, 256, 512)
    c.fillStyle = 'rgba(64,92,112,.34)'
    for (let x = 6; x < 256; x += 34) c.fillRect(x, 0, 12, 512)
    for (let y = 8; y < 512; y += 44) c.fillRect(0, y, 256, 15)
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = r() < .5 ? `rgba(245,238,215,${r() * .25})` : `rgba(70,55,30,${r() * .2})`
      c.fillRect(r() * 256, r() * 512, 1, 1 + r() * 5)
    }
    const foot = c.createLinearGradient(0, 512, 0, 400)
    foot.addColorStop(0, 'rgba(100,72,34,.5)'); foot.addColorStop(1, 'rgba(100,72,34,0)')
    c.fillStyle = foot
    c.fillRect(0, 400, 256, 112)
    c.fillStyle = 'rgba(70,55,35,.5)'
    for (let x = 0; x < 256; x += 8) for (const y of [20, 490]) c.fillRect(x, y, 5, 1.5)
  })
}

export function neighboursEastWall(parent: T.Object3D, wall: EastWall) {
  const { x, floor, ceiling, north, south, window: opening, stove } = wall
  const long = south - north, high = ceiling - floor, from = opening.from - north, to = opening.to - north
  const g = new T.Group()
  g.name = 'neighbours-east-wall'
  parent.add(g)
  const add = (geometry: T.BufferGeometry, material: T.Material, at: [number, number, number], into: T.Object3D = g) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(...at)
    mesh.receiveShadow = true
    into.add(mesh)
    return mesh
  }

  const map = paintWall(long, high, opening, from, to, stove - north)
  // The coordinates are in halves of a metre, so the plaster's grain keeps its size; the painting covers the wall once.
  map.repeat.set(2 / long, 2 / high)
  const grain = scan('plastered_wall').normalMap
  // A little of its own colour lifts it to the baked walls round it, which this live-lit lining cannot sample.
  const coat = (roughness: number) => new T.MeshStandardMaterial({ map, normalMap: grain, normalScale: new T.Vector2(.7, .7), roughness,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .045 })
  const distemper = coat(.93), gloss = coat(.5)
  // One stretch of wall face, u from a to b and v from low to top.
  const panel = (a: number, b: number, low: number, top: number) => {
    for (const [v0, v1, material] of [[low, Math.min(top, dadoHigh), gloss], [Math.max(low, dadoHigh), top, distemper]] as const) {
      if (v1 - v0 < .001) continue
      const face = new T.PlaneGeometry(b - a, v1 - v0), at = face.attributes.position, uv = face.attributes.uv
      for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) + (a + b) / 2) / 2, (at.getY(i) + (v0 + v1) / 2) / 2)
      face.rotateY(-Math.PI / 2)
      add(face, material, [x - .003, floor + (v0 + v1) / 2, north + (a + b) / 2])
    }
  }
  panel(0, from, 0, high)
  panel(to, long, 0, high)
  panel(from, to, 0, opening.sill)
  panel(from, to, opening.head, high)

  // The plaster turns into the opening as far as the window frame.
  const reveal = .022, width = opening.to - opening.from, tall = opening.head - opening.sill, mid = (opening.from + opening.to) / 2
  const cheek = new T.MeshStandardMaterial({ color: '#a39a7c', normalMap: grain, roughness: .9, side: T.DoubleSide })
  for (const [z, turn] of [[opening.from + .002, 0], [opening.to - .002, Math.PI]])
    add(new T.PlaneGeometry(reveal + .003, tall), cheek, [x + reveal / 2 - .0015, floor + opening.sill + tall / 2, z]).rotation.y = turn
  add(new T.PlaneGeometry(reveal + .003, width).rotateX(Math.PI / 2), cheek, [x + reveal / 2 - .0015, floor + opening.head - .002, mid])
  // A cement sill with a rounded nose, black where hands and wet washing have rested.
  const cement = new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color: '#8d877a', roughness: .72 })
  add(new T.BoxGeometry(reveal + .01, .026, width + .05), cement, [x + reveal / 2 - .005, floor + opening.sill - .007, mid])
  add(new T.CylinderGeometry(.013, .013, width + .05, 10).rotateX(Math.PI / 2), cement, [x - .006, floor + opening.sill - .007, mid])

  const sashes = slidingWindow({ width: width - .006, height: tall - .008, open: .38, seed: 44 })
  sashes.position.set(x, floor + opening.sill + .006, mid)
  sashes.rotation.y = -Math.PI / 2
  g.add(sashes)

  // Skirting trowelled along the foot, and paint curling off beside the damp and under the sill.
  const foot = skirting(long, cement, 44, .085)
  foot.position.set(x - .003, floor, (north + south) / 2)
  foot.rotation.y = -Math.PI / 2
  g.add(foot)
  const flakes = new T.Group()
  flakes.position.set(x - .003, floor, north)
  flakes.rotation.y = -Math.PI / 2
  g.add(flakes)
  liftedFlakes(flakes, [[from - .14, 1.34, .07, .05, 7], [to + .19, .74, .09, .06, 8], [to + .05, opening.sill - .2, .06, .14, 5],
    [from + .65, .22, .13, .05, 10], [long - .4, 2.19, .12, .06, 8]], 447)

  // The half curtain on its slack wire, pushed to the end away from the flame.
  const iron = new T.MeshStandardMaterial({ color: '#3b362c', roughness: .5, metalness: .7 })
  const hung = floor + opening.head + .055, start = opening.from - .02, end = opening.to + .03
  const wire = new T.CatmullRomCurve3([start, mid, end].map((z, i) => new T.Vector3(x - .034, hung - (i === 1 ? .012 : 0), z)))
  add(new T.TubeGeometry(wire, 24, .0018, 5), iron, [0, 0, 0])
  for (const z of [start, end]) add(new T.CylinderGeometry(.004, .004, .034, 8).rotateZ(Math.PI / 2), iron, [x - .019, hung, z])
  const cloth = new T.MeshStandardMaterial({ map: curtainMap(), roughness: .95, side: T.DoubleSide })
  asCloth(cloth)
  const wide = .4, drop = .92, fabric = new T.PlaneGeometry(wide, drop, 48, 24), at = fabric.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / wide, down = .5 - at.getY(i) / drop
    // Deep gathers at the wire that open out towards the hem.
    at.setXYZ(i, u * wide * (1 + .12 * down), at.getY(i) - .008 * down * Math.sin(u * 19), Math.sin(u * Math.PI * 14) * (.014 - .004 * down) + .004 * Math.sin(u * 31) * down)
  }
  fabric.computeVertexNormals()
  const curtain = new T.Group()
  curtain.position.set(x - .034, hung - .014 - drop / 2, end - wide / 2 - .045)
  curtain.rotation.y = -Math.PI / 2
  g.add(curtain)
  add(fabric, cloth, [0, 0, 0], curtain)
  suspend(curtain, wide, drop, .035, .006)
  for (let k = 0; k < 6; k++) add(new T.TorusGeometry(.008, .0016, 5, 10), iron, [x - .034, hung - .008, end - .05 - k * wide / 5.6])

  // A cable run on the face in porcelain cleats, over the window and down to a brown socket.
  const black = new T.MeshStandardMaterial({ color: '#211d18', roughness: .6 })
  const china = new T.MeshStandardMaterial({ color: '#cbc4ae', roughness: .28 })
  const bakelite = new T.MeshStandardMaterial({ color: '#3a2115', roughness: .32 })
  const socket = opening.to + .3, top = floor + opening.head + .14
  const run = new T.CurvePath<T.Vector3>(), points = [[north, top + .02], [opening.from, top - .006], [mid, top + .004], [opening.to + .05, top - .012],
    [opening.to + .09, top - .08], [opening.to + .085, floor + 1.2], [opening.to + .1, floor + .62], [socket, floor + .55]]
    .map(([z, y]) => new T.Vector3(x - .009, y, z))
  for (let i = 1; i < points.length; i++) run.add(new T.LineCurve3(points[i - 1], points[i]))
  add(new T.TubeGeometry(run, 220, .0042, 6), black, [0, 0, 0])
  for (const [z, y] of [[north + .3, top + .014], [opening.from + .2, top - .003], [mid + .25, top], [opening.to - .25, top - .006],
    [opening.to + .086, floor + 1.7], [opening.to + .09, floor + 1]])
    add(new T.CylinderGeometry(.01, .013, .016, 10).rotateZ(Math.PI / 2), china, [x - .01, y, z])
  add(new T.BoxGeometry(.028, .085, .085), bakelite, [x - .016, floor + .55, socket + .03])
  for (const [dy, dz] of [[.018, 0], [-.014, -.016], [-.014, .016]])
    add(new T.BoxGeometry(.002, .012, .005), black, [x - .031, floor + .55 + dy, socket + .03 + dz])

  // Lit live: the floor's light bake is matched to the shell by mesh count and must not see these.
  g.traverse(o => { o.userData.excludeFromBake = true })
}
