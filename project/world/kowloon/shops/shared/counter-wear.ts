import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

// The freezer's body, its paint laid at one true scale: the 1.11 m front takes the whole sheet and each end a
// strip of it, so no chip or scratch is squeezed on the narrow faces.
export function freezerBody(width: number, height: number, depth: number) {
  const geometry = new RoundedBoxGeometry(width, height, depth, 3, .018)
  const at = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv
  // Choose the projection once for each triangle, so the rounded edges do not smear.
  for (let i = 0; i < at.count; i += 3) {
    const end = Math.abs(normal.getX(i) + normal.getX(i + 1) + normal.getX(i + 2)) > 2.1
    for (let j = i; j < i + 3; j++)
      uv.setXY(j, end ? (at.getZ(j) + depth / 2) / width + (at.getX(j) > 0 ? .55 : .12) : at.getX(j) / width + .5, at.getY(j) / height + .5)
  }
  return geometry
}

// The fittings that show the counter was a drinks freezer: lid seam and pulls, lock, motor grille, feet and rust.
export function freezerFittings(g: T.Group) {
  const chrome = new T.MeshStandardMaterial({ color: '#b9bcb4', roughness: .3, metalness: .85, envMapIntensity: .8 })
  const steel = aged('#8b928a'), skirt = aged('#5f6c66'), rubber = '#2a2a26'
  const front = 1.29, back = 1.65, west = 2.735, east = 3.845
  const screw = (x: number, y: number, z: number, out: [number, number, number]) => {
    rod(g, [x, y, z], [x + out[0] * .003, y + out[1] * .003, z + out[2] * .003], .0046, '#77736a', 10)
  }
  // Rubber seal and bright lip under the boards, carried round both ends.
  box(g, [3.29, .775, front - .0036], [1.1, .014, .006], rubber)
  for (const [x, side] of [[west, -1], [east, 1]]) {
    box(g, [x + side * .0026, .775, 1.47], [.006, .014, .34], rubber)
    box(g, [x + side * .0032, .79, 1.47], [.008, .022, .34], chrome)
  }
  // Bend the steel round the shell, leaving room above for the lid seal.
  for (const [x, sx] of [[west + .018, -1], [east - .018, 1]]) {
    for (const [z, sz] of [[front + .018, -1], [back - .018, 1]]) {
      const angle = new T.Mesh(cornerGuard(sx, sz), steel)
      angle.position.set(x, .077, z)
      g.add(angle)
      for (const y of [.097, .43, .75]) screw(x - sx * .008, y, z + sz * .021, [0, 0, sz])
    }
  }
  // Stop the kick plates just short of the returns on the angles.
  function kickPlate(x: number, z: number, length: number, turn: number) {
    const geo = new RoundedBoxGeometry(length, .05, .005, 2, .0015)
    const at = geo.attributes.position, uv = geo.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) + x) / .9, (at.getY(i) + .097) / .9)
    const rail = new T.Mesh(geo, skirt)
    rail.rotation.y = turn
    rail.position.set(x, .097, z)
    g.add(rail)
  }
  kickPlate(3.29, front - .003, 1.04, 0)
  kickPlate(east + .003, 1.47, .29, -Math.PI / 2)
  for (const x of [2.79, 3.03, 3.29, 3.55, 3.79]) screw(x, .097, front - .0058, [0, 0, -1])
  // The defrost drain's brass plug.
  rod(g, [3.735, .175, front + .002], [3.735, .175, front - .012], .016, '#8a6c35', 16)
  box(g, [3.735, .175, front - .0138], [.02, .006, .005], '#6b5228')
  wire(g, [[3.66, .735, front], [3.66, .735, front - .032], [3.78, .735, front - .032], [3.78, .735, front]], .008, chrome)
  for (const x of [3.66, 3.78]) rod(g, [x, .735, front + .001], [x, .735, front - .005], .014, chrome, 14)
  rod(g, [3.56, .72, front], [3.56, .72, front - .016], .018, chrome, 16)
  box(g, [3.56, .72, front - .017], [.004, .018, .002], '#1c1a16')
  // Motor compartment on the end toward the window: a framed panel of pressed louvres, dark behind.
  box(g, [west - .002, .265, 1.47], [.006, .26, .28], '#1b1c18')
  for (const z of [1.33, 1.61]) box(g, [west - .008, .265, z], [.01, .28, .018], steel)
  for (const y of [.135, .395]) box(g, [west - .008, y, 1.47], [.01, .018, .262], steel)
  for (let i = 0; i < 9; i++) box(g, [west - .0085, .161 + i * .026, 1.47], [.013, .004, .264], steel).rotation.z = .75
  for (const z of [1.33, 1.61]) for (const y of [.135, .395]) screw(west - .013, y, z, [-1, 0, 0])
  freezerFeet(g, steel, chrome)
}

// A 2.2 mm folded strip with 16 mm flats for the screws. The inside arc
// clears the 18 mm enamel radius even at the middle of each chord.
function cornerGuard(sx: number, sz: number) {
  const outline = new T.Shape()
  const inner = .0185, outer = .0207
  outline.moveTo(-.016 * sx, -outer * sz)
  for (const radius of [outer, inner]) {
    for (let i = 0; i <= 10; i++) {
      const angle = (radius === outer ? i : 10 - i) * Math.PI / 20
      outline.lineTo(sx * radius * Math.sin(angle), -sz * radius * Math.cos(angle))
    }
    if (radius === outer) {
      outline.lineTo(sx * outer, sz * .016)
      outline.lineTo(sx * inner, sz * .016)
    }
  }
  outline.lineTo(-.016 * sx, -inner * sz)
  const geo = new T.ExtrudeGeometry(outline, { depth: .69, bevelEnabled: false })
  const at = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const along = sx * at.getX(i) + sz * at.getY(i)
    uv.setXY(i, (along + sx * .19 + sz * .32) / .9, at.getZ(i) / .9)
  }
  return geo.rotateX(-Math.PI / 2)
}

const footX = .49, footZ = .14, padRadius = .03
const clearance = .058 // underside of the enamel body, in metres

function freezerFeet(g: T.Group, steel: T.Material, chrome: T.Material) {
  // A rolled rubber edge below the exposed adjuster and a flared pressed socket above it.
  const turned = (profile: number[][], sides: number) =>
    new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
  const pad = turned([
    [0, .001], [.028, .001], [padRadius, .003], [padRadius, .009],
    [.029, .011], [.026, .013], [.016, .013], [.015, .015], [0, .015]
  ], 20)
  const socket = turned([
    [0, .031], [.018, .031], [.022, .034], [.022, .049],
    [.029, .054], [.031, .054], [.031, clearance - .0003], [0, clearance - .0003]
  ], 12)
  // The locknut sits below the socket. Leave the ridges of the adjuster exposed.
  const stud = turned([
    [0, .0152], [.007, .0152],
    ...Array.from({ length: 5 }, (_, i) => [[.008, .016 + i * .0018], [.007, .0168 + i * .0018]]).flat(),
    [0, .024]
  ], 16)
  const nut = new T.CylinderGeometry(.014, .014, .0064, 6)
  const rubber = new T.MeshStandardMaterial({ color: '#302e28', roughness: .87 })
  for (const dx of [-footX, footX]) for (const dz of [-footZ, footZ]) {
    const x = 3.29 + dx, z = 1.47 + dz
    const sole = new T.Mesh(pad, rubber), collar = new T.Mesh(socket, steel)
    sole.position.set(x, 0, z)
    collar.position.copy(sole.position)
    g.add(sole, collar)
    const adjuster = new T.Mesh(stud, chrome), lock = new T.Mesh(nut, steel)
    adjuster.position.copy(sole.position)
    lock.position.set(x, .0275, z)
    lock.rotation.y = dx + dz
    g.add(adjuster, lock)
  }
  contactShade(g)
}

// Approximate how much of the sky the raised cabinet hides along each axis.
// The floor stays visible between the feet. Only the rubber rims get a tight shadow.
function contactShade(g: T.Group) {
  const wide = 1.5, deep = .72
  const cover = (inside: number) => .5 + .5 * inside / Math.sqrt(inside * inside + clearance * clearance)
  const map = canvasMap(512, 256, c => {
    const pixels = c.createImageData(512, 256)
    for (let row = 0; row < pixels.height; row++) {
      const z = Math.abs((row + .5) / pixels.height - .5) * deep
      for (let col = 0; col < pixels.width; col++) {
        const x = Math.abs((col + .5) / pixels.width - .5) * wide
        const body = .76 * cover(.555 - x) * cover(.18 - z)
        const distance = Math.sqrt((x - footX) ** 2 + (z - footZ) ** 2) - padRadius
        // The rolled sole cuts a narrow dark line. Higher up the socket
        // blocks a wider, softer band of grazing light around the pad.
        const rim = 1 - T.MathUtils.smoothstep(distance, -.002, .005)
        const socket = .43 * (1 - T.MathUtils.smoothstep(distance, 0, .045))
        const pad = socket + (1 - socket) * .95 * rim
        const fade = T.MathUtils.smoothstep(Math.min(wide / 2 - x, deep / 2 - z), 0, .06)
        pixels.data[4 * (row * pixels.width + col) + 3] = 255 * fade * (body + (1 - body) * pad)
      }
    }
    c.putImageData(pixels, 0, 0)
  })
  const shade = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  // Above the shop floor at zero, below the soles.
  shade.position.set(3.29, .0005, 1.47)
  shade.userData.contact = true
  shade.userData.excludeFromBake = true
  g.add(shade)
}

// The freezer's own paint: smooth old enamel, chipped to rust where knees, crates and the mop reach it.
let enamel: T.Material | undefined
export function freezerEnamel() {
  if (enamel) return enamel
  const draw = (relief: boolean) => canvasMap(1024, 720, c => {
    const r = random(9137), rust = random(9138)
    c.fillStyle = relief ? '#c8c8c8' : '#98aba4'
    c.fillRect(0, 0, 1024, 720)
    // Uneven fading and the brown film of a shop that burns incense.
    for (let i = 0; i < 90; i++) {
      const x = r() * 1024, y = r() * 720, d = 40 + r() * 160, blot = c.createRadialGradient(x, y, 0, x, y, d)
      blot.addColorStop(0, i % 2 ? 'rgba(226,226,204,.13)' : 'rgba(92,76,44,.13)')
      blot.addColorStop(1, 'rgba(120,120,100,0)')
      if (relief) continue
      c.fillStyle = blot
      c.fillRect(x - d, y - d, d * 2, d * 2)
    }
    // Fine pitting and fly dirt in the old paint.
    for (let i = 0; i < 9000; i++) {
      const x = r() * 1024, y = r() * 720, s = .6 + r() ** 3 * 2.2
      c.fillStyle = relief ? (i % 2 ? '#bcbcbc' : '#d0d0d0') : i % 4 ? 'rgba(66,54,34,.22)' : 'rgba(222,224,208,.25)'
      c.fillRect(x, y, s, s)
    }
    // One flake of paint, its outline broken finely: a thin primer edge, then steel mottled with rust.
    const flake = (x: number, y: number, size: number) => {
      let edge = Array.from({ length: 7 }, (_, i) => [i / 7 * Math.PI * 2, .45 + r() * .9])
      for (const jitter of [.45, .28, .17]) edge = edge.flatMap(([a, far], i) => {
        const [b, next] = edge[(i + 1) % edge.length], turn = i + 1 < edge.length ? b : b + Math.PI * 2
        return [[a, far], [(a + turn) / 2, Math.max(.15, (far + next) / 2 + (r() - .5) * jitter)]]
      })
      const path = (grow: number) => {
        c.beginPath()
        for (const [a, far] of edge) c.lineTo(x + Math.cos(a) * (size * far + grow) * 1.35, y + Math.sin(a) * (size * far + grow))
        c.closePath()
      }
      // Brown creeps under the paint round the break.
      if (!relief) { path(2.5 + size * .25); c.fillStyle = 'rgba(128,84,40,.2)'; c.fill() }
      path(.9); c.fillStyle = relief ? '#b0b0b0' : '#aeb0a0'; c.fill()
      path(0); c.fillStyle = relief ? '#7c7c7c' : '#5c5448'; c.fill()
      c.save(); c.clip()
      for (let i = 0; i < 8 + size * 5 && !relief; i++) {
        c.fillStyle = ['rgba(128,66,26,.75)', 'rgba(74,40,20,.7)', 'rgba(158,96,40,.55)', 'rgba(36,26,18,.6)'][i % 4]
        const d = 1 + rust() * Math.max(1.5, size * .28)
        c.fillRect(x + (rust() - .5) * size * 3, y + (rust() - .5) * size * 2.2, d, d)
      }
      c.restore()
    }
    // Chips come in clusters along the foot and the corners, with small ones strayed around each.
    const cluster = (x: number, y: number, size: number) => {
      flake(x, y, size)
      for (let i = 0; i < 9; i++) flake(x + (r() - .5) * size * 9, y + (r() - .5) * size * 5, .7 + r() ** 2 * size * .35)
    }
    for (let i = 0; i < 24; i++) cluster(r() * 1024, 716 - r() ** 3 * 120, 2.5 + r() ** 2 * 11)
    for (let i = 0; i < 16; i++) cluster(i % 2 ? r() ** 3 * 46 : 1024 - r() ** 3 * 46, r() * 720, 2 + r() ** 3 * 8)
    for (let i = 0; i < 30; i++) flake(r() * 1024, r() * 720, 1 + r() * 2.5)
    if (relief) {
      // Shallow dents where crates have knocked the steel.
      for (let i = 0; i < 9; i++) {
        const x = 60 + r() * 900, y = 300 + r() * 370, d = 18 + r() * 42, dent = c.createRadialGradient(x, y, 0, x, y, d)
        dent.addColorStop(0, 'rgba(40,40,40,.55)')
        dent.addColorStop(1, 'rgba(40,40,40,0)')
        c.fillStyle = dent
        c.fillRect(x - d, y - d, d * 2, d * 2)
      }
      return
    }
    // Rust weeps from the seal under the lid: thin, broken and wandering.
    for (let i = 0; i < 40; i++) {
      let x = r() * 1024, y = 6
      const long = 30 + r() ** 2 * 260, wide = .8 + r() * 3.6
      for (let d = 0; d < long; d += 7, y += 7) {
        x += (r() - .5) * 1.6
        c.fillStyle = `rgba(118,66,30,${.4 * (1 - d / long) * (.55 + r() * .45)})`
        c.fillRect(x, y, wide * (1 - d / long * .6), 7.5)
      }
    }
    // Scuffs from crates, mostly level, at the height they are carried and dragged.
    for (let i = 0; i < 170; i++) {
      const x = r() * 1024, y = 420 + (r() - .5) * (i % 4 ? 180 : 480), long = 6 + r() ** 3 * 90
      c.strokeStyle = i % 3 ? `rgba(52,44,32,${.12 + r() * .24})` : `rgba(232,232,218,${.1 + r() * .25})`
      c.lineWidth = .5 + r() * 1.4
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + long / 2, y + (r() - .5) * 9, x + long, y + (r() - .5) * 16); c.stroke()
    }
    // Hands have rubbed a dull, greasy patch below the handle.
    const grip = c.createRadialGradient(910, 90, 0, 910, 90, 120)
    grip.addColorStop(0, 'rgba(70,54,30,.32)')
    grip.addColorStop(1, 'rgba(70,54,30,0)')
    c.fillStyle = grip
    c.fillRect(790, 0, 234, 210)
    // Mop splash along the foot, with a ragged tide line.
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(62,46,26,${.12 + r() * .25})`
      c.beginPath(); c.arc(r() * 1024, 720 - r() ** 2.2 * 120, .8 + r() * 4, 0, 7); c.fill()
    }
    const splash = c.createLinearGradient(0, 610, 0, 720)
    splash.addColorStop(0, 'rgba(62,46,26,0)')
    splash.addColorStop(1, 'rgba(62,46,26,.55)')
    c.fillStyle = splash
    c.fillRect(0, 610, 1024, 110)
  })
  const map = draw(false), relief = draw(true)
  relief.colorSpace = T.NoColorSpace
  return enamel = new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 1.4, roughness: .42, metalness: .15 })
}

// Three boards nailed side by side make the top: their ends never quite line up, and the gaps hold dirt.
export function plankTop(g: T.Group, wood: T.Material) {
  const tile: number = wood.userData.grain
  for (const [i, [z, west, east]] of [[1.3226, 2.7, 3.88], [1.47, 2.706, 3.874], [1.6174, 2.702, 3.878]].entries()) {
    const long = east - west, deep = .1452
    const geometry = new RoundedBoxGeometry(long, .046, deep, 2, .004)
    const at = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv
    for (let k = 0; k < at.count; k += 3) {
      const facing = (axis: 'getX' | 'getY' | 'getZ') => Math.abs(normal[axis](k) + normal[axis](k + 1) + normal[axis](k + 2))
      const side = facing('getX') > 2.1 ? 'end' : facing('getY') > facing('getZ') ? 'flat' : 'edge'
      for (let v = k; v < k + 3; v++) {
        const [a, b] = side === 'end' ? [at.getZ(v), at.getY(v)] : [at.getX(v), side === 'flat' ? at.getZ(v) : at.getY(v)]
        uv.setXY(v, a / tile + i * .37, b / tile + i * .29)
      }
    }
    const board = new T.Mesh(geometry, wood)
    board.position.set((west + east) / 2, .865, z)
    g.add(board)
    // Two flat nail heads at each end.
    for (const x of [west + .02, east - .02]) for (const dz of [-.04, .04])
      rod(g, [x, .886, z + dz], [x, .8886, z + dz], .0035, '#4a4239', 8)
  }
}

// The wooden top: a zinc strip nailed along the customers' edge, rubbed bright where money changes hands,
// and the rings that wet bottles leave.
export function counterTopWear(g: T.Group) {
  const r = random(3371)
  // Dull zinc, tarnished in blotches, scratched, and rubbed pale where coins and elbows cross it.
  const sheet = canvasMap(1024, 32, c => {
    c.fillStyle = '#83877f'
    c.fillRect(0, 0, 1024, 32)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? 'rgba(52,54,46,.22)' : 'rgba(196,200,188,.2)'
      c.beginPath(); c.ellipse(r() * 1024, r() * 32, 2 + r() * 22, 1 + r() * 7, 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 2 ? 'rgba(226,228,218,.35)' : 'rgba(36,34,28,.35)'
      c.fillRect(r() * 1024, r() * 32, 1 + r() * 14, .7)
    }
    for (const [x, wide] of [[360, 130], [760, 90]]) {
      const worn = c.createRadialGradient(x, 6, 0, x, 6, wide)
      worn.addColorStop(0, 'rgba(214,216,204,.6)')
      worn.addColorStop(1, 'rgba(214,216,204,0)')
      c.fillStyle = worn
      c.fillRect(x - wide, 0, wide * 2, 32)
    }
  })
  const zinc = new T.MeshStandardMaterial({ map: sheet, roughness: .48, metalness: .7 })
  box(g, [3.29, .866, 1.2485], [1.166, .03, .003], zinc)
  for (let i = 0; i < 12; i++) rod(g, [2.73 + i * .102, .866 + (r() - .5) * .008, 1.247], [2.73 + i * .102, .866, 1.245], .0038, '#57524a', 8)
  const rings = canvasMap(512, 192, c => {
    for (let i = 0; i < 11; i++) {
      const x = 30 + r() * 450, y = 24 + r() * 145, start = r() * 6
      c.strokeStyle = `rgba(232,214,180,${.04 + r() * .06})`
      c.lineWidth = 2 + r() * 2.5
      c.beginPath(); c.arc(x, y, 11 + r() * 5, start, start + 3 + r() * 3.2); c.stroke()
    }
    for (let i = 0; i < 240; i++) {
      const x = 256 + (r() - .5) * r() * 500, y = r() * 80
      c.strokeStyle = 'rgba(238,220,186,.18)'
      c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 26, y + (r() - .5) * 8); c.stroke()
    }
  })
  const marks = new T.Mesh(new T.PlaneGeometry(1.14, .41).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: rings, transparent: true, depthWrite: false, roughness: .25, polygonOffset: true, polygonOffsetFactor: -2 }))
  marks.position.set(3.29, .8882, 1.47)
  marks.rotation.y = Math.PI
  g.add(marks)
}
