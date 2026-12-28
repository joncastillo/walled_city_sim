import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, glow, random, rod, wire } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// Small chips collect on the bent edges of the painted cover.
function coverPaint() {
  const map = canvasMap(512, 64, c => {
    const r = random(381)
    c.fillStyle = '#c2bba3'
    c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 7500; i++) {
      c.fillStyle = r() < .5 ? '#49392414' : '#fffadc21'
      c.fillRect(r() * 512, r() * 64, 1 + r() * 3, 1)
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * r() * 5
      const edge = r() < .5 ? y : 63 - y
      c.fillStyle = '#98562f59'
      c.fillRect(x - 1, edge - 1, 2 + r() * 6, 3)
      c.fillStyle = '#584634b0'
      c.fillRect(x, edge, 1 + r() * 3, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .54, bumpMap: map, bumpScale: .0003 })
}

// Cylinder V runs along the glass. Leave a darker deposit at one electrode.
function phosphor() {
  const glass = glow('#e1f6ec', 1.22)
  glass.map = canvasMap(32, 256, c => {
    const band = c.createLinearGradient(0, 0, 0, 256)
    band.addColorStop(0, '#565349')
    band.addColorStop(.025, '#96958d')
    band.addColorStop(.09, '#ededec')
    band.addColorStop(.91, '#ffffff')
    band.addColorStop(.98, '#ceccc4')
    band.addColorStop(1, '#797972')
    c.fillStyle = band
    c.fillRect(0, 0, 32, 256)
    // The side facing the cover catches a softer strip of shade.
    for (let x = 0; x < 32; x++) {
      c.fillStyle = '#4f554c'
      c.globalAlpha = .16 * (1 - Math.sin((x + .5) * Math.PI / 16))
      c.fillRect(x, 0, 1, 256)
    }
  })
  return glass
}

// Inferred surface fitting under the 1/F half landing. Local origin at the soffit.
export function stairLight() {
  const g = new T.Group()
  g.name = 'Stair light'
  const paint = coverPaint()
  const alloy = new T.MeshStandardMaterial({ color: '#98917d', metalness: .55, roughness: .43 })
  const rubber = new T.MeshStandardMaterial({ color: '#39342c', roughness: .68 })
  function casing(x: number, y: number, width: number, height: number, depth: number, radius: number) {
    const part = new T.Mesh(new RoundedBoxGeometry(width, height, depth, 1, radius), paint)
    part.position.set(x, y, 0)
    g.add(part)
  }

  casing(0, -.025, .834, .048, .086, .004)
  box(g, [0, -.0505, 0], [.822, .002, .081], rubber)
  casing(0, -.055, .84, .006, .106, .002)
  const axis = -.09
  rod(g, [-.363, axis, 0], [.363, axis, 0], .018, phosphor(), 24)
  for (const side of [-1, 1]) {
    const x = side * .396
    casing(x, -.0875, .034, .058, .046, .008)
    // Crimped end cap and insulating ring stop at the socket face.
    function sleeve(from: number, to: number, radius: number, finish: T.Material) {
      rod(g, [side * from, axis, 0], [side * to, axis, 0], radius, finish, 24)
    }
    sleeve(.3633, .365, .0196, alloy)
    sleeve(.3653, .3755, .0189, alloy)
    sleeve(.3758, .3787, .017, rubber)
    const z = side * .041
    rod(g, [x, -.0584, z], [x, -.0605, z], .0045, alloy, 6)
  }

  // Keep the box inside the flat slab, 12 mm from the start of the slope.
  casing(-.488, -.035, .08, .068, .102, .006)
  box(g, [-.488, -.0705, 0], [.076, .002, .098], rubber)
  casing(-.488, -.075, .084, .006, .106, .002)
  for (const side of [-1, 1]) {
    const x = -.488 + side * .029
    rod(g, [x, -.0784, 0], [x, -.081, 0], .004, alloy, 6)
  }
  // Cable enters both undersides beside the glass, clear of the socket.
  rod(g, [-.488, -.0784, .034], [-.488, -.087, .034], .009, rubber, 12)
  rod(g, [-.35, -.0584, .034], [-.35, -.067, .034], .009, rubber, 12)
  wire(g, [
    [-.488, -.0875, .034], [-.488, -.105, .034], [-.458, -.137, .04],
    [-.394, -.142, .045], [-.354, -.105, .035], [-.35, -.081, .034], [-.35, -.0675, .034],
  ], .005, rubber)
  return g
}
