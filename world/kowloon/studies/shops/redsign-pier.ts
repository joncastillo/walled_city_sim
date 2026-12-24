import { T, box, rod, wire, plaster, canvasMap, random, place } from './kit'
import { sign } from './redsign-panel'

// The dark pier, its fittings and the wall under the painted board on the P28 corner, after
// public/references/study-1.jpg. Sizes are read from the photograph and provisional. The placed shop is at half
// width, so round things hang in holders twice as wide.

const round = (g: T.Object3D, x: number, y = 0, z = 0) => {
  const holder = place(g, new T.Group(), x, y, z)
  holder.scale.x = 2
  return holder
}

// Blue-black rough render with runs, grit and pale chips.
let rough: T.MeshStandardMaterial | undefined
export function pierRender() {
  if (rough) return rough
  const map = canvasMap(256, 1024, c => {
    const r = random(2861)
    c.fillStyle = '#232a2e'
    c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = ['#0c101480', '#44505260', '#14181a70', '#6a5a4a26'][i % 4]
      c.beginPath()
      c.ellipse(r() * 256, r() * 1024, 1 + r() ** 2 * 7, 1 + r() ** 2 * 7, r() * 3, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = r() * 600, long = 140 + r() * 500, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, i % 4 ? '#05080ac0' : '#8a989a40')
      run.addColorStop(1, '#05080a00')
      c.fillStyle = run
      c.fillRect(x, y, 2 + r() * 7, long)
    }
    const damp = c.createLinearGradient(0, 700, 0, 1024)
    damp.addColorStop(0, '#05070800')
    damp.addColorStop(1, '#050708d0')
    c.fillStyle = damp
    c.fillRect(0, 700, 256, 324)
  })
  return rough = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.4, roughness: .72 })
}

// A flat ragged piece of anything, a little thick, lying in the x-y plane with its front towards +z.
function ragged(points: [number, number][], depth: number, material: T.Material) {
  const geometry = new T.ExtrudeGeometry(new T.Shape(points.map(p => new T.Vector2(...p))), { depth, bevelEnabled: false })
  return new T.Mesh(geometry, material)
}

function plinth(g: T.Object3D) {
  const { left, foot } = sign
  const map = canvasMap(512, 256, c => {
    const r = random(2866)
    c.fillStyle = '#121417'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#3a404438' : '#00000060'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 5, 1 + r() * 5)
    }
    // Limewash splashed and dribbled down the dark base.
    for (let i = 0; i < 130; i++) {
      const x = r() * 260, y = 150 + r() ** 2 * 100, s = 1 + r() ** 3 * 5
      c.fillStyle = `rgba(214,208,190,${.25 + r() * .5})`
      c.beginPath()
      c.ellipse(x, y, s, s * (1 + r()), 0, 0, 6.3)
      c.fill()
      if (i % 7 === 0) c.fillRect(x - 1, y, 2, 12 + r() * 60)
    }
  })
  map.repeat.set(1 / 1.46, 1 / .66)
  map.offset.set(-left / 1.46, 0)
  const tile = new T.MeshStandardMaterial({ map, roughness: .3, metalness: .1 })
  // Its top edge stops just under the board.
  place(g, ragged([[-.55, 0], [.91, 0], [.91, .632], [sign.left + .8 * sign.wide, foot + .075 * sign.high - .006],
    [left + .62 * sign.wide, foot + .035 * sign.high - .006], [left + .34 * sign.wide, foot - .002], [-.55, foot - .004]], .012, tile), 0, 0, -.022)
}

// The steel pole stood against the board from the lane floor up into the dark.
function pole(g: T.Object3D) {
  const steel = new T.MeshStandardMaterial({ color: '#1d2124', roughness: .38, metalness: .7 })
  const rust = new T.MeshStandardMaterial({ color: '#4a3826', roughness: .75, metalness: .3 })
  const p = round(g, .11)
  rod(p, [0, 0, .05], [0, 2.66, .05], .018, steel, 14)
  for (const y of [.13, 1.93]) rod(p, [0, y, .05], [0, y + .045, .05], .024, rust, 14)
  for (const y of [.42, 1.3, 2.2]) {
    rod(p, [0, y, .05], [0, y + .022, .05], .022, steel, 12)
    box(p, [0, y + .011, .019], [.05, .016, .03], rust)
  }
  // The foot plate, its bolts and the chips knocked off the step beside it.
  box(p, [0, .006, .05], [.085, .012, .075], rust)
  for (const x of [-.03, .03]) rod(p, [x, .012, .07], [x, .022, .07], .006, steel, 6)
  const r = random(2871)
  for (let i = 0; i < 14; i++) box(p, [(r() - .5) * .2, .004, .1 + r() * .06], [.008 + r() * .02, .006, .006 + r() * .014], '#8a8272').rotation.y = r() * 3
  // A porcelain insulator on a bracket near the top, catching what light there is.
  const porcelain = new T.MeshStandardMaterial({ color: '#d8d8cc', roughness: .2, emissive: '#6a747a', emissiveIntensity: .35 })
  box(p, [-.04, 2.46, .05], [.05, .008, .012], steel)
  rod(p, [-.06, 2.462, .05], [-.06, 2.5, .05], .017, porcelain, 12)
  rod(p, [-.06, 2.475, .05], [-.06, 2.483, .05], .023, porcelain, 12)
}

// Switch, hanging strip, batten, vent and the loose cables over the board.
function fittings(g: T.Object3D) {
  const black = new T.MeshStandardMaterial({ color: '#0e0c0b', roughness: .35, metalness: .2 })
  const wood = new T.MeshStandardMaterial({ color: '#0d0a09', roughness: .7 })
  const zinc = new T.MeshStandardMaterial({ color: '#8a949a', roughness: .42, metalness: .65 })
  const knob = round(g, .235, 1.67, -.01)
  for (const [radius, from, to] of [[.045, 0, .018], [.03, .018, .032], [.009, .032, .044]]) rod(knob, [0, 0, from], [0, 0, to], radius, black, 18)
  // A dark board hung in front of the right of the sign, ending in a ragged point.
  place(g, ragged([[-.095, 0], [-.1, -.42], [-.05, -.47], [-.01, -.53], [.04, -.45], [.096, -.46], [.092, 0]], .016, wood), .52, 1.93, .004)
  for (const x of [.46, .58]) rod(g, [x, 1.9, .02], [x, 1.9, .028], .008, zinc, 8)
  // The batten along the head of the board.
  box(g, [(sign.left + .17) / 2, 1.938, -.006], [.17 - sign.left, .03, .03], wood)
  // A strip of perforated sheet above it and a bright bracket to the right.
  const holes = canvasMap(64, 224, c => {
    c.fillStyle = '#9aa4a4'
    c.fillRect(0, 0, 64, 224)
    c.fillStyle = '#0c0e10'
    for (let y = 6; y < 224; y += 14) for (let x = 6; x < 64; x += 13) c.fillRect(x, y, 7, 8)
  })
  place(g, new T.Mesh(new T.BoxGeometry(.09, .3, .008), new T.MeshStandardMaterial({ map: holes, roughness: .45, metalness: .5 })), .03, 2.15, -.012)
  box(g, [.33, 1.95, -.006], [.13, .014, .024], zinc)
  box(g, [.39, 1.93, -.009], [.012, .05, .016], zinc)
  // Black cables off the ledge, sagging down over the head of the board.
  wire(g, [[-.62, 2.2, .02], [-.4, 1.93, .035], [-.2, 1.99, .03], [-.04, 1.88, .03], [.04, 2.06, .02]], .009, '#0d0c0b')
  wire(g, [[-.56, 2.3, .03], [-.3, 2.02, .04], [.0, 1.95, .02], [.2, 1.99, .03], [.5, 2.1, .02]], .007, '#14120f')
  wire(g, [[.19, 2.3, .012], [.17, 1.96, .03], [.22, 1.82, .016], [.235, 1.715, .02]], .006, '#0d0c0b')
  // The round fitting beside 士多: a dark recessed disc in a rubbed ring.
  const disc = round(g, -.235, .585, -.01)
  rod(disc, [0, 0, 0], [0, 0, .008], .05, zinc, 22)
  rod(disc, [0, 0, .008], [0, 0, .013], .04, black, 22)
  rod(disc, [.012, -.008, .013], [.012, -.008, .018], .008, zinc, 8)
}

// The pier's lane side: a broken edge of render, the post at the stair corner and what hangs on it.
function corner(g: T.Object3D) {
  const pale = plaster('#77726a', 2862, 1.6), timber = new T.MeshStandardMaterial({ color: '#0f0d0c', roughness: .65 })
  const iron = new T.MeshStandardMaterial({ color: '#7a7a70', roughness: .4, metalness: .7 })
  // The lip where the render has come away: a thin wavy line of its pale backing.
  const r = random(2863), left: [number, number][] = [], right: [number, number][] = []
  for (let i = 0; i <= 14; i++) {
    const y = .95 + i * .045, x = -.73 + Math.sin(i * .9) * .025 + (r() - .5) * .03
    left.push([x, y])
    right.unshift([x + .008 + r() * .022 * Math.sin(i / 14 * 3.14), y])
  }
  place(g, ragged([...left, ...right], .006, pale), 0, 0, -.008)
  // The black post at the corner, its foot split away.
  place(g, ragged([[-.08, 2.68], [-.08, 1.56], [-.055, 1.42], [-.02, 1.52], [.01, 1.38], [.045, 1.5], [.08, 1.45], [.08, 2.68]], .05, timber), -.87, 0, -.018)
  wire(g, [[-.89, 1.47, .0], [-.9, 1.3, .01], [-.88, 1.14, -.004]], .012, '#0c0b0a')
  box(g, [-.85, 2.02, .035], [.012, .07, .006], '#d8d6ca')
  // A wire loop on a nail.
  const loop = new T.Mesh(new T.TorusGeometry(.026, .0035, 6, 18), iron)
  place(round(g, -.7), loop, 0, 2.28, .008)
  rod(g, [-.7, 2.305, -.03], [-.7, 2.305, .012], .005, iron, 6)
}

// Cold light off the slats and conduits lodged under the black overhang.
function overhead(g: T.Object3D) {
  const slat = new T.MeshStandardMaterial({ color: '#8796a2', roughness: .4, metalness: .55, emissive: '#2c4054', emissiveIntensity: .5 })
  const dark = new T.MeshStandardMaterial({ color: '#14110e', roughness: .7 })
  for (const [x, y, long, tilt] of [[-.34, 2.5, .62, -.1], [-.3, 2.4, .56, -.14], [-.38, 2.31, .4, -.08], [-.42, 2.14, .2, -.04]]) {
    const bar = place(g, new T.Group(), x, y, .012)
    bar.rotation.z = tilt
    box(bar, [0, 0, 0], [long, .03, .02], slat)
    box(bar, [0, -.026, -.006], [long * .94, .016, .012], dark)
    for (const end of [-long * .42, long * .42]) box(bar, [end, 0, .013], [.012, .042, .006], dark)
  }
  // Grey conduits slanting down to the right, with glinting couplings.
  for (const [i, y] of [2.64, 2.585, 2.53].entries()) {
    const from: [number, number, number] = [.05 + i * .1, y, .36 + i * .03], to: [number, number, number] = [1.7 - i * .05, y - .2, .4 + i * .03]
    rod(g, from, to, .011 + (i % 2) * .005, slat, 8)
    for (const t of [.3, .72]) {
      const at = (k: number) => from.map((v, n) => v + (to[n] - v) * k) as [number, number, number]
      rod(g, at(t), at(t + .025), .02, slat, 8)
    }
  }
  // A roll of sacking and old tarpaulin lashed along the head of the shop front, lit from below.
  const cloth = canvasMap(512, 128, c => {
    const r = random(2865)
    c.fillStyle = '#5a5044'
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = ['#2a241c90', '#8a7c6448', '#17130e70'][i % 3]
      c.fillRect(r() * 512, r() * 128, 4 + r() * 50, 1 + r() * 7)
    }
    c.fillStyle = '#c0b49c22'
    for (let x = 0; x < 512; x += 5) c.fillRect(x, 0, 1, 128)
  })
  const wrap = new T.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 2, roughness: .85 })
  const path = new T.CatmullRomCurve3([[.95, 2.36, .42], [1.6, 2.24, .43], [2.3, 2.17, .42], [3.0, 2.05, .4]].map(p => new T.Vector3(...p as [number, number, number])))
  const geometry = new T.TubeGeometry(path, 80, .068, 14), at = geometry.attributes.position, centre = new T.Vector3()
  for (let i = 0; i <= 80; i++) {
    path.getPointAt(i / 80, centre)
    for (let k = 0; k <= 14; k++) {
      const n = i * 15 + k, swell = 1 + .13 * Math.sin(i * .7) + .08 * Math.sin(i * 1.9 + k % 14 * 1.3)
      at.setXYZ(n, centre.x + (at.getX(n) - centre.x) * swell, centre.y + (at.getY(n) - centre.y) * swell, centre.z + (at.getZ(n) - centre.z) * swell)
    }
  }
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, wrap))
  for (const t of [.02, .24, .49, .74, .98]) {
    const tie = new T.Mesh(new T.TorusGeometry(.078, .005, 5, 20), dark)
    path.getPointAt(t, tie.position)
    tie.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.getTangentAt(t))
    g.add(tie)
    wire(g, [[tie.position.x, tie.position.y + .07, tie.position.z], [tie.position.x, 2.72, .25]], .004, '#14120f')
  }
  // A hook and a small insulator hanging in the dark above the shop.
  wire(g, [[2.3, 2.72, .5], [2.3, 2.46, .5], [2.33, 2.43, .5], [2.35, 2.47, .5]], .005, '#9aa0a0')
}

export function pierFittings(g: T.Object3D) {
  plinth(g)
  pole(g)
  fittings(g)
  corner(g)
  overhead(g)
}
