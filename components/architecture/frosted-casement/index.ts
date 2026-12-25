import * as T from 'three'
import { box, rod, wire, random } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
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
    bloom('rgba(34,40,28,.5)', 60, 34); bloom('rgba(120,132,108,.3)', 40, 24); bloom('rgba(128,66,26,.62)', 46, 17)
    // Ragged chips, mostly rust, a few down to dull primer.
    for (let i = 0; i < 300; i++) {
      const x = r() * 256, y = r() * 256, R = .4 + r() ** 4 * 3
      c.fillStyle = i % 9 ? 'rgba(98,52,24,.8)' : 'rgba(132,134,118,.7)'; c.beginPath()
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

// Pebbled obscure glass. The room behind is painted soft, then each pressed dome shows its own shifted piece of it.
export function pebbled(r: () => number, warm: number, lift: number) {
  const room = document.createElement('canvas'); room.width = room.height = 256
  const b = room.getContext('2d')!
  const sky = b.createLinearGradient(0, 0, 0, 256)
  sky.addColorStop(0, '#2c3a36'); sky.addColorStop(.55, '#54685f'); sky.addColorStop(1, '#27302a')
  b.fillStyle = sky; b.fillRect(0, 0, 256, 256)
  const soft = (x: number, y: number, R: number, tone: string) => {
    const g = b.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, tone); g.addColorStop(1, 'rgba(60,70,60,0)')
    b.fillStyle = g; b.fillRect(x - R, y - R, R * 2, R * 2)
  }
  // A lamp deep in the room, washing hung up to dry and the bars of a window behind it.
  soft(60 + r() * 140, 50 + r() * 100, 90 + r() * 60, 'rgba(236,196,120,' + warm + ')')
  for (let i = 0; i < 3; i++) { const x = r() * 230, y = 40 + r() * 80; b.fillStyle = ['rgba(150,160,170,.45)', 'rgba(122,60,46,.5)', 'rgba(190,184,160,.35)'][i]; b.filter = 'blur(5px)'; b.fillRect(x, y, 24 + r() * 40, 60 + r() * 110); b.filter = 'none' }
  b.filter = 'blur(3px)'; b.fillStyle = 'rgba(12,16,12,.6)'
  b.fillRect(40 + r() * 170, 0, 8, 256)
  b.fillRect(0, 70 + r() * 110, 256, 10); b.filter = 'none'
  const heights = document.createElement('canvas'); heights.width = heights.height = 256
  const h = heights.getContext('2d')!
  h.fillStyle = '#505050'; h.fillRect(0, 0, 256, 256)
  const map = canvasMap(256, 256, c => {
    c.drawImage(room, 0, 0)
    // Obscure glass turns the light behind it milky.
    c.fillStyle = 'rgba(178,190,186,.46)'; c.fillRect(0, 0, 256, 256)
    // Crinkled grain pressed into the glass: small ragged facets of uneven size, each bending its own bit of the room.
    for (let y = 0; y < 262; y += 6.4) for (let x = 0; x < 262; x += 6.4) {
      const cx = x + (r() - .5) * 6, cy = y + (r() - .5) * 6, R = 2.2 + r() * 2.8, turn = r() * 6.3
      c.beginPath()
      for (let k = 0; k < 6; k++) { const a = turn + k * 1.047, d = R * (.65 + r() * .6); c.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) }
      c.closePath()
      const tone = r()
      c.fillStyle = tone < .3 ? 'rgba(30,40,36,.3)' : tone < .72 ? 'rgba(226,234,228,' + (.1 + r() * .3) + ')' : 'rgba(128,142,136,.22)'
      c.fill()
      if (r() < .4) { c.fillStyle = 'rgba(250,252,246,' + (.25 + r() * .45) + ')'; c.fillRect(cx - 1, cy - R * .6, 1 + r(), 1 + r()) }
      const d = h.createRadialGradient(cx, cy, 0, cx, cy, R * 1.3); d.addColorStop(0, 'rgba(244,244,244,' + (.5 + r() * .5) + ')'); d.addColorStop(1, 'rgba(80,80,80,0)'); h.fillStyle = d; h.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6)
    }
    // Soot settles along the bottom and in the corners; rain leaves pale runs.
    const low = c.createLinearGradient(0, 150, 0, 256); low.addColorStop(0, 'rgba(46,36,18,0)'); low.addColorStop(1, 'rgba(46,36,18,.78)'); c.fillStyle = low; c.fillRect(0, 150, 256, 106)
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { const g = c.createRadialGradient(x, y, 0, x, y, 110); g.addColorStop(0, 'rgba(26,22,12,.7)'); g.addColorStop(1, 'rgba(26,22,12,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256) }
    // Black flecks of fly dirt and soot sit in the hollows, and a film of dust greys the middle.
    for (let i = 0; i < 230; i++) { c.fillStyle = 'rgba(14,14,10,' + (.3 + r() * .6) + ')'; c.beginPath(); c.ellipse(r() * 256, r() * r() < .5 ? r() * 256 : 150 + r() * 106, .5 + r() ** 3 * 3, .5 + r() ** 3 * 2.4, r() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 160, len = 30 + r() * 110, g = c.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, 'rgba(196,196,176,0)'); g.addColorStop(1, 'rgba(196,196,176,.24)'); c.fillStyle = g; c.fillRect(x, y, 1 + r() * 2.5, len) }
  })
  const relief = new T.CanvasTexture(heights)
  return new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 1.3, roughness: .2, metalness: .1,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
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
  const m = new T.Mesh(geometry, material)
  o.add(m)
  return m
}

// The dirty water that has run off the sill: a soaked band under the drip and a rust tail from the drain hole.
function sillRuns(o: T.Object3D, x: number, top: number, w: number, h: number, z: number, seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    const run = (at: number, wide: number, long: number, tone: string, strength: number) => {
      const g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, 'rgba(' + tone + ',' + strength + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.beginPath(); c.moveTo(at - wide, 0); c.lineTo(at + wide, 0); c.lineTo(at + wide * .35 + r() * 5, long); c.lineTo(at - wide * .35, long); c.fill()
    }
    c.filter = 'blur(2px)'
    for (let i = 0; i < 46; i++) run(12 + r() * 232, 1 + r() * 6, 30 + r() * r() * 200, '20,17,10', .18 + r() * .3)
    run(20, 9, 230, '22,18,10', .6); run(236, 8, 200, '22,18,10', .55)
    run(176, 5, 250, '104,52,20', .75); run(181, 2, 190, '140,74,28', .7)
    c.filter = 'none'
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .95 }))
  m.position.set(x, top - h / 2, z)
  o.add(m)
}

// A steel casement with pebbled glass: one fixed light of four panes and one leaf swung out to its left.
// The fixed light is centred on x = 0; the bottom of the frame sits on y = 0.
// Nothing reaches behind z = -.043, so the wall may stand just behind that.
export function frostedCasement(o: T.Object3D, { height = 1.42, open = .62, seed = 9 } = {}) {
  const r = random(seed)
  const steel = paintedSteel(seed + 1)
  const putty = new T.MeshStandardMaterial({ color: '#77725c', roughness: .92, emissive: '#77725c', emissiveIntensity: .03 })
  // Iron fittings gone brown, bright only where hands have rubbed them.
  const brassWorn = new T.MeshStandardMaterial({ map: paintedSteel(seed + 2).map, color: '#c29a68', roughness: .36, metalness: .6, emissive: '#2a1c0c', emissiveIntensity: .25 })
  const cement = castCement(seed + 3)
  const glass = (warm: number, lift: number) => pebbled(r, warm, lift)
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
  const pane = (p: T.Object3D, x: number, y: number, w: number, h: number, mat: T.Material) => {
    box(p, [x, y, -.01], [w, h, .008], mat)
    for (const s of [-1, 1]) {
      rod(p, [x + s * (w / 2 - .004), y - h / 2 + .004, -.004], [x + s * (w / 2 - .004), y + h / 2 - .004, -.004], .0055, putty, 6)
      rod(p, [x - w / 2 + .004, y + s * (h / 2 - .004), -.004], [x + w / 2 - .004, y + s * (h / 2 - .004), -.004], .0055, putty, 6)
    }
  }
  const upper = new T.Group(); upper.position.y = .425; o.add(upper)
  for (const x of [-.15, .15]) stile(upper, x, 0, height - .413)
  for (const y of [.275, .615, height - .425]) rail(upper, -.163, .163, y)
  for (const [low, top] of [[0, .275], [.275, .615], [.615, height - .425]]) pane(upper, 0, (low + top) / 2, .27, top - low - .03, glass(.75, .2))
  // The lowest light is wider than the column above it. Its frame beds on the sill.
  const foot = new T.Group(); o.add(foot)
  pane(foot, -.09, .245, .47, .35, glass(.4, .17))
  for (const y of [.063, .425]) rail(foot, -.34, .16, y, .006)
  for (const x of [-.335, .155]) stile(foot, x, .047, .42, .002)
  // The frame the open leaf closes into, and the room behind it with two security bars.
  stile(o, -.515, .405, height + .045)
  rail(o, -.533, -.345, .425, .008)
  rail(o, -.533, .17, height + .036, .002)
  const room = roomGlow(o, .365, height - .39, { x: -.335, y: (height + .43) / 2, z: -.035, seed: seed + 4, tone: [128, 100, 70] }).material
  // A lamp is on somewhere inside, so the opening is dim rather than a black hole.
  room.emissive.set('#ffffff'); room.emissiveMap = room.map; room.emissiveIntensity = .22
  for (const x of [-.42, -.27]) rod(o, [x, .43, -.02], [x, height + .03, -.02], .007, steel, 8)

  const leaf = new T.Group(); leaf.position.set(-.175, .46, .01); leaf.rotation.y = open; o.add(leaf)
  const inner = new T.Group(); inner.position.y = -.46; leaf.add(inner)
  for (const x of [-.34, 0]) stile(inner, x, .44, height + .012)
  for (const y of [.46, .76, 1.08, height - .004]) rail(inner, -.345, .005, y)
  for (const [low, top] of [[.46, .76], [.76, 1.08], [1.08, height - .004]]) pane(inner, -.17, (low + top) / 2, .31, top - low - .028, glass(.2, .11))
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
  wire(o, [[hook.x, hook.y, hook.z], [(hook.x + .13) / 2, .6, .12], [.13, .44, .038]], .0032, brassWorn)
  rod(o, [.13, .44, .015], [.13, .44, .043], .007, steel, 8)
  // Shade where the frame stands off the wall.
  wallShade(o, .72, height, { x: -.18, y: height / 2 + .02, z: -.042, strength: .55 })
  // A pane cracked and held with brown tape.
  const tape = new T.MeshStandardMaterial({ color: '#6e5830', roughness: .35, transparent: true, opacity: .5, depthWrite: false, emissive: '#140e06' })
  for (const [x, y, turn, len] of [[.03, .93, .68, .17], [-.02, .965, -.5, .08]] as const) box(upper, [x, y - .425, -.0045], [len, .034, .001], tape).rotation.z = turn
  // A weathered cement sill, sloped to throw water off a drip lip, and a thin lintel over the head.
  moulding(o, -.548, .183, [[-.04, -.028], [.066, -.028], [.072, -.04], [.096, -.036], [.096, .03], [.088, .037], [.03, .047], [-.04, .047]], cement)
  moulding(o, -.548, .183, [[-.04, height + .053], [.04, height + .053], [.046, height + .06], [.046, height + .085], [-.04, height + .108]], cement)
  sillRuns(o, -.18, -.02, .72, .46, -.038, seed + 5)
  // A slack telephone lead clipped down the right jamb, clear of the sill's end.
  const lead = new T.MeshStandardMaterial({ color: '#4c4a42', roughness: .5, emissive: '#100f0c' })
  wire(o, [[-.2, height + .13, .02], [.02, height + .12, .05], [.198, height - .02, .034], [.196, .98, .026], [.2, .7, .028], [.196, .36, .026], [.201, .02, .03], [.214, -.14, .012]], .0055, lead)
  for (const y of [1.14, .84, .52, .18]) box(o, [.186, y, .012], [.034, .012, .03], steel)
}
