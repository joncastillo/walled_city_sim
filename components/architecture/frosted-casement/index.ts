import * as T from 'three'
import { box, rod, wire, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { pebbled } from '../../../materials/pebbled-glass'
import { roomGlow, wallShade } from '../opening-light'

// Old green paint on steel: chipped to grey primer, with rust bleeding from the chips.
function paintedSteel(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#48564a'; c.fillRect(0, 0, 256, 256)
    const bloom = (tone: string, count: number, most: number) => {
      for (let i = 0; i < count; i++) {
        const x = r() * 256, y = r() * 256, R = 3 + r() * most, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, tone); g.addColorStop(1, 'rgba(90,80,50,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
    }
    bloom('rgba(34,40,28,.5)', 60, 34); bloom('rgba(120,132,108,.3)', 40, 24); bloom('rgba(128,66,26,.62)', 46, 17); bloom('rgba(158,166,148,.34)', 34, 15)
    // Ragged chips, mostly rust, a few down to dull primer.
    for (let i = 0; i < 300; i++) {
      const x = r() * 256, y = r() * 256, R = .4 + r() ** 4 * 3
      c.fillStyle = i % 4 ? 'rgba(98,52,24,.8)' : 'rgba(146,146,128,.75)'; c.beginPath()
      for (let k = 0; k < 7; k++) { const a = k * .9, d = R * (.35 + r()); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5) }
      c.fill()
    }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(112,56,20,' + (.15 + r() * .3) + ')'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 8 + r() * 40) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .55, metalness: .15,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
  made.userData.grain = .45
  return made
}

// Old brown packing tape: torn across at both ends, creased, dusty at the edges.
function tapeStrip(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 64, c => {
    c.clearRect(0, 0, 256, 64)
    c.fillStyle = 'rgba(122,92,48,.82)'; c.beginPath()
    for (let y = 4; y <= 60; y += 7) c.lineTo(3 + r() * 12, y)
    for (let y = 60; y >= 4; y -= 7) c.lineTo(253 - r() * 12, y + (r() - .5) * 3)
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 26; i++) {
      const x = r() * 256
      c.strokeStyle = i % 2 ? 'rgba(214,182,122,.4)' : 'rgba(56,38,16,.4)'; c.lineWidth = .6 + r() * 2
      c.beginPath(); c.moveTo(x, r() * 30); c.lineTo(x + (r() - .5) * 26, 34 + r() * 30); c.stroke()
    }
    c.fillStyle = 'rgba(40,30,16,.45)'; c.fillRect(0, 4, 256, 4); c.fillRect(0, 56, 256, 4)
    for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(30,24,14,' + r() * .5 + ')'; c.fillRect(r() * 256, r() * 64, 1 + r(), 1 + r()) }
    c.globalCompositeOperation = 'source-over'
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .34, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 })
}

// Cement cast in place: mottled and sooty in the pits.
function castCement(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#77736a'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 110; i++) {
      const x = r() * 256, y = r() * 256, R = 4 + r() * 30, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(44,40,30,.42)' : 'rgba(176,170,152,.34)'); g.addColorStop(1, 'rgba(100,96,84,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 4 ? 'rgba(38,35,28,.3)' : 'rgba(188,182,166,.26)'; c.beginPath(); c.arc(r() * 256, r() * 256, .4 + r() * r() * 1.4, 0, 7); c.fill() }
  })
  // Extruded faces take their UVs in metres.
  map.repeat.set(1.7, 1.7)
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .95, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .025 })
}

// A length of sill or lintel from x0 to x1, its section given as [z, y] points, with arrises knocked about.
function moulding(o: T.Object3D, x0: number, x1: number, section: [number, number][], material: T.Material) {
  const shape = new T.Shape(section.map(([z, y]) => new T.Vector2(-z, y)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: x1 - x0, steps: 60, bevelEnabled: false })
  geometry.rotateY(Math.PI / 2).translate(x0, 0, 0)
  const at = geometry.attributes.position, back = Math.min(...section.map(([z]) => z))
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    // The same point always moves the same way, so the faces stay closed. Chips only cut inward.
    const wave = .5 + .5 * Math.sin(x * 41 + y * 90) * Math.sin(x * 17 + 2), chip = Math.max(0, Math.sin(x * 23 + z * 50) * Math.sin(x * 57 + y * 31)) ** 6
    if (z > back + .001) at.setXYZ(i, x, y - wave * .0018 - chip * .003, z - wave * .0025 - chip * .007)
  }
  geometry.computeVertexNormals()
  const { uv, normal } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getX(i)) > .7) uv.setXY(i, at.getZ(i), at.getY(i))
    else uv.setXY(i, at.getX(i), at.getY(i) - at.getZ(i))
  }
  const m = new T.Mesh(geometry, material)
  o.add(m)
  return m
}

// The dirty water that has run off the sill: a soaked band under the drip and a rust tail from the drain hole.
function sillRuns(o: T.Object3D, x: number, top: number, w: number, h: number, z: number, seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    // Water finds its own way down rough render: each trail wanders, thins, and leaves its silt in broken patches.
    const run = (at: number, wide: number, long: number, tone: string, strength: number) => {
      let x = at
      for (let y = 0; y < long; y += 3) {
        const left = 1 - y / long
        x += (r() - .5) * 2.2
        c.fillStyle = 'rgba(' + tone + ',' + strength * left * (.45 + r() * .55) + ')'
        c.beginPath(); c.ellipse(x + (r() - .5) * wide * .5, y, Math.max(.5, wide * (.35 + left * .65) * (.6 + r() * .6)), 2.6 + r() * 2, 0, 0, 7); c.fill()
      }
    }
    c.filter = 'blur(1px)'
    for (let i = 0; i < 90; i++) run(14 + r() * 228, .6 + r() * r() * 4, 16 + r() ** 3 * 200, '22,19,11', .12 + r() * .28)
    // The soaked, mouldy line just under the drip.
    for (let i = 0; i < 420; i++) {
      c.fillStyle = 'rgba(24,23,13,' + (.08 + r() * .22) + ')'; c.beginPath()
      c.ellipse(14 + r() * 228, r() * r() * 34, 1 + r() * 4, 1 + r() * 3, 0, 0, 7); c.fill()
    }
    // Heavier at the sill's ends, where the water gathers, and rust from the drain hole.
    run(22, 5, 215, '22,18,10', .5); run(233, 4, 180, '22,18,10', .46)
    run(176, 3.5, 240, '106,52,20', .7); run(180, 1.6, 170, '146,78,30', .65)
    c.filter = 'none'
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .95 }))
  m.position.set(x, top - h / 2, z)
  o.add(m)
}

// A steel casement with pebbled glass: a fixed column of three panes, one leaf swung out to its left and, under
// both, a low light across the whole width, split into a narrow and a wide pane.
// The fixed column is centred on x = 0; the bottom of the frame sits on y = 0.
// Nothing reaches behind z = -.043, so the wall may stand just behind that.
export function frostedCasement(o: T.Object3D, { height = 1.42, open = .62, seed = 9 } = {}) {
  const r = random(seed)
  const steel = paintedSteel(seed + 1)
  const putty = new T.MeshStandardMaterial({ color: '#77725c', roughness: .92, emissive: '#77725c', emissiveIntensity: .03 })
  // Iron fittings gone brown, bright only where hands have rubbed them.
  const brassWorn = new T.MeshStandardMaterial({ map: paintedSteel(seed + 2).map, color: '#c29a68', roughness: .36, metalness: .6, emissive: '#2a1c0c', emissiveIntensity: .25 })
  const cement = castCement(seed + 3)
  // A rolled steel section: a flat flange with a narrower rib standing off it. Rails sit a little prouder than
  // stiles, so no two faces share a plane where they cross.
  const stile = (p: T.Object3D, x: number, low: number, top: number, z = 0) => {
    box(p, [x, (low + top) / 2, z - .004], [.03, top - low, .027], steel)
    box(p, [x, (low + top) / 2, z + .0135], [.011, top - low - .012, .009], steel)
  }
  const rail = (p: T.Object3D, left: number, right: number, y: number, z = .004) => {
    box(p, [(left + right) / 2, y, z - .004], [right - left, .03, .027], steel)
    box(p, [(left + right) / 2, y, z + .0135], [right - left - .034, .011, .009], steel)
  }
  // A pane set in its bead of old putty.
  const pane = (p: T.Object3D, x: number, y: number, w: number, h: number, warm: number, lift: number, silt: number, crack?: [number, number]) => {
    box(p, [x, y, -.01], [w, h, .008], pebbled(r, warm, lift, w, h, crack, silt))
    for (const s of [-1, 1]) {
      rod(p, [x + s * (w / 2 - .004), y - h / 2 + .004, -.004], [x + s * (w / 2 - .004), y + h / 2 - .004, -.004], .0055, putty, 6)
      rod(p, [x - w / 2 + .004, y + s * (h / 2 - .004), -.004], [x + w / 2 - .004, y + s * (h / 2 - .004), -.004], .0055, putty, 6)
    }
  }
  const upper = new T.Group(); upper.position.y = .425; o.add(upper)
  for (const x of [-.15, .15]) stile(upper, x, 0, height - .413)
  for (const y of [.275, .615, height - .425]) rail(upper, -.163, .163, y)
  for (const [low, top, silt] of [[0, .275, .55], [.275, .615, .3], [.615, height - .425, .12]]) pane(upper, 0, (low + top) / 2, .27, top - low - .03, .75, .2, silt, low === .275 ? [.6, .28] : undefined)
  // The lowest lights run the whole width, under both the column and the open leaf. Their frame beds on the sill.
  const foot = new T.Group(); o.add(foot)
  pane(foot, -.09, .245, .47, .35, .4, .17, .7)
  pane(foot, -.425, .245, .15, .35, .15, .09, .4)
  for (const y of [.063, .425]) rail(foot, -.533, .16, y, .006)
  for (const x of [-.335, .155]) stile(foot, x, .047, .42, .002)
  // One jamb from the sill to the head carries the frame the open leaf closes into.
  stile(o, -.515, .047, height + .045)
  // The room behind the leaf, with two security bars.
  rail(o, -.533, .17, height + .036, .002)
  const room = roomGlow(o, .365, height - .39, { x: -.335, y: (height + .43) / 2, z: -.035, seed: seed + 4, tone: [128, 100, 70], lampAt: [.3, .4] }).material
  // A lamp is on somewhere inside, so the opening is dim rather than a black hole.
  room.emissive.set('#ffffff'); room.emissiveMap = room.map; room.emissiveIntensity = .55
  for (const x of [-.472, -.29]) rod(o, [x, .43, -.02], [x, height + .03, -.02], .007, steel, 8)

  const leaf = new T.Group(); leaf.position.set(-.175, .46, .01); leaf.rotation.y = open; o.add(leaf)
  const inner = new T.Group(); inner.position.y = -.46; leaf.add(inner)
  for (const x of [-.34, 0]) stile(inner, x, .44, height + .012)
  for (const y of [.46, .76, 1.08, height - .004]) rail(inner, -.345, .005, y)
  for (const [low, top] of [[.46, .76], [.76, 1.08], [1.08, height - .004]]) pane(inner, -.17, (low + top) / 2, .31, top - low - .028, .2, .11, low < .5 ? .45 : .2)
  // Butt hinges on the hung side and a cockspur handle.
  for (const y of [.58, height - .14]) {
    rod(o, [-.175, y - .045, .032], [-.175, y + .045, .032], .01, steel, 10)
    for (const e of [-.048, .048]) rod(o, [-.175, y + e - .004, .032], [-.175, y + e + .004, .032], .0125, steel, 10)
  }
  rod(inner, [-.325, .9, .02], [-.325, .9, .055], .012, brassWorn, 10)
  wire(inner, [[-.325, .9, .052], [-.322, .87, .062], [-.3, .825, .06]], .007, brassWorn)
  // A point on the leaf, given in the leaf's own frame, seen from the window's.
  const onLeaf = (x: number, y: number, z: number) => new T.Vector3(x, 0, z).applyAxisAngle(new T.Vector3(0, 1, 0), open).add(new T.Vector3(-.175, y, .01))
  // The peg stay: a pierced bar from the leaf's bottom rail to a peg on the frame.
  const arm = onLeaf(-.23, .485, .03), peg = new T.Vector3(-.3, .485, .035)
  const tip = arm.clone().lerp(peg, 1.45)
  rod(o, [arm.x, arm.y, arm.z], [tip.x, tip.y, tip.z], .0045, brassWorn, 8)
  rod(o, [peg.x, .435, .03], [peg.x, .498, .035], .0045, steel, 8)
  rod(o, [arm.x, .465, arm.z], [arm.x, .492, arm.z], .006, steel, 8)
  // A cord from the handle of the open leaf, sagging across the fixed light to an eye on the frame.
  const hook = onLeaf(-.323, .886, .058)
  const twine = new T.MeshStandardMaterial({ color: '#8a7d62', roughness: .96, emissive: '#8a7d62', emissiveIntensity: .03 })
  wire(o, [[hook.x, hook.y, hook.z], [(hook.x + .13) / 2, .6, .12], [.13, .44, .038]], .002, twine)
  rod(o, [.13, .44, .015], [.13, .44, .043], .007, steel, 8)
  // Shade where the frame stands off the wall.
  wallShade(o, .72, height, { x: -.18, y: height / 2 + .02, z: -.042, strength: .55 })
  // The cracked pane is held with two strips of brown tape, one lapped over the other, clear of the glass.
  for (const [x, y, turn, len, z, mark] of [[.03, .93, .68, .17, -.0054, 4], [-.012, .962, -.5, .085, -.0046, 5]] as const) {
    const strip = new T.Mesh(new T.PlaneGeometry(len, .036), tapeStrip(seed + mark))
    strip.position.set(x, y - .425, z); strip.rotation.z = turn
    upper.add(strip)
  }
  // A weathered cement sill, sloped to throw water off a drip lip, and a thin lintel over the head.
  moulding(o, -.548, .183, [[-.04, -.028], [.066, -.028], [.072, -.04], [.096, -.036], [.096, .03], [.088, .037], [.03, .047], [-.04, .047]], cement)
  moulding(o, -.548, .183, [[-.04, height + .053], [.04, height + .053], [.046, height + .06], [.046, height + .085], [-.04, height + .108]], cement)
  sillRuns(o, -.18, -.02, .72, .46, -.038, seed + 5)
  // A slack telephone lead clipped down the right jamb, clear of the sill's end.
  const lead = new T.MeshStandardMaterial({ color: '#4c4a42', roughness: .5, emissive: '#100f0c' })
  wire(o, [[-.2, height + .13, .02], [.02, height + .12, .05], [.198, height - .02, .034], [.196, .98, .026], [.2, .7, .028], [.196, .36, .026], [.201, .02, .03], [.214, -.14, .012]], .0055, lead)
  for (const y of [1.14, .84, .52, .18]) box(o, [.186, y, .012], [.034, .012, .03], steel)
}
