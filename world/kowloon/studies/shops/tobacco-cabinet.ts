import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { cartonAlong } from './tobacco-packs'
import { T, box, rod, place, random } from './kit'

// White enamel gone ivory: tobacco stain, knocks down to the rust and grey finger dirt.
export function cabinetEnamel() {
  const map = canvasMap(256, 256, c => {
    const r = random(331)
    c.fillStyle = '#d6cfb8'
    c.fillRect(0, 0, 256, 256)
    // Tobacco stain lies in soft clouds with no edge to them, carried across the tile's own edges.
    for (let i = 0; i < 55; i++) {
      const x = r() * 256, y = r() * 256, reach = 14 + r() * 40, tone = i % 3 ? '156,118,52' : '104,96,78'
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        const cloud = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, reach)
        cloud.addColorStop(0, `rgba(${tone},.09)`)
        cloud.addColorStop(1, `rgba(${tone},0)`)
        c.fillStyle = cloud
        c.fillRect(x + dx - reach, y + dy - reach, reach * 2, reach * 2)
      }
    }
    // The fine grain of old stoving.
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = i % 2 ? '#fff8e020' : '#4a3a1c20'
      c.fillRect(r() * 256, r() * 256, 1, 1)
    }
    // A few pin knocks, none bigger than a few millimetres: rust bleeding round a dark broken edge.
    for (let i = 0; i < 16; i++) {
      const x = 8 + r() * 240, y = 8 + r() * 240, size = .6 + r() ** 4 * 2.2
      for (const [k, colour] of [[1.9, '#9a6a3030'], [1, '#6e4a2c'], [.45, '#2e261c']] as const) {
        c.fillStyle = colour
        c.beginPath()
        for (let j = 0; j < 8; j++) c.lineTo(x + Math.cos(j * .785) * size * k * (.4 + r() * .9), y + Math.sin(j * .785) * size * k * (.3 + r() * .6))
        c.fill()
      }
    }
  })
  const made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .25, roughness: .42, metalness: .2, emissive: '#14120e' })
  // Boxes and rods lay the chips at true size, one tile every 0.3 m, so thin trim is not streaked.
  made.userData.grain = .3
  return made
}

// What years at the counter add to the cigarette case. Its base is at y = 0 and it faces +z.
export function cabinetWear(g: T.Group, width: number, height: number, depth: number) {
  // Soft reflections on the sliding panes, feathered so they do not read as stripes of paint.
  const sheen = canvasMap(128, 128, c => {
    for (const [x, w, a] of [[28, 30, .5], [70, 10, .32]]) {
      const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, w * .3)
      g.addColorStop(0, 'rgba(232,238,230,0)')
      g.addColorStop(.5, `rgba(232,238,230,${a})`)
      g.addColorStop(1, 'rgba(232,238,230,0)')
      c.fillStyle = g
      c.transform(1, 0, -.3, 1, 0, 0)
      c.fillRect(x - w, 0, w * 3, 128)
      c.setTransform(1, 0, 0, 1, 0, 0)
    }
    // Finger smears by the pulls.
    c.fillStyle = 'rgba(200,196,180,.1)'
    const r = random(12)
    for (let i = 0; i < 26; i++) {
      c.beginPath()
      c.ellipse(52 + r() * 30, 70 + r() * 34, 2 + r() * 5, 1 + r() * 2, r() * 3, 0, 7)
      c.fill()
    }
  })
  const glint = new T.MeshBasicMaterial({ map: sheen, transparent: true, opacity: .09, depthWrite: false })
  place(g, new T.Mesh(new T.PlaneGeometry(width - .05, height - .24), glint), 0, (height - .2) / 2, depth)
  // Nicotine and dust over the printed header.
  const tar = canvasMap(1024, 320, c => {
    const r = random(47)
    const fall = c.createLinearGradient(0, 0, 0, 320)
    fall.addColorStop(0, 'rgba(70,52,22,.5)')
    fall.addColorStop(.4, 'rgba(150,112,42,.16)')
    fall.addColorStop(1, 'rgba(110,78,30,.3)')
    c.fillStyle = fall
    c.fillRect(0, 0, 1024, 320)
    for (let i = 0; i < 14; i++) {
      const x = r() * 1024, long = 50 + r() * 200, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(96,62,20,.3)')
      run.addColorStop(1, 'rgba(96,62,20,0)')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 9, long)
    }
    // Fly specks, thickest under the top rail.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(46,30,10,.5)'
      c.beginPath()
      c.arc(r() * 1024, r() ** 1.5 * 320, .5 + r() ** 4 * 2.2, 0, 7)
      c.fill()
    }
  })
  const stain = new T.MeshStandardMaterial({ map: tar, transparent: true, depthWrite: false })
  place(g, new T.Mesh(new T.PlaneGeometry(width - .05, .17), stain), 0, height - .092, depth + .0026)
  looseSales(g, width, depth)
  handGrime(g, width, depth)
  ledge(g, width)
  cartonsOnTop(g, height)
  bottlesOnTop(g, height)
}

// Cigarettes sold one at a time, the price on a card taped to the frame.
function looseSales(g: T.Group, width: number, depth: number) {
  const loose = canvasMap(96, 192, c => {
    c.fillStyle = '#d8cba6'
    c.fillRect(0, 0, 96, 192)
    c.fillStyle = '#8a2418'
    c.font = 'bold 50px "KaiTi",serif'
    c.textAlign = 'center'
    ;[...'\u6563\u652f\u4e94\u6beb'].forEach((ch, i) => c.fillText(ch, 48, 52 + i * 42))
    c.fillStyle = 'rgba(120,90,40,.4)'
    c.fillRect(20, 0, 56, 16)
  })
  const x = width / 2 - .022, z = depth + .0053, lean = -.05
  place(g, new T.Mesh(new T.PlaneGeometry(.04, .09), new T.MeshStandardMaterial({ map: loose, roughness: .9 })), x, .3, z).rotation.z = lean
  const tape = new T.MeshStandardMaterial({ color: '#b89a58', transparent: true, opacity: .6, roughness: .25, depthWrite: false })
  for (const end of [-1, 1]) {
    const strip = place(g, new T.Mesh(new T.PlaneGeometry(.026, .011), tape), x - end * .045 * lean, .3 + end * .043, z + .0003)
    strip.rotation.z = lean + end * .09
  }
}

// Grey finger dirt along the bottom rail, heaviest where the panes are worked.
function handGrime(g: T.Group, width: number, depth: number) {
  const map = canvasMap(512, 32, c => {
    const r = random(203)
    for (let i = 0; i < 420; i++) {
      const x = i % 3 ? 256 + (r() - .5) * 220 : r() * 512
      c.fillStyle = 'rgba(58,44,26,.16)'
      c.beginPath()
      c.ellipse(x, 6 + r() * 26, 2 + r() * 9, 1 + r() * 4, r() * 3, 0, 7)
      c.fill()
    }
  })
  const dirt = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .7 })
  place(g, new T.Mesh(new T.PlaneGeometry(width - .02, .019), dirt), 0, .012, depth + .0052)
}

// The case stands on a plank ledge carried by two iron brackets screwed to the plinth face.
function ledge(g: T.Group, width: number) {
  const rust = canvasMap(64, 64, c => {
    const r = random(91)
    c.fillStyle = '#2c241d'
    c.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = i % 3 ? '#6a3c1e88' : '#15110e99'
      c.fillRect(r() * 64, r() * 64, 1 + r() * 4, 1 + r() * 3)
    }
  })
  const iron = new T.MeshStandardMaterial({ map: rust, roughness: .62, metalness: .5 })
  // Half a millimetre proud of the plinth top, so the two faces never fight.
  box(g, [0, -.0115, .09], [width + .06, .024, .2], reclaimed(2))
  // The written face of the plinth is this far in front of the back of the case.
  const wall = .075
  for (const x of [-width / 2 + .004, width / 2 - .004]) {
    box(g, [x, -.0265, wall + .053], [.018, .006, .106], iron)
    box(g, [x, -.084, wall + .003], [.018, .11, .006], iron)
    rod(g, [x, -.03, wall + .092], [x, -.126, wall + .006], .0045, iron, 8)
    for (const y of [-.05, -.118]) rod(g, [x, y, wall + .006], [x, y, wall + .009], .005, iron, 8)
  }
}

// Two cartons left lying on top.
function cartonsOnTop(g: T.Group, height: number) {
  for (const [i, name] of ['marlboro', 'kent'].entries()) place(g, new T.Mesh(new RoundedBoxGeometry(.23, .045, .09, 1, .0018), cartonAlong(name)),
    -.14 + i * .02, height + .0229 + i * .046, .08, .12 - i * .2)
}

// Two small capped bottles beside the cartons, each standing on the top board.
function bottlesOnTop(g: T.Group, height: number) {
  const profile = [[0, 0], [.022, 0], [.027, .006], [.028, .048], [.022, .062], [.01, .072], [.01, .088], [0, .088]]
  const shape = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 18)
  const cap = glossy({ color: '#8d6a2a' }, .3)
  for (const [i, x] of [.09, .17].entries()) {
    place(g, new T.Mesh(shape, glossy({ color: i ? '#9a7b32' : '#7a3a24' }, .3)), x, height + .0004, .07 + i * .012)
    rod(g, [x, height + .086, .07 + i * .012], [x, height + .1, .07 + i * .012], .012, cap, 14)
  }
}
