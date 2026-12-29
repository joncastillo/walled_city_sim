// A wall lamp over a doorway: bowed opal panes set behind a rusted angle-iron frame that leans out wider at the
// top, a hipped tin cap with a drip lip, a tray with drain holes and a latch for changing the tube, and two iron
// arms back to the wall. Origin at the middle of the shade, facing +Z.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// top and foot are corner radii, as for a four-sided cylinder; the shade is eight tenths as deep as it is wide.
// wall is the distance from the middle of the shade back to the wall.
export type OpalLamp = { top: number, foot: number, high: number, wall: number, seed?: number }

export function opalLampSize({ top, foot, high }: Pick<OpalLamp, 'top' | 'foot' | 'high'>) {
  const wide = top * Math.SQRT1_2, narrow = foot * Math.SQRT1_2
  // lip is the front of the cap's drip edge; crown is the top of the cap.
  return { wide, deep: wide * .8, narrow, shallow: narrow * .8, lip: { y: high / 2 - .007, z: wide * .8 + .0135 }, crown: high / 2 + .03 }
}

// Red holds surface height and green holds roughness. Keep the light and debris behind the glass out of both.
function glassFinish(seed: number) {
  const map = canvasMap(768, 320, c => {
    const r = random(seed + 2)
    for (let pane = 0; pane < 3; pane++) {
      c.save()
      c.translate(pane * 256, 0)
      c.fillStyle = 'rgb(40,82,0)'
      c.fillRect(0, 0, 256, 320)
      // Dust collects on the margins, especially just above the bottom rail.
      for (const [x, y, dx, dy] of [[0, 0, 16, 0], [256, 0, -16, 0], [0, 0, 0, 14], [0, 320, 0, -39]]) {
        const dirt = c.createLinearGradient(x, y, x + dx, y + dy)
        dirt.addColorStop(0, 'rgba(62,205,0,.95)')
        dirt.addColorStop(1, 'rgba(62,205,0,0)')
        c.fillStyle = dirt
        c.fillRect(0, 0, 256, 320)
      }
      // Rain beads leave smoother tracks below the lip.
      for (let i = 0; i < 95; i++) {
        const x = 5 + r() * 246, y = 6 + r() ** 1.6 * 301, radius = .8 + r() ** 3 * 2.3
        if (radius > 2) {
          const track = c.createLinearGradient(x, 0, x, y)
          track.addColorStop(0, 'rgba(40,40,0,0)')
          track.addColorStop(1, 'rgba(40,40,0,.65)')
          c.fillStyle = track
          c.fillRect(x - radius * .6, 0, radius * 1.2, y)
        }
        const bead = c.createRadialGradient(x, y, 0, x, y, radius)
        bead.addColorStop(0, 'rgb(235,29,0)')
        bead.addColorStop(.65, 'rgb(179,35,0)')
        bead.addColorStop(1, 'rgba(40,50,0,0)')
        c.fillStyle = bead
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
      c.restore()
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// One picture holds the three panes that can be seen: left side, front, right side.
function paneMap(seed: number) {
  const W = 512, H = 640
  return canvasMap(W * 3, H, c => {
    const r = random(seed)
    const blot = (x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) => {
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, `rgba(${rgb},${alpha})`)
      g.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (let pane = 0; pane < 3; pane++) {
      const front = pane === 1
      c.save()
      c.translate(pane * W, 0)
      c.beginPath()
      c.rect(0, 0, W, H)
      c.clip()
      // Yellowed opal, cloudy where the sheet is uneven.
      c.fillStyle = front ? '#c4b48c' : '#a89870'
      c.fillRect(0, 0, W, H)
      for (let i = 0; i < 130; i++) blot(r() * W, r() * H, 20 + r() * 70, 20 + r() * 90, i % 2 ? '238,226,188' : '122,100,62', .08 + r() * .08)
      // The tube behind: a soft bar of light with no edge, seen end on from the sides.
      blot(W / 2, H * .43, W * (front ? .62 : .42), H * .42, '255,240,200', front ? .85 : .55)
      blot(W / 2, H * .43, W * (front ? .46 : .16), H * .12, '255,251,232', .9)
      // Its two holders show as faint shadows.
      if (front) for (const x of [.14, .86]) blot(W * x, H * .43, 34, 46, '112,88,48', .38)
      // Rain that got under the cap, running from the top edge and stopping at different heights.
      for (let i = 0; i < 24; i++) {
        let x = r() * W
        const long = 50 + r() ** 2 * H * .7, width = 1.5 + r() * r() * 10, rust = r() < .6
        for (let y = 0; y < long; y += 6) {
          x += (r() - .5) * 2.4
          c.fillStyle = `rgba(${rust ? '132,78,32' : '82,68,42'},${(1 - y / long) * (.16 + r() * .14)})`
          c.fillRect(x, y, width * (1 - y / long * .5), 7)
        }
        blot(x, long, width * .9, width * 1.3, '96,62,28', .35)
      }
      // Silt banked unevenly along the foot and into both corners.
      for (let i = 0; i < 150; i++) {
        const x = i % 3 ? r() * W : i % 2 ? r() * r() * 90 : W - r() * r() * 90
        blot(x, H - r() ** 2 * 70, 8 + r() * 38, 6 + r() * 30, i % 4 ? '82,56,26' : '46,32,16', .18 + r() * .22)
      }
      // Dead flies and moths lying inside, blurred by the thickness of the glass.
      for (let i = 0; i < 38; i++) {
        const x = i % 2 ? r() * W : r() < .5 ? r() * 130 : W - r() * 130, y = H - 12 - r() ** 4 * 100
        const size = 2.5 + r() * r() * 7, turn = r() * 6.3
        blot(x, y, size * 2.2, size * 1.6, '60,40,18', .34)
        c.fillStyle = `rgba(38,24,10,${.4 + r() * .35})`
        c.beginPath()
        c.ellipse(x, y, size, size * .48, turn, 0, 7)
        c.fill()
        // Some still have a wing spread.
        if (r() < .35) {
          c.fillStyle = 'rgba(70,52,30,.3)'
          c.beginPath()
          c.ellipse(x + Math.sin(turn) * size, y - Math.cos(turn) * size, size * 1.2, size * .5, turn + .9, 0, 7)
          c.fill()
        }
      }
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = `rgba(66,48,24,${.06 + r() * .24})`
        c.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5)
      }
      // Grime held in the rebate, the shadow of the iron and the old putty that beds each pane.
      for (const [x0, y0, x1, y1] of [[0, 0, 42, 0], [W, 0, W - 42, 0], [0, 0, 0, 48], [0, H, 0, H - 48]]) {
        const g = c.createLinearGradient(x0, y0, x1, y1)
        g.addColorStop(0, 'rgba(48,34,16,.9)')
        g.addColorStop(.45, 'rgba(78,58,28,.45)')
        g.addColorStop(1, 'rgba(78,58,28,0)')
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
      }
      // The left pane is cracked from the upper corner, the broken edge catching the light.
      if (pane === 0) {
        const path = [[24, 70]]
        for (let i = 1; i < 12; i++) path.push([24 + i * 31 + r() * 18, 70 + i * 34 + r() * 26])
        for (const [shift, tone, width] of [[0, 'rgba(70,52,28,.8)', 2.6], [3, 'rgba(255,250,224,.75)', 1.4]] as const) {
          c.strokeStyle = tone
          c.lineWidth = width
          c.beginPath()
          for (const [i, [x, y]] of path.entries()) c[i ? 'lineTo' : 'moveTo'](x + shift, y)
          c.moveTo(path[4][0] + shift, path[4][1])
          c.lineTo(path[4][0] + 62, path[4][1] - 18)
          c.lineTo(path[4][0] + 104, path[4][1] + 4)
          c.stroke()
        }
      }
      c.restore()
    }
  })
}

// A sheet through four corners (lower left, lower right, upper right, upper left as seen from outside), bellied
// out by 'bow', showing the part of the picture from u0 to u1.
function sheet(corners: T.Vector3[], bow: number, u0 = 0, u1 = 1) {
  const [a, b, c, d] = corners, n = new T.Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize()
  const geometry = new T.PlaneGeometry(1, 1, 10, 12), at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    const p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v).addScaledVector(n, bow * Math.sin(u * Math.PI) * Math.sin(v * Math.PI))
    at.setXYZ(i, p.x, p.y, p.z)
    uv.setX(i, u0 + (u1 - u0) * u)
  }
  geometry.computeVertexNormals()
  return geometry
}

// Fit the glass inside the opening. A sloping fillet of putty joins its edge to the iron.
function glazing([a, b, c, d]: T.Vector3[], normal: T.Vector3) {
  const across = b.clone().sub(a).normalize()
  const rise = d.clone().sub(a)
  const height = rise.addScaledVector(across, -rise.dot(across)).length()
  const inset = (extra: number, depth: number) => {
    const low = (.0093 + extra) / height, high = 1 - (.0113 + extra) / height
    const side = across.clone().multiplyScalar(.0115 + extra)
    return [
      a.clone().lerp(d, low).add(side), b.clone().lerp(c, low).sub(side),
      b.clone().lerp(c, high).sub(side), a.clone().lerp(d, high).add(side),
    ].map(p => p.addScaledVector(normal, depth))
  }
  const rim = inset(0, .0012), glass = inset(.005, -.0025)
  const points: T.Vector3[] = []
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    points.push(rim[i], rim[j], glass[j], rim[i], glass[j], glass[i])
  }
  const bevel = new T.BufferGeometry().setFromPoints(points)
  bevel.computeVertexNormals()
  bevel.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(p => [p.x + p.z, p.y]), 2))
  return { glass, bevel }
}

export function opalLamp({ top, foot, high, wall, seed = 47 }: OpalLamp) {
  const g = new T.Group(), { wide, deep, narrow, shallow, lip, crown } = opalLampSize({ top, foot, high })
  const map = paneMap(seed), finish = glassFinish(seed)
  const opal = new T.MeshStandardMaterial({
    map, color: '#9d978a', emissive: '#ffe6bc', emissiveMap: map, emissiveIntensity: .5,
    roughnessMap: finish, roughness: 1, bumpMap: finish, bumpScale: .0012,
  })
  const putty = new T.MeshStandardMaterial({ color: '#675842', roughness: .88 })
  const iron = aged('#443a2e'), tin = aged('#5b5446')
  const dark = new T.MeshStandardMaterial({ color: '#17120d', roughness: .9 })
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  const add = (geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  const plate = (w: number, h: number, d: number, material: T.Material, x: number, y: number, z: number) =>
    add(trueSize(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * .3), Math.max(w, d), h), material, x, y, z)
  // A flat iron from a to b, lying against the face that looks along n.
  const flat = (a: T.Vector3, b: T.Vector3, n: T.Vector3, width: number, thick: number) => {
    const along = b.clone().sub(a), long = along.length()
    along.normalize()
    const out = n.clone().addScaledVector(along, -n.dot(along)).normalize()
    const m = add(trueSize(new RoundedBoxGeometry(width, long, thick, 1, thick * .3), width, long), iron)
    m.position.copy(a).lerp(b, .5).addScaledVector(out, .0012)
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(along, out), along, out))
    return m
  }
  // The irons and tin show their rust picture at true size, each piece cut from a different part of it.
  const r = random(seed + 1)
  const trueSize = (geometry: T.BufferGeometry, across: number, up: number) => {
    const uv = geometry.attributes.uv, grain: number = iron.userData.grain, du = r(), dv = r()
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across / grain + du, uv.getY(i) * up / grain + dv)
    return geometry
  }
  const stud = new T.SphereGeometry(.004, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)
  const rivet = new T.SphereGeometry(.0045, 8, 6)

  const y0 = -high / 2, y1 = high / 2
  const faces = {
    front: [v(-narrow, y0, shallow), v(narrow, y0, shallow), v(wide, y1, deep), v(-wide, y1, deep)],
    right: [v(narrow, y0, shallow), v(narrow, y0, -shallow), v(wide, y1, -deep), v(wide, y1, deep)],
    left: [v(-narrow, y0, -shallow), v(-narrow, y0, shallow), v(-wide, y1, deep), v(-wide, y1, -deep)],
    back: [v(narrow, y0, -shallow), v(-narrow, y0, -shallow), v(-wide, y1, -deep), v(wide, y1, -deep)],
  }
  for (const [name, corners] of Object.entries(faces)) {
    const [a, b, c, d] = corners
    const n = new T.Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize()
    const pane = ['left', 'front', 'right'].indexOf(name)
    // The back against the wall is plain tin.
    if (pane < 0) add(trueSize(sheet(corners, 0), wide * 2, high), tin)
    else {
      const { glass, bevel } = glazing(corners, n)
      add(sheet(glass, .0035, pane / 3, (pane + 1) / 3), opal)
      add(bevel, putty)
    }
    // The angle iron round the face: uprights stop short of the rails, so no two lie in one plane.
    const inward = (from: T.Vector3, to: T.Vector3, by: number) => from.clone().addScaledVector(to.clone().sub(from).normalize(), by)
    for (const [low, up, other] of [[a, d, b], [b, c, a]]) {
      const shift = other.clone().sub(low).normalize().multiplyScalar(.0055)
      flat(inward(low, up, .009).add(shift), inward(up, low, .011).add(shift), n, .011, .0042)
    }
    flat(a, b, n, .018, .0054)
    flat(d, c, n, .022, .0054)
    // Rivets at the corners and glazing clips half way up each side.
    for (const [p, q] of [[a, b], [b, a], [d, c], [c, d]]) {
      const at = inward(p, q, .012).addScaledVector(n, .0044)
      add(rivet, iron, at.x, at.y, at.z).scale.setScalar(.9)
    }
    if (pane >= 0) for (const [low, up, other] of [[a, d, b], [b, c, a]]) {
      const at = low.clone().lerp(up, .5).addScaledVector(other.clone().sub(low).normalize(), .0055).addScaledVector(n, .0034)
      add(stud, iron, at.x, at.y, at.z).quaternion.setFromUnitVectors(v(0, 0, 1), n)
    }
  }

  // The cap: a turned-down skirt, then a low hipped roof of folded tin with a seam along each hip.
  const x = wide + .012, z = deep + .012, eave = y1 + .009, rx = wide * .55, rz = deep * .55
  plate(x * 2, .016, .003, tin, 0, y1 + .001, z)
  plate(x * 2, .016, .003, tin, 0, y1 + .001, -z)
  for (const s of [-1, 1]) plate(.003, .016, z * 2 - .003, tin, s * x, y1 + .001, 0)
  const under = [[-x, z], [x, z], [x, -z], [-x, -z]], over = [[-rx, rz], [rx, rz], [rx, -rz], [-rx, -rz]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const slope = sheet([v(under[i][0], eave, under[i][1]), v(under[j][0], eave, under[j][1]), v(over[j][0], crown, over[j][1]), v(over[i][0], crown, over[i][1])], 0)
    add(trueSize(slope, (i % 2 ? z : x) * 2, wide * .5), tin)
    rod(g, [under[i][0], eave, under[i][1]], [over[i][0], crown, over[i][1]], .0032, iron, 6)
  }
  add(trueSize(new T.PlaneGeometry(rx * 2, rz * 2), rx * 2, rz * 2).rotateX(-Math.PI / 2), tin, 0, crown, 0)

  // The tray under the shade, two drain holes in it and the hasp that holds it shut.
  const floor = y0 - .003
  plate(narrow * 2 - .002, .005, shallow * 2 - .002, tin, 0, floor, 0)
  for (const s of [-1, 1]) add(new T.CylinderGeometry(.007, .007, .0014, 14), dark, s * narrow * .5, floor - .0032, shallow * .3)
  plate(.026, .022, .004, iron, 0, y0 - .002, shallow + .0075)
  rod(g, [-.016, y0 + .008, shallow + .0105], [.016, y0 + .008, shallow + .0105], .0035, iron, 8)

  // Back to the wall: a plate with two screws and two arms into the back sheet.
  const back = (y: number): number => -(shallow + (deep - shallow) * (y + high / 2) / high)
  plate(.05, high * .7, .005, iron, 0, 0, -wall + .0035)
  for (const y of [-high * .28, high * .28]) {
    const at: XYZ = [0, y, -wall + .006]
    rod(g, at, [0, y, back(y)], .009, iron, 8)
    add(rivet, dark, 0, y + .03 * Math.sign(y), -wall + .0065).scale.setScalar(1.6)
  }
  return g
}
