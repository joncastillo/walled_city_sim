// Inferred fittings on the rice passage wall. Local X runs into the passage, Z out from the limewash.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, canvasMap, place, random, rod, wire } from './kit'
import { aged } from '../../../../materials/oxidation'
import { glossy } from '../../../../materials/shop-reflection'

function register() {
  const map = canvasMap(384, 384, c => {
    const r = random(288)
    const ivory = c.createRadialGradient(178, 210, 60, 192, 192, 192)
    ivory.addColorStop(0, '#c9c3a6')
    ivory.addColorStop(.84, '#a79e83')
    ivory.addColorStop(1, '#453b29')
    c.fillStyle = ivory
    c.fillRect(0, 0, 384, 384)
    c.fillStyle = '#413c32'
    c.fillRect(65, 103, 254, 72)
    c.font = 'bold 46px monospace'
    c.textAlign = 'center'
    for (let i = 0; i < 5; i++) {
      const x = 72 + i * 49
      const roll = c.createLinearGradient(0, 108, 0, 170)
      roll.addColorStop(0, '#080706')
      roll.addColorStop(.55, i === 4 ? '#893729' : '#393632')
      roll.addColorStop(1, '#0b0908')
      c.fillStyle = roll
      c.fillRect(x, 108, 44, 62)
      c.fillStyle = '#ddd6bd'
      c.fillText(String(Math.floor(r() * 10)), x + 22, 154 + r() * 4)
    }
    c.fillStyle = '#342f23'
    c.font = 'bold 24px serif'
    c.fillText('kWh', 192, 211)
    c.fillRect(70, 239, 244, 22)
    c.fillStyle = '#8d887b'
    c.fillRect(75, 245, 234, 10)
    c.fillStyle = '#862c1c'
    c.fillRect(133, 245, 38, 10)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#53422c30' : '#ebe4ce20'
      c.fillRect(r() * 384, r() * 384, 1 + r() * 2, 1 + r() * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .75 })
}

function fittings(g: T.Group) {
  const iron = aged('#514737'), shell = aged('#28241f')
  const cover = (y: number, z: number, w: number, h: number, depth: number, finish: T.Material) =>
    place(g, new T.Mesh(new RoundedBoxGeometry(w, h, depth, 2, .008), finish), 0, y, z)
  cover(1.45, .008, .222, .3, .014, aged('#57412d'))
  cover(1.477, .044, .166, .193, .057, shell)
  cover(1.349, .043, .143, .061, .055, aged('#403d34'))
  cover(1.03, .031, .11, .09, .06, glossy({ color: '#aaa48c' }, .18))
  cover(1.03, .07, .069, .048, .017, shell)
  for (const s of [-1, 1]) {
    for (const y of [1.321, 1.579]) rod(g, [s * .095, y, .0155], [s * .095, y, .018], .004, iron)
    rod(g, [s * .05, 1.35, .071], [s * .05, 1.35, .074], .004, iron)
    // Both tails stand proud of the four conduits before entering the fuse box.
    wire(g, [[s * .04, 1.318, .052], [s * .054, 1.23, .065], [s * .031, 1.115, .054],
      [s * .029, 1.076, .043]], .005, shell)
  }
  wire(g, [[0, 1.574, .045], [0, 1.63, .045], [.06, 1.744, .036], [.095, 1.79, .01],
    [.095, 1.79, .001]], .006, shell)

  // Rolled retaining ring around the recessed counter and its glass.
  const profile = [[60, 73], [61, 79], [60, 87], [57, 90], [52, 90], [51, 88], [51, 73]]
  const rim = new T.LatheGeometry(profile.map(([r, z]) => new T.Vector2(r / 1000, z / 1000)), 40)
  rim.rotateX(Math.PI / 2)
  place(g, new T.Mesh(rim, iron), 0, 1.487, 0)
  place(g, new T.Mesh(new T.CircleGeometry(.0509, 40), register()), 0, 1.487, .074)
  const glass = glossy({ color: '#87968f', transparent: true, opacity: .23, depthWrite: false }, .75)
  place(g, new T.Mesh(new T.CircleGeometry(.0509, 40), glass), 0, 1.487, .087)
}

// The four lower runs pass below the mounting board, then climb behind the bamboo.
export function meterWall(parent: T.Group, back: number, jut: number) {
  const g = place(parent, new T.Group(), -.95, 0, back - .55, Math.PI / 2)
  fittings(g)
  const pipe = aged('#484337'), clip = aged('#68604f')
  const end = back - .55 - jut - .09
  for (let i = 0; i < 4; i++) {
    const y = 1.12 + i * .046, top = 1.5 + i * .07
    wire(g, [[-.44, y, .001], [-.44, y, .012], [-.425, y, .023], [-.36, y, .023],
      [.12, y, .023], [.18, y + .012, .023], [end - .15, top - .023, .023], [end - .08, top, .023],
      [end - .018, top, .023], [end, top, .014], [end, top, .001]], .008, pipe)
    for (const x of [-.3, .08, end - .06]) {
      const h = x > .2 ? top : y
      wire(g, [[x, h - .017, .001], [x, h - .014, .024], [x, h - .009, .034],
        [x, h, .037], [x, h + .009, .034], [x, h + .014, .024], [x, h + .017, .001]], .0035, clip)
    }
  }
}
