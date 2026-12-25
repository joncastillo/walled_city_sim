// The two 10/F toilets' doors and the repairs to their walls, over the shared tiled lining (washroom-dress.ts). This
// floor has no light bake and the modelled door glared on it, so the door is built here with the same painted finish
// as the flats' walls: a ledged and braced board door, hung on the west jamb and standing open inward, in a timber
// lining that covers the bare reveal. All of it is inferred. Building coordinates.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { add, bar, block, cord, finish } from './flat-kit'
import { blob, grain, hex, ragged, relief, skin } from './flat-shell'
import { toiletDoor, type toilets } from './plan'

type XYZ = [number, number, number]

// The leaf, and how far above the slab its foot clears the raised wet floor.
const wide = .66, foot = .062, head = 2.03, tall = head - foot, thick = .026
// The green of the frame on the flat's side (tenth-wash.ts, tenth-bunk.ts), faded differently on each door.
const paints = ['#66735c', '#5b6a5e'], lining = '#5d6b58'
const ledges = [.3, 1.04, 1.78]

const iron = () => finish('#3b332a', .55, .6)
const rust = () => finish('#5c3822', .72, .35)

// One picture over the whole leaf, so the wear runs across the boards: brush drag, an older cream coat and bare
// timber where paint has lifted, swelling at the wet foot and the black of hands beside the pull.
const made: T.MeshStandardMaterial[][] = []
function paintwork(i: number) {
  return made[i] ??= [false, true].map(inside => {
    const s = 420, w = Math.round(wide * s), h = Math.round(tall * s), r = random(1001 + i * 7 + (inside ? 3 : 0))
    // u is metres from the hinge edge, up is metres above the slab.
    const X = (u: number) => u * s, Y = (up: number) => h - (up - foot) * s
    const flakes = Array.from({ length: inside ? 34 : 48 }, (_, k) => {
      const u = k % 3 === 0 ? (r() < .5 ? .012 : wide - .012) + (r() - .5) * .03 : r() * wide
      const up = foot + (k % 4 === 0 ? r() * tall : r() ** 2.4 * .8)
      const rx = (.006 + r() ** 3 * .045) * s
      return { path: ragged(r, X(u), Y(up), rx, rx * (.8 + r() * 1.4)), bare: r() < .45 }
    })
    const map = canvasMap(w, h, c => {
      c.fillStyle = paints[i % paints.length]
      c.fillRect(0, 0, w, h)
      for (let k = 0; k < 60; k++) blob(c, r() * w, r() * h, 15 + r() * 70, 30 + r() * 140, r() < .5 ? '#000000' : '#d8d4b8', .04 + r() * .07)
      for (let k = 0; k < 520; k++) {
        c.fillStyle = r() < .5 ? '#0000000f' : '#ffffff0b'
        c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 20 + r() * 110)
      }
      for (const flake of flakes) {
        c.fillStyle = flake.bare ? '#6a4c30' : '#b3a98a'
        c.fill(flake.path)
        c.strokeStyle = '#1c140c80'
        c.lineWidth = 1.2
        c.stroke(flake.path)
        if (!flake.bare) continue
        c.save()
        c.clip(flake.path)
        for (let x = 0; x < w; x += 3 + r() * 5) { c.fillStyle = hex(r() < .6 ? '#2e1c0e' : '#a5855c', .25 + r() * .35); c.fillRect(x, 0, 1 + r(), h) }
        c.restore()
      }
      // Water wicks up the end grain: a dark foot with a broken tide line.
      const soak = c.createLinearGradient(0, h, 0, Y(.42))
      soak.addColorStop(0, '#0e0b06e0'); soak.addColorStop(.35, '#1c170c80'); soak.addColorStop(1, '#1c170c00')
      c.fillStyle = soak
      c.fillRect(0, Y(.42), w, h - Y(.42))
      for (let x = 0; x < w; x += 2) { c.fillStyle = '#2a1c0a66'; c.fillRect(x, Y(.33 + Math.sin(x * .045 + i) * .025 + r() * .012), 2, 2 + r() * 3) }
      // Hands round the pull outside and round the bolt inside.
      const hand = inside ? 1.14 : 1.05
      for (let k = 0; k < 46; k++) blob(c, X(wide - .07 + (r() - .5) * .12), Y(hand + (r() - .5) * .32), 4 + r() * 18, 6 + r() * 24, '#1d130a', .14)
      // Smoke and dust gathered at the head; fly specks and knocks everywhere.
      const smoke = c.createLinearGradient(0, 0, 0, .45 * s)
      smoke.addColorStop(0, '#1f160a90'); smoke.addColorStop(1, '#1f160a00')
      c.fillStyle = smoke
      c.fillRect(0, 0, w, .45 * s)
      for (let k = 0; k < 700; k++) {
        c.fillStyle = hex(r() < .75 ? '#1a1108' : '#c9bf9f', .15 + r() * .45)
        c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * r() * 7)
      }
      grain(c, w, h, .16)
    })
    const bump = relief(w, h, c => {
      for (const flake of flakes) { c.fillStyle = flake.bare ? '#484848' : '#646464'; c.fill(flake.path) }
      const again = random(77 + i)
      for (let x = 0; x < w; x += 2 + again() * 5) { c.fillStyle = hex(again() < .5 ? '#000000' : '#ffffff', .1 + again() * .14); c.fillRect(x, 0, 1 + again() * 1.5, h) }
      grain(c, w, h, .25)
    })
    return skin(map, bump, .58)
  })
}

// Sheet tin nailed over the foot, cut from an old drum: rust along its lower edge and round each nail.
let tinned: T.MeshStandardMaterial | undefined
function tin() {
  if (tinned) return tinned
  const r = random(43)
  const map = canvasMap(256, 96, c => {
    c.fillStyle = '#6d6c64'
    c.fillRect(0, 0, 256, 96)
    for (let k = 0; k < 90; k++) blob(c, r() * 256, 96 - r() ** 2 * 96, 3 + r() * 22, 3 + r() * 14, r() < .7 ? '#6b3514' : '#2a1a0e', .25 + r() * .4)
    for (let x = 8; x < 256; x += 40) blob(c, x, 10, 6, 22, '#5a2a0c', .7)
    for (let k = 0; k < 500; k++) { c.fillStyle = hex(r() < .6 ? '#3a1c08' : '#b9b6a6', .2 + r() * .5); c.fillRect(r() * 256, r() * 96, 1 + r() * 2, 1) }
    grain(c, 256, 96, .2)
  })
  tinned = skin(map, null, .48)
  tinned.metalness = .35
  return tinned
}

// Texture coordinates by position on the leaf, so every board takes its own part of the one picture.
function mapped(shape: T.BufferGeometry) {
  const at = shape.attributes.position, uv = shape.attributes.uv
  for (let k = 0; k < at.count; k++) uv.setXY(k, at.getZ(k) / wide, (at.getY(k) - foot) / tall)
  return shape
}

// The leaf in its own frame: z runs from the hinge edge, y is height above the slab, +x is the face seen through
// the doorway and -x the face that carries the ledges.
function leaf(i: number) {
  const g = new T.Group(), r = random(61 + i), [out, back] = paintwork(i)
  const timber = finish(paints[i % paints.length], .62, 0, 'wood')
  // A tongue behind the joints, so no light shows between the boards.
  add(g, new T.BoxGeometry(.006, tall - .05, wide - .02), finish('#15100a', .95), [0, foot + tall / 2, wide / 2])
  let z = 0
  for (const board of [.172, .151, .186, .151]) {
    // Each board has shrunk, warped and rotted at the foot by its own amount.
    const low = foot + r() * .018, high = head - r() * .004, off = (r() - .5) * .003
    // Two halves, so each side of the leaf takes its own paint and both still join the static batches.
    for (const [side, paint] of [[1, out], [-1, back]] as const)
      add(g, mapped(new T.BoxGeometry(thick / 2, high - low, board - .0035).translate(off + side * thick / 4, (low + high) / 2, z + board / 2)), paint, [0, 0, 0])
    // Cut nails clenched through into the ledges, each with its stain.
    for (const y of ledges) for (const at of [.3, .72]) {
      const where: XYZ = [off + thick / 2, y + (r() - .5) * .025, z + board * at]
      add(g, new T.SphereGeometry(.0055, 8, 5).scale(.45, 1, 1), rust(), where)
      add(g, new T.PlaneGeometry(.006, .02 + r() * .035).rotateY(Math.PI / 2), finish('#3f2a18', .8), [where[0] + .0003, where[1] - .016, where[2]])
    }
    z += board
  }
  const face = -thick / 2
  // Three ledges, and two braces that rise from the hinge side to carry the free edge.
  for (const y of ledges) block(g, [face - .009, y, wide / 2], [.018, .095, wide - .03], timber)
  for (let k = 0; k < 2; k++) {
    const low = ledges[k] + .048, high = ledges[k + 1] - .048, run = wide - .14, rise = high - low
    const brace = block(g, [face - .0075, (low + high) / 2, wide / 2], [.015, .072, Math.hypot(run, rise)], timber)
    brace.rotation.x = -Math.atan2(rise, run)
  }
  // Strap hinges on the top and bottom ledges, their screws standing proud.
  for (const y of [ledges[0], ledges[2]]) {
    block(g, [face - .0205, y, .13], [.004, .03, .25], iron())
    add(g, new T.SphereGeometry(.018, 12, 8).scale(.18, 1, 1), iron(), [face - .022, y, .262])
    for (const at of [.035, .1, .17, .262]) add(g, new T.SphereGeometry(.0046, 8, 5).scale(.6, 1, 1), rust(), [face - .0232, y, at])
  }
  // The barrel bolt on the middle ledge.
  const bolt = ledges[1] + .012, x = face - .028
  block(g, [face - .0205, bolt, wide - .09], [.004, .045, .13], iron())
  bar(g, [x, bolt, wide - .17], [x, bolt, wide - .004], .0065, finish('#77705f', .35, .8))
  for (const at of [wide - .14, wide - .05]) block(g, [face - .025, bolt, at], [.012, .024, .018], iron())
  bar(g, [x, bolt, wide - .095], [x - .022, bolt - .006, wide - .095], .0045, iron())
  // A nail hook over the top ledge with a rag of towel string.
  cord(g, [[face - .018, 1.82, .42], [face - .04, 1.815, .42], [face - .047, 1.84, .42]], .0032, iron())
  cord(g, [[face - .038, 1.817, .42], [face - .045, 1.62, .405], [face - .03, 1.5, .42], [face - .043, 1.63, .436], [face - .038, 1.817, .42]], .0026, finish('#8c8168', .97))
  // Outside: a bent-rod pull on two plates, and the hasp's staple above it.
  const front = thick / 2, grip = wide - .07
  for (const y of [.95, 1.11]) {
    block(g, [front + .0025, y, grip], [.004, .045, .032], iron())
    for (const dy of [-.014, .014]) add(g, new T.SphereGeometry(.0038, 8, 5), rust(), [front + .005, y + dy, grip])
  }
  cord(g, [[front, .95, grip], [front + .032, .965, grip], [front + .038, 1.03, grip], [front + .032, 1.095, grip], [front, 1.11, grip]], .0062, iron())
  block(g, [front + .0025, 1.24, wide - .04], [.004, .04, .058], iron())
  add(g, new T.TorusGeometry(.012, .0028, 6, 14), rust(), [front + .012, 1.24, wide - .035])
  // The tin over the foot, on the splashed face, buckled and nailed along the top.
  const sheet = new T.PlaneGeometry(wide - .035, .2, 22, 6).rotateY(Math.PI / 2), at = sheet.attributes.position
  for (let k = 0; k < at.count; k++) at.setX(k, Math.abs(Math.sin(at.getZ(k) * 29 + i) * Math.sin(at.getY(k) * 31)) * .004)
  sheet.computeVertexNormals()
  add(g, sheet, tin(), [front + .0022, foot + .118, wide / 2])
  for (let k = 0; k < 7; k++) add(g, new T.SphereGeometry(.0048, 8, 5).scale(.55, 1, 1), rust(), [front + .007, foot + .205, .05 + k * .093])
  return g
}

// The lining over the bare reveal, its stops, the casing on the inner face and the iron the door hangs and shuts on.
function frame(g: T.Object3D, mid: number, north: number) {
  const paint = finish(lining, .55, 0, 'wood'), half = toiletDoor / 2, step = .05
  // The wall is 5 cm thick; the lining stands a few millimetres proud of the flat's face and runs under both casings.
  const front = north - .006, back = north + .056
  for (const s of [-1, 1]) {
    block(g, [mid + s * (half - .009), (step + 2.05) / 2, (front + back) / 2], [.018, 2.05 - step, back - front], paint)
    block(g, [mid + s * (half - .023), (step + 2.032) / 2, north + .022], [.012, 2.032 - step, .016], paint)
    block(g, [mid + s * (half + .013), (step + 2.05) / 2, back + .005], [.058, 2.05 - step, .016], paint)
    // Black where the mop slaps the foot of each jamb.
    block(g, [mid + s * (half - .009), step + .055, (front + back) / 2], [.0195, .11, back - front + .001], finish('#2a2418', .5))
  }
  block(g, [mid, 2.041, (front + back) / 2], [toiletDoor - .03, .018, back - front], paint)
  block(g, [mid, 2.08, back + .0055], [toiletDoor + .1, .062, .017], paint)
  // Hinge knuckles on the west jamb, the bolt's keeper on the east.
  for (const y of [ledges[0], ledges[2]]) bar(g, [mid - half + .018, y - .03, back + .012], [mid - half + .018, y + .03, back + .012], .0075, iron())
  block(g, [mid + half - .02, ledges[1] + .012, north + .042], [.008, .05, .024], rust())
}

// The arc the sagging foot has scraped into the floor's film, as far as the pan's step.
let scraped: T.Material | undefined
function scrape(g: T.Object3D, x: number, z: number) {
  scraped ??= new T.MeshStandardMaterial({ color: '#b3aa90', roughness: .9, transparent: true, opacity: .22, depthWrite: false })
  for (const [radius, width] of [[wide - .012, .006], [wide - .045, .003]]) {
    // Ring angles run from +x towards -z once laid flat, so a negative sweep goes south.
    const arc = new T.RingGeometry(radius - width / 2, radius + width / 2, 24, 1, -.6, .58).rotateX(-Math.PI / 2)
    add(g, arc, scraped, [x, .0515, z])
  }
}

// Repairs in the tiled dado. The west wall's tiles are 150 mm; the south wall's share its 1.1 m between seven.
function repairs(g: T.Object3D, t: typeof toilets[number], i: number) {
  const r = random(211 + i * 17), west = t.west + .054, south = t.south - .004, step = .05, high = .15
  // A cell of the tiling as a group facing into the room: along the wall from its start, and courses up.
  const cell = (wall: 'west' | 'south', column: number, row: number) => {
    const c = new T.Group(), long = wall === 'west' ? .15 : 1.1 / 7
    if (wall === 'west') { c.position.set(west, step + (row + .5) * high, t.south - (column + .5) * long); c.rotation.y = Math.PI / 2 }
    else { c.position.set(t.east - .05 - (column + .5) * long, step + (row + .5) * high, south); c.rotation.y = Math.PI }
    g.add(c)
    return { c, long }
  }
  // Odd tiles from another batch, bedded a little proud and out of true.
  const odd = ['#c6bd97', '#94a596', '#d0cdbd']
  for (const [k, [wall, column, row]] of ([['west', 2, 5], ['west', 5, 2], ['south', 0, 4], ['south', 6, 6], ['south', 1, 7]] as const).entries()) {
    if ((k + i) % 4 === 3) continue
    const { c, long } = cell(wall, column, row)
    add(c, new T.PlaneGeometry(long, high), finish('#625a47', .95), [0, 0, .001])
    block(c, [(r() - .5) * .003, (r() - .5) * .003, .0032], [long - .006, high - .006, .0045], finish(odd[(k + i) % odd.length], .24)).rotation.z = (r() - .5) * .035
  }
  // Where a tile has come away: the combed mortar bed, shadowed under the broken glaze round it.
  const { c, long } = cell(i ? 'west' : 'south', i ? 1 : 6, i ? 7 : 3)
  const corners = [[-.5, -.5], [.12, -.47], [.5, -.3], [.46, .5], [-.1, .44], [-.5, .5], [-.43, .05]].map(([u, v]) => new T.Vector2(u * long, v * high))
  const bed = new T.ShapeGeometry(new T.Shape(corners)), at = bed.attributes.position, uv = bed.attributes.uv
  for (let k = 0; k < at.count; k++) uv.setXY(k, at.getX(k) / long + .5, at.getY(k) / high + .5)
  const map = canvasMap(128, 128, d => {
    d.fillStyle = '#716a58'
    d.fillRect(0, 0, 128, 128)
    for (let x = 6; x < 128; x += 15) { d.fillStyle = '#2b261c90'; d.fillRect(x, 0, 5, 128); d.fillStyle = '#b4ab9270'; d.fillRect(x + 5, 0, 2, 128) }
    for (let k = 0; k < 60; k++) blob(d, r() * 128, r() * 128, 3 + r() * 18, 3 + r() * 18, r() < .6 ? '#1c1a10' : '#c4bca4', .3)
    const shade = d.createLinearGradient(0, 0, 0, 30)
    shade.addColorStop(0, '#0c0a06d0'); shade.addColorStop(1, '#0c0a0600')
    d.fillStyle = shade
    d.fillRect(0, 0, 128, 30)
    grain(d, 128, 128, .5)
  })
  add(c, bed, skin(map, null, .95), [0, 0, .0022])
  for (let k = 0; k < corners.length; k++) {
    const a = corners[k], b = corners[(k + 1) % corners.length]
    bar(c, [a.x, a.y, .003], [b.x, b.y, .003], .0014, finish('#d3ceba', .5), 5)
  }
}

export function tenthToilet(parent: T.Object3D, t: typeof toilets[number], floor: number, i: number) {
  const g = new T.Group(), mid = (t.west + t.east) / 2, hinge = mid - toiletDoor / 2 + .034, z = t.north + .072
  g.position.y = floor
  frame(g, mid, t.north)
  const door = leaf(i)
  door.position.set(hinge, 0, z)
  // Swung a little past square, each household's by its own amount.
  door.rotation.y = i ? -.035 : -.07
  g.add(door)
  scrape(g, hinge, z)
  repairs(g, t, i)
  // Lit live, and passed over by the wall paints.
  g.traverse(o => { o.userData.excludeFromBake = o.userData.leaf = true })
  parent.add(g)
}
