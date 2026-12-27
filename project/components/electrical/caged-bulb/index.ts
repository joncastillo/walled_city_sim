import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { screw } from '../../household/ceiling-fan/fittings'

// A lit pear bulb under a small enamel shade, inside a wire guard. Origin at the middle of the glass.
// `reach` is the length of the bracket back to the wall along +x. Wear, web and moths are inferred.
const turned = (profile: number[][], segments = 40) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), segments)

// Green enamel, chipped to rust at the rim and furred with dust on the crown.
let enamel: T.Texture | undefined
function chipped() {
  return enamel ??= canvasMap(512, 128, c => {
    const r = random(3391)
    c.fillStyle = '#3e5a4c'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < .5 ? 'rgba(20,26,20,.18)' : 'rgba(170,160,130,.16)'
      c.beginPath(); c.arc(r() * 512, r() * 128, 1 + r() ** 2 * 12, 0, 7); c.fill()
    }
    // Dust lies thickest on the flat of the crown (the top of the sheet) and thins down the slope.
    const dust = c.createLinearGradient(0, 0, 0, 92)
    dust.addColorStop(0, 'rgba(146,134,110,.85)'); dust.addColorStop(.45, 'rgba(140,128,104,.4)'); dust.addColorStop(1, 'rgba(140,128,104,0)')
    c.fillStyle = dust; c.fillRect(0, 0, 512, 92)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .7 ? 'rgba(176,166,140,.45)' : 'rgba(30,24,16,.55)'
      c.fillRect(r() * 512, r() ** 2 * 80, 1 + r() * 2, 1 + r())
    }
    // Damp has crept up from the chips at the rim in thin rust runs.
    for (let i = 0; i < 34; i++) {
      const x = r() * 512, h = 8 + r() ** 2 * 44, run = c.createLinearGradient(0, 128 - h, 0, 128)
      run.addColorStop(0, 'rgba(112,58,24,0)'); run.addColorStop(1, 'rgba(112,58,24,.6)')
      c.fillStyle = run; c.fillRect(x, 128 - h, 1 + r() * 3, h)
    }
    // The first row of the sheet is the rim of the shade.
    for (let i = 0; i < 46; i++) {
      const x = r() * 512, y = 128 - r() ** 3 * 22, s = 1 + r() ** 3 * 7
      c.fillStyle = '#c9c3ac'; c.beginPath(); c.ellipse(x, y, s + 1.5, s * .7 + 1.5, 0, 0, 7); c.fill()
      c.fillStyle = r() < .6 ? '#6a3416' : '#241610'; c.beginPath(); c.ellipse(x, y, s, s * .7, 0, 0, 7); c.fill()
    }
  })
}

// White enamel under the shade: browned by the heat over the cap, fly-specked, rusting at the rim.
let lining: T.Texture | undefined
function underside() {
  return lining ??= canvasMap(512, 128, c => {
    const r = random(5107)
    c.fillStyle = '#e6dfc6'; c.fillRect(0, 0, 512, 128)
    const scorch = c.createLinearGradient(0, 0, 0, 70)
    scorch.addColorStop(0, 'rgba(94,56,20,.85)'); scorch.addColorStop(.4, 'rgba(150,104,44,.4)'); scorch.addColorStop(1, 'rgba(150,104,44,0)')
    c.fillStyle = scorch; c.fillRect(0, 0, 512, 70)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(44,30,14,${.25 + r() * .55})`
      c.beginPath(); c.arc(r() * 512, r() * 128, .5 + r() ** 3 * 2.4, 0, 7); c.fill()
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = r() < .5 ? 'rgba(120,62,24,.8)' : 'rgba(58,40,24,.7)'
      c.beginPath(); c.ellipse(r() * 512, 128 - r() ** 3 * 14, 1 + r() * 7, 1 + r() * 4, 0, 0, 7); c.fill()
    }
  })
}

// The lit glass: white-hot round the filament, amber to the neck, smoked and specked by use.
let envelope: T.Texture | undefined
function smoked() {
  return envelope ??= canvasMap(256, 256, c => {
    const r = random(821), heat = c.createLinearGradient(0, 0, 0, 256)
    heat.addColorStop(0, '#8a5524'); heat.addColorStop(.3, '#e89a42'); heat.addColorStop(.55, '#ffd78c')
    heat.addColorStop(.7, '#ffeabc'); heat.addColorStop(1, '#f6b45c')
    c.fillStyle = heat; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(70,40,14,${.15 + r() * .45})`
      c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() ** 3 * 2.6, 0, 7); c.fill()
    }
  })
}

// Thin clear glass: nearly empty seen face on, and dense and darker round the outline where the eye looks along it.
let clear: T.MeshStandardMaterial | undefined
function glazing() {
  if (clear) return clear
  clear = new T.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: smoked(), roughness: .06,
    transparent: true, opacity: .3, depthWrite: false })
  clear.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
      outgoingLight *= 1.0 - .5 * rim;
      diffuseColor.a = mix(diffuseColor.a, .95, rim);
      #include <opaque_fragment>`)
  }
  clear.customProgramCacheKey = () => 'caged-bulb-glass'
  return clear
}

// Painted iron gone to rust in patches.
let rusted: T.Texture | undefined
function rust() {
  return rusted ??= canvasMap(256, 64, c => {
    const r = random(1946)
    c.fillStyle = '#3b352e'; c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = ['rgba(122,66,30,.75)', 'rgba(84,44,22,.8)', 'rgba(20,16,12,.6)', 'rgba(150,138,116,.35)'][Math.floor(r() * 4)]
      c.beginPath(); c.ellipse(r() * 256, r() * 64, 1 + r() ** 2 * 9, 1 + r() ** 2 * 4, 0, 0, 7); c.fill()
    }
  })
}

// An old sheet web: long uneven stays, sagging cross threads, holes and the dust it has caught.
let spun: T.MeshLambertMaterial | undefined, strand: T.MeshLambertMaterial | undefined
function web() {
  return spun ??= new T.MeshLambertMaterial({ color: '#b4ad9c', emissive: '#3c3222', transparent: true, opacity: .7, depthWrite: false, side: T.DoubleSide,
    map: canvasMap(256, 256, c => {
      const r = random(2663), stays = Array.from({ length: 9 }, (_, i) => [i * 32 + (r() - .5) * 34, i * 32 + (r() - .5) * 130])
      // A grey veil of old silk lies in patches behind the threads.
      for (let i = 0; i < 26; i++) {
        const x = r() * 256, y = r() * 256, size = 12 + r() * 40, veil = c.createRadialGradient(x, y, 0, x, y, size)
        veil.addColorStop(0, `rgba(255,255,255,${.08 + r() * .2})`); veil.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = veil; c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      c.strokeStyle = '#fff'; c.lineWidth = 1.2
      for (const [top, foot] of stays) { c.beginPath(); c.moveTo(top, 0); c.quadraticCurveTo((top + foot) / 2 + (r() - .5) * 60, 128, foot, 256); c.stroke() }
      // Broken cross threads and strays at all angles, none of them evenly spaced.
      for (let i = 0; i < 170; i++) {
        const x = r() * 256, y = r() * 256, run = 12 + r() * 60, tilt = (r() - .5) * run * 1.1
        c.lineWidth = .4 + r() * .7
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + run / 2, y + tilt / 2 + 4 + r() * 12, x + run, y + tilt); c.stroke()
      }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(190,178,150,${.3 + r() * .6})`
        c.beginPath(); c.arc(r() * 256, r() * 256, .6 + r() ** 3 * 4, 0, 7); c.fill()
      }
      // Both ends are torn into scallops and the middle has holes, so the sheet never shows a straight cut edge.
      c.globalCompositeOperation = 'destination-out'
      const tear = (x: number, y: number, size: number) => {
        const hole = c.createRadialGradient(x, y, size * .55, x, y, size)
        hole.addColorStop(0, 'rgba(0,0,0,1)'); hole.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = hole; c.beginPath(); c.arc(x, y, size, 0, 7); c.fill()
      }
      for (const x of [0, 256]) for (let y = 0; y <= 256; y += 20) tear(x + (r() - .5) * 20, y + (r() - .5) * 14, 18 + r() * 34)
      for (let i = 0; i < 7; i++) tear(40 + r() * 176, 30 + r() * 196, 8 + r() * 18)
    }) })
}

// A dead moth about 3 cm across, lying along +x with its back to +y: furred body, two pairs of wings, feelers and legs.
let scales: T.MeshStandardMaterial | undefined, husk: T.MeshStandardMaterial | undefined
function moth() {
  scales ??= new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide, map: canvasMap(64, 64, c => {
    const r = random(613)
    c.fillStyle = '#8d7a5c'; c.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = ['#5c4a34', '#b3a182', '#3a2e20', '#9c8a68'][Math.floor(r() * 4)]
      c.fillRect(r() * 64, r() * 64, 1 + r() * 6, 1 + r() * 2)
    }
  }) })
  husk ??= new T.MeshStandardMaterial({ color: '#4a3a28', roughness: .95, map: scales.map })
  const g = new T.Group()
  for (const [x, y, size, long] of [[-.0045, .0022, .0026, 2.3], [.002, .0028, .003, 1.3], [.0065, .0028, .0018, 1]]) {
    const part = new T.Mesh(new T.SphereGeometry(size, 10, 8), husk)
    part.position.set(x, y, 0)
    part.scale.x = long
    g.add(part)
  }
  // Outlines in the wing's own plane: x forward, y out to the side. The torn hind wing differs on each side.
  const fore = [[.005, .001], [.007, .009], [.003, .0165], [-.003, .015], [-.005, .008], [-.001, .001]]
  const hind = [[0, .001], [-.003, .009], [-.008, .0105], [-.012, .006], [-.008, .001]]
  for (const side of [-1, 1]) {
    for (const [outline, y] of [[fore, .0036], [side < 0 ? hind : hind.filter((_, i) => i !== 2), .0024]] as const) {
      const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z * side)))
      const geometry = new T.ShapeGeometry(shape), { uv } = geometry.attributes
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 50, uv.getY(i) * 50)
      const wing = new T.Mesh(geometry.rotateX(Math.PI / 2), scales)
      wing.position.y = y
      wing.rotation.x = -side * .18
      g.add(wing)
    }
    wire(g, [[.007, .003, side * .001], [.012, .0045, side * .004], [.016, .002, side * .0075]], .00025, husk)
    for (const x of [.004, -.001]) wire(g, [[x, .002, side * .002], [x + .001, .003, side * .005], [x + .003, 0, side * .007]], .00025, husk)
  }
  return g
}

// Old paint on the wall plate: rust has crept in from the edges and run down from under the arm and the screws.
let plated: T.Texture | undefined
function platePaint() {
  return plated ??= canvasMap(128, 180, c => {
    const r = random(7321)
    c.fillStyle = '#4a4539'; c.fillRect(0, 0, 128, 180)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(24,20,14,.16)' : 'rgba(150,140,112,.1)'
      c.fillRect(r() * 128, r() * 180, 1 + r() * 2, 1 + r() * 2)
    }
    for (let i = 0; i < 520; i++) {
      // Most specks of rust hug an edge, where the paint breaks first.
      const side = Math.floor(r() * 4), depth = r() ** 3 * 24, along = r()
      const x = side < 2 ? along * 128 : side === 2 ? depth : 128 - depth
      const y = side > 1 ? along * 180 : side === 0 ? depth : 180 - depth
      c.fillStyle = ['rgba(128,66,28,.6)', 'rgba(82,40,18,.7)', 'rgba(40,22,12,.6)'][Math.floor(r() * 3)]
      c.beginPath(); c.arc(x, y, .5 + r() ** 2 * 3, 0, 7); c.fill()
    }
    for (const [x, y, long] of [[64, 76, 90], [54, 76, 52], [77, 76, 66], [25, 156, 22], [103, 27, 48]]) {
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(118,58,22,.8)'); run.addColorStop(1, 'rgba(118,58,22,0)')
      c.fillStyle = run; c.fillRect(x - 2, y, 2 + r() * 3, long)
    }
    // Dust on the top edge.
    c.fillStyle = 'rgba(160,148,120,.55)'; c.fillRect(0, 0, 128, 7)
  })
}

// The wall plate, .085 wide, .12 high and .018 thick, its face toward -x. The bevel is part of those sizes.
function backPlate() {
  const w = .0395, h = .057, r = .011, shape = new T.Shape()
  shape.moveTo(-w + r, -h)
  shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r)
  shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h)
  shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r)
  shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h)
  const geometry = new T.ExtrudeGeometry(shape, { depth: .012, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 6 })
  // Extruded faces are mapped in metres; fit the paint picture once over the plate.
  const { uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / .085 + .5, uv.getY(i) / .12 + .5)
  return geometry.rotateY(-Math.PI / 2)
}

// Height of the shade's outer face at a distance `r` from its axis, following the dish profile.
const DISH = [[.134, .04], [.128, .048], [.105, .062], [.075, .078], [.048, .086], [.03, .088]]
function shadeHeight(r: number) {
  const i = DISH.findIndex(([x]) => x <= r)
  if (i <= 0) return DISH[i < 0 ? DISH.length - 1 : 0][1]
  const [a, u] = DISH[i - 1], [b, v] = DISH[i]
  return v + (u - v) * (r - b) / (a - b)
}

// The sheet slung from the underside of the arm down to the shade, sagging between them.
function slungWeb(armEnd: number) {
  const n = 12, geometry = new T.PlaneGeometry(1, 1, n, n)
  const at = geometry.attributes.position, { uv } = geometry.attributes
  const from = new T.Vector3(), to = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    const s = uv.getX(i), t = 1 - uv.getY(i), r = .055 + s * .07, a = -.55 + s * .9
    from.set(.03 + s * (armEnd - .03), .161, 0)
    to.set(Math.cos(a) * r, shadeHeight(r) + .001, Math.sin(a) * r)
    from.lerp(to, t)
    const slack = Math.sin(Math.PI * t) * Math.sin(Math.PI * (.1 + s * .8))
    at.setXYZ(i, from.x, from.y - slack * .011, from.z + slack * .012)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, web())
}

// The bloom round a lit filament.
let bloom: T.SpriteMaterial | undefined
function halo() {
  return bloom ??= new T.SpriteMaterial({ blending: T.AdditiveBlending, depthWrite: false, transparent: true, map: canvasMap(128, 128, c => {
    const s = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    s.addColorStop(0, 'rgba(255,214,140,.5)'); s.addColorStop(.3, 'rgba(255,184,96,.14)'); s.addColorStop(1, 'rgba(255,170,80,0)')
    c.fillStyle = s; c.fillRect(0, 0, 128, 128)
  }) })
}

export function cagedBulb(reach = .2) {
  const g = new T.Group(), radius = .105
  const iron = new T.MeshStandardMaterial({ map: rust(), roughness: .62, metalness: .6 })
  const brass = new T.MeshStandardMaterial({ color: '#a8874a', roughness: .34, metalness: .85, emissive: '#3a2608' })
  const add = (geometry: T.BufferGeometry, material: T.Material, y = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.y = y
    g.add(mesh)
    return mesh
  }
  // Clear pear glass, warm at the neck. Inside it a glass stem carries two leads and a sagging coiled filament.
  // A smooth curve through the outline, so the glass shows no flats against the light.
  const outline = new T.SplineCurve([[0, -.062], [.016, -.06], [.031, -.053], [.042, -.042], [.048, -.028], [.0495, -.014], [.047, -.002], [.04, .01], [.031, .022], [.025, .032], [.022, .042]].map(([x, y]) => new T.Vector2(x, y)))
  const glass = new T.LatheGeometry(outline.getPoints(48), 48)
  add(glass, glazing()).renderOrder = 1
  add(turned([[0, -.004], [.0022, -.003], [.0028, .012], [.0045, .024], [.0095, .033], [.013, .041]], 16), glazing()).renderOrder = 1
  const hot = new T.MeshBasicMaterial({ color: new T.Color('#ffc46a').multiplyScalar(1.6) })
  const sag = (x: number) => -.027 + (x / .019) ** 2 * .006
  wire(g, Array.from({ length: 81 }, (_, i) => {
    const x = -.019 + i * .000475, a = i * Math.PI / 2
    return [x, sag(x) + Math.sin(a) * .0017, Math.cos(a) * .0017] as [number, number, number]
  }), .00065, hot)
  for (const x of [-.019, .019]) wire(g, [[x, sag(x), 0], [x * .55, -.008, 0], [x * .2, .012, 0], [x * .2, .04, 0]], .00055, '#8a7a5a')
  // Two fine hooks from the tip of the stem hold the middle of the coil up.
  for (const x of [-.006, .006]) wire(g, [[0, -.003, 0], [x * .7, -.012, 0], [x, sag(x) + .0017, 0]], .00025, '#8a7a5a')
  const core = new T.Sprite(halo())
  core.scale.set(.06, .028, 1)
  core.position.y = -.025
  g.add(core)
  const glow = new T.Sprite(halo())
  glow.scale.setScalar(.46)
  glow.position.y = -.015
  g.add(glow)
  // Threaded brass cap, porcelain holder and the cord grip above it.
  add(new T.CylinderGeometry(.023, .023, .02, 24), brass, .05)
  for (const y of [.045, .052, .059]) add(new T.TorusGeometry(.0232, .0022, 6, 28).rotateX(Math.PI / 2), brass, y)
  add(turned([[.03, .058], [.031, .082], [.022, .096], [.012, .104], [0, .106]], 28), new T.MeshStandardMaterial({ color: '#d8cfb4', map: underside(), roughness: .28 }))
  // The shade: a shallow dish with a rolled rim, green outside and white inside.
  const dish = turned(DISH)
  add(dish, new T.MeshStandardMaterial({ map: chipped(), roughness: .32, metalness: .3 }))
  add(dish, new T.MeshStandardMaterial({ map: underside(), roughness: .35, side: T.BackSide, emissive: '#9a7636', emissiveMap: underside(), emissiveIntensity: 1 }), -.0015)
  add(new T.TorusGeometry(.134, .0036, 8, 48).rotateX(Math.PI / 2), iron, .04)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    wire(g, [[c * .034, .069, s * .034], [c * .062, .068, s * .062], [c * .09, .059, s * .09], [c * radius, .043, s * radius], [c * radius * 1.01, .012, s * radius * 1.01], [c * radius * .93, -.038, s * radius * .93], [c * radius * .64, -.083, s * radius * .64], [c * .018, -.104, s * .018]], .003, iron)
  }
  for (const [y, r] of [[.038, radius * 1.01], [-.03, radius * .95], [-.083, radius * .64], [-.104, .019]] as const)
    add(new T.TorusGeometry(r, .0035, 8, 40).rotateX(Math.PI / 2), iron, y)
  // The ribs are welded to a band clamped round the holder, drawn tight by a thumb screw.
  add(turned([[.0315, .063], [.036, .064], [.036, .074], [.0315, .075], [.0315, .063]], 32), iron)
  const pinch = Math.PI * 7 / 8, out = (r: number): [number, number, number] => [Math.cos(pinch) * r, .069, Math.sin(pinch) * r]
  rod(g, out(.035), out(.047), .0028, brass, 10)
  add(new T.CylinderGeometry(.0065, .0065, .0024, 16).rotateZ(Math.PI / 2).rotateY(-pinch), brass, .069).position.set(...out(.048))
  // Conduit arm with its gland, the back plate on two screws.
  wire(g, [[0, .102, 0], [0, .15, 0], [.022, .168, 0], [.07, .17, 0], [reach, .17, 0]], .0105, iron)
  rod(g, [reach - .05, .17, 0], [reach - .012, .17, 0], .018, iron, 14)
  add(backPlate(), new T.MeshStandardMaterial({ map: platePaint(), roughness: .6, metalness: .35 })).position.set(reach + .006, .15, 0)
  for (const [y, z, turn] of [[.108, .026, .5], [.194, -.026, 2.1]])
    screw(g, new T.Vector3(reach - .009, y, z), new T.Vector3(-1, 0, 0), .0065, turn)
  // Hex lock nuts where the arm enters the holder and the wall plate.
  add(new T.CylinderGeometry(.017, .017, .01, 6), iron, .11)
  rod(g, [reach - .024, .17, 0], [reach - .012, .17, 0], .023, iron, 6)
  // Old web between the arm and the shade, and loose threads drooping from the rim to the guard.
  const sheet = slungWeb(Math.min(reach - .06, .19))
  g.add(sheet)
  sheet.userData.excludeFromBake = true
  strand ??= new T.MeshLambertMaterial({ color: '#a49c8a', emissive: '#2c2418', transparent: true, opacity: .75, depthWrite: false })
  const round = (a: number, r: number, y: number) => new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
  for (const [a, drop] of [[2.2, .022], [3.7, .034], [5.3, .018]]) {
    // Each thread ends on one of the eight guard wires.
    const tie = Math.round((a + .45) / (Math.PI / 4)) * Math.PI / 4
    const path = [round(a, .133, .04), round((a + tie) / 2, .122, .038 - drop), round(tie, radius * 1.01, .012)]
    wire(g, path.map(p => p.toArray()), .00035, strand).userData.excludeFromBake = true
  }
  // Moths that came to the light and died there. Most lie where someone looking up can see them: two cling under the
  // shade, one dropped into the bottom of the guard, one hangs in the web, and two lie in the dust on the crown.
  const settle = (at: T.Vector3, normal: T.Vector3Tuple, spin: number, size = 1) => {
    const dead = moth()
    dead.position.copy(at)
    dead.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...normal).normalize())
    dead.rotateY(spin)
    dead.scale.setScalar(size)
    g.add(dead)
  }
  for (const [a, r, spin, size, over] of [[2.7, .084, .4, 1, -1], [5.6, .096, 2.6, .75, -1], [.9, .082, 1.9, .9, 1], [3.9, .1, 5, .7, 1]]) {
    // The slope of the dish gives the way each one lies; under the shade it hangs belly up.
    const lean = (shadeHeight(r - .006) - shadeHeight(r + .006)) / .012
    settle(round(a, r, shadeHeight(r) + (over > 0 ? 0 : -.0022)), [over * Math.cos(a) * lean, over, over * Math.sin(a) * lean], spin, size)
  }
  settle(round(3.4, .044, -.0915), [-Math.cos(3.4) * .43, 1, -Math.sin(3.4) * .43], 1.2)
  // The one in the web sits on a point of the sheet itself.
  settle(new T.Vector3().fromBufferAttribute(sheet.geometry.attributes.position as T.BufferAttribute, 6 * 13 + 5), [-.3, .2, 1], -1.1, .8)
  return g
}
