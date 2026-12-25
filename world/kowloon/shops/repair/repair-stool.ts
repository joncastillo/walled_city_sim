import * as T from 'three'
import { stool } from '../../../../components/props/stool'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'

const height = .52, radius = .165, turn = .5

// The shared stool's cushion, outward from the middle: distance over radius, height against the seat height.
const crown = [[0, -.005], [.35, -.003], [.7, 0], [.95, -.008], [1.01, -.024]]
// Height of the vinyl at a distance from the middle, so that what lies on the seat touches it.
function seatY(out: number) {
  const k = Math.min(out / radius, crown[crown.length - 1][0]), i = Math.max(1, crown.findIndex(([at]) => at >= k))
  const [a, ya] = crown[i - 1], [b, yb] = crown[i]
  return height + T.MathUtils.lerp(ya, yb, T.MathUtils.clamp((k - a) / (b - a), 0, 1))
}

// The repairer's stool before the bench: the shared padded stool, its vinyl split and taped up, the foam
// showing, a folded cloth left on it and the leg that was once mended with a wired splint. Stall frame.
export function repairStool(g: T.Group) {
  const r = random(2741), x = 3.2, z = -4.38
  // Everything is laid out from the middle of the stool's foot.
  const own = new T.Group()
  own.position.set(x, 0, z)
  g.add(own)
  const seat = stool(reclaimed(3), height, radius)
  seat.rotation.y = turn
  own.add(seat)
  piping(own)
  split(own, r)
  tape(own, r)
  duster(own, r)
  legs(own, r)
  floor(own, r)
}

// A sewn welt round the edge of the cushion, the vinyl rubbed through to a paler skin along the front.
function piping(g: T.Group) {
  const at = radius * .985, y = seatY(at) + .0004
  const welt = new T.MeshStandardMaterial({ color: '#6e261c', roughness: .55, envMapIntensity: .25 })
  const worn = new T.MeshStandardMaterial({ color: '#9a6654', roughness: .42, envMapIntensity: .25 })
  const ring = new T.Mesh(new T.TorusGeometry(at, .0026, 6, 72).rotateX(Math.PI / 2), welt)
  ring.position.y = y
  g.add(ring)
  const rubbed = new T.Mesh(new T.TorusGeometry(at, .0029, 6, 24, 1.3).rotateX(Math.PI / 2), worn)
  rubbed.position.y = y
  // Toward the bench, where the repairer gets on and off.
  rubbed.rotation.y = Math.PI / 2 + .9
  g.add(rubbed)
}

// A strip lying on the cushion along a line, its width and lift given at each step from 0 to 1.
function strip(from: [number, number], to: [number, number], steps: number,
  edges: (t: number) => [number, number], lift: number, material: T.Material) {
  const dx = to[0] - from[0], dz = to[1] - from[1], long = Math.hypot(dx, dz), ax = -dz / long, az = dx / long
  const across = 6, points: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, [low, high] = edges(t)
    for (let k = 0; k <= across; k++) {
      const w = T.MathUtils.lerp(low, high, k / across), px = from[0] + dx * t + ax * w, pz = from[1] + dz * t + az * w
      points.push(px, seatY(Math.hypot(px, pz)) + lift, pz)
      uv.push(t, k / across)
      if (i < steps && k < across) {
        const a = i * (across + 1) + k, b = a + across + 1
        index.push(a, a + 1, b, a + 1, b + 1, b)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

// The split runs across the front of the cushion: ragged lips with yellowed foam between.
function split(g: T.Group, r: () => number) {
  const from: [number, number] = [-.085, .045], to: [number, number] = [.022, .052], steps = 16
  const ragged = Array.from({ length: steps + 1 }, () => [(r() - .5) * .006, (r() - .5) * .006])
  const lips = (t: number): [number, number] => {
    const i = Math.round(t * steps), open = Math.sin(t * Math.PI) * .012 + .0008, drift = Math.sin(t * 9) * .003
    return [drift - open + ragged[i][0] * Math.sin(t * Math.PI), drift + open + ragged[i][1] * Math.sin(t * Math.PI)]
  }
  g.add(strip(from, to, steps, lips, .0006, new T.MeshStandardMaterial({ color: '#2a0f09', roughness: 1, side: T.DoubleSide })))
  // The torn lips curl up, pale where the cloth backing shows.
  for (const [side, color, high] of [[0, '#8c4a3a', .0016], [1, '#a9765c', .0026]] as const) {
    const line = Array.from({ length: steps + 1 }, (_, i): XYZ => {
      const t = i / steps, w = lips(t)[side], px = T.MathUtils.lerp(from[0], to[0], t), pz = T.MathUtils.lerp(from[1], to[1], t) + w
      return [px, seatY(Math.hypot(px, pz)) + .0008 + Math.sin(t * Math.PI) * high, pz]
    })
    wire(g, line, .0013, new T.MeshStandardMaterial({ color, roughness: .6 }))
  }
  // Tufts of crumbling foam push up out of the split.
  const foam = ['#a8884a', '#8c6c34'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  for (let i = 0; i < 46; i++) {
    const t = .08 + r() * .84, [low, high] = lips(t)
    const px = T.MathUtils.lerp(from[0], to[0], t), pz = T.MathUtils.lerp(from[1], to[1], t) + T.MathUtils.lerp(low, high, .15 + r() * .7)
    const tuft = new T.Mesh(new T.IcosahedronGeometry(.0018 + r() * Math.sin(t * Math.PI) * .0032, 0), foam[i % 2])
    tuft.position.set(px, seatY(Math.hypot(px, pz)) + .001, pz)
    tuft.scale.y = .55
    tuft.rotation.set(r() * 3, r() * 3, r() * 3)
    g.add(tuft)
  }
}

// Two crossed lengths of parcel tape over an older tear: creased, dirty at the edges, the ends torn off.
function tape(g: T.Group, r: () => number) {
  const map = canvasMap(256, 64, c => {
    c.fillStyle = '#8f7446'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = i % 3 ? 'rgba(222,200,150,.28)' : 'rgba(60,42,18,.34)'
      c.lineWidth = .6 + r() * 1.6
      const px = r() * 256, py = r() * 64
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + (r() - .5) * 34, py + (r() - .5) * 20); c.stroke()
    }
    c.fillStyle = 'rgba(48,32,16,.5)'
    c.fillRect(0, 0, 256, 4)
    c.fillRect(0, 60, 256, 4)
  })
  const gum = new T.MeshStandardMaterial({ map, roughness: .3, side: T.DoubleSide, envMapIntensity: .35 })
  for (const [at, length, lift] of [[.5, .078, .0007], [-.7, .064, .0012]]) {
    const dx = Math.cos(at) * length / 2, dz = -Math.sin(at) * length / 2
    const torn = [(r() - .5) * .006, (r() - .5) * .006]
    g.add(strip([.067 - dx, -.05 - dz], [.067 + dx, -.05 + dz], 12,
      t => [-.012 + (t === 0 ? torn[0] : 0), .012 + (t === 1 ? torn[1] : 0)], lift, gum))
  }
}

// A duster flung down on the back of the seat, rumpled, one corner hanging over the edge.
function duster(g: T.Group, r: () => number) {
  const geo = new T.PlaneGeometry(.15, .14, 28, 28).rotateX(-Math.PI / 2).rotateY(turn), at = geo.attributes.position
  const cos = Math.cos(turn), sin = Math.sin(turn), edge = radius * 1.035
  for (let i = 0; i < at.count; i++) {
    // The cloth's own axes, for folds that follow the weave.
    const u = at.getX(i) * cos - at.getZ(i) * sin, v = at.getX(i) * sin + at.getZ(i) * cos
    const fold = Math.abs(Math.sin(u * 62 + v * 34)) * .008 + Math.abs(Math.sin(v * 80 - u * 25)) * .005
    let px = -.048 + at.getX(i) * (1 - fold * 4), pz = -.082 + at.getZ(i) * (1 - fold * 4), out = Math.hypot(px, pz), y
    if (out <= edge) y = seatY(out) + .0034 + fold * (1 - T.MathUtils.smoothstep(out, radius * .8, edge)) + r() * .0006
    else {
      // What is past the welt falls straight down beside it.
      const over = out - edge, k = (edge + .002 + fold * .5) / out
      px *= k; pz *= k; y = seatY(edge) + .0034 - over * 1.3
    }
    at.setXYZ(i, px, y, pz)
  }
  geo.computeVertexNormals()
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#8c7a4c'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) {
      c.fillStyle = 'rgba(50,40,18,.16)'
      c.fillRect(i, 0, 1, 128)
      c.fillRect(0, i, 128, 1)
    }
    // A woven red stripe inside two edges, and grease from wiping the work.
    c.fillStyle = 'rgba(128,44,30,.7)'
    c.fillRect(10, 0, 5, 128)
    c.fillRect(113, 0, 5, 128)
    for (let i = 0; i < 14; i++) {
      c.fillStyle = `rgba(32,24,14,${.08 + r() * .22})`
      c.beginPath(); c.arc(20 + r() * 88, 20 + r() * 88, 3 + r() * 15, 0, 7); c.fill()
    }
  })
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide })))
}

// The mended leg, the grime on the feet, pegged rails and the one rail the sitter's feet have worn pale.
function legs(g: T.Group, r: () => number) {
  const top = radius * .56, foot = radius * .8, rise = height - .07
  // A point up one leg, found by its corner in the shared stool.
  const leg = (cx: number, cz: number, y: number) => {
    const k = T.MathUtils.lerp(foot, top, y / rise)
    return new T.Vector3(cx * k, y, cz * k).applyAxisAngle(new T.Vector3(0, 1, 0), turn)
  }
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  corners.forEach(([cx, cz], i) => {
    // Black mop grime has soaked up each foot.
    rod(g, leg(cx, cz, .001).toArray(), leg(cx, cz, .022 + r() * .012).toArray(), .0196, '#2b2218', 12)
    // Rail ends are pinned through the legs.
    for (const y of [.13, .18]) {
      const p = leg(cx, cz, y), out = new T.Vector3(p.x, 0, p.z).normalize()
      rod(g, p.clone().addScaledVector(out, .017).toArray(), p.clone().addScaledVector(out, .0205).toArray(), .0045, '#2e2014', 8)
    }
    // The third rail faces the bench.
    if (i === 2) {
      const [nx, nz] = corners[3], a = leg(cx, cz, .18), b = leg(nx, nz, .18)
      const worn = new T.MeshStandardMaterial({ color: '#98774e', roughness: .42, envMapIntensity: .25 })
      rod(g, a.clone().lerp(b, .24).toArray(), a.clone().lerp(b, .72).toArray(), .0124, worn, 12)
    }
  })
  // A splint of wood bound to one front leg with tie wire.
  const splint = (y: number) => leg(-1, 1, y).add(new T.Vector3(0, 0, .022))
  rod(g, splint(.2).toArray(), splint(.36).toArray(), .009, '#8a6a44', 8)
  const tie = new T.MeshStandardMaterial({ color: '#77746a', metalness: .7, roughness: .5 })
  // Each binding is a few uneven turns drawn round both leg and splint.
  for (const from of [.214, .322]) {
    const turns = 4, steps = 14
    wire(g, Array.from({ length: turns * steps + 1 }, (_, i): XYZ => {
      const a = i / steps * Math.PI * 2, y = from + i / (turns * steps) * .022 + (r() - .5) * .0015
      const p = leg(-1, 1, y)
      return [p.x + Math.cos(a) * .022, y, p.z + .0085 + Math.sin(a) * .032]
    }), .0012, tie)
  }
  const end = leg(-1, 1, .342).add(new T.Vector3(.02, 0, .018))
  wire(g, [end.toArray(), [end.x + .02, .33, end.z + .008], [end.x + .016, .31, end.z + .01]], .0013, tie)
}

// Shade where the seat covers the floor, a hard touch under each foot and the offcuts dropped round it.
let shade: T.Material | undefined
function floor(g: T.Group, r: () => number) {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(128, 128, c => {
      const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      fade.addColorStop(0, 'rgba(8,7,5,.5)')
      fade.addColorStop(.55, 'rgba(8,7,5,.3)')
      fade.addColorStop(1, 'rgba(8,7,5,0)')
      c.fillStyle = fade
      c.fillRect(0, 0, 128, 128)
    }) })
  const under = new T.Mesh(new T.PlaneGeometry(.46, .46).rotateX(-Math.PI / 2), shade)
  under.position.y = .0025
  under.userData.contact = true
  g.add(under)
  for (const [cx, cz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const at = new T.Vector3(cx, 0, cz).multiplyScalar(radius * .8).applyAxisAngle(new T.Vector3(0, 1, 0), turn)
    const patch = contactShadow(.085, .085, .0038)
    patch.position.x = at.x
    patch.position.z = at.z
    patch.rotation.z = turn
    g.add(patch)
  }
  // Snipped leads and ends of flex.
  const ends = ['#8e2d22', '#1c1a17', '#a9aca4', '#2c4a5a'].map(color =>
    new T.MeshStandardMaterial({ color, roughness: .45, metalness: color === '#a9aca4' ? .8 : 0 }))
  for (let i = 0; i < 17; i++) {
    const a = r() * Math.PI * 2, out = .08 + r() * .2, long = .012 + r() * .03, way = r() * Math.PI * 2
    const px = Math.cos(a) * out, pz = Math.sin(a) * out, dx = Math.cos(way) * long / 2, dz = Math.sin(way) * long / 2
    wire(g, [[px - dx, .0018, pz - dz], [px + (r() - .5) * .008, .0018, pz + (r() - .5) * .008], [px + dx, .0018, pz + dz]], .0012, ends[i % 4])
  }
}
