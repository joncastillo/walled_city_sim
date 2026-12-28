import * as T from 'three'
import { random, wire } from '../../../../../../../../engine/objects'
import { tier } from '../../../../../../../../engine/quality'
import { bend, metal, turned } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { stencil } from './stove-trim'

// 1A. Keep the kitchen's provisional red bottle and paper label.
// Heights in metres above the finished floor, including the raised belly weld.
const weld = .266
const shoulder = .535
const neck = .55
const outlet = .62
const profile: [number, number][] = [
  [0, .024], [.084, .024], [.117, .032], [.13, .039], [.142, .049],
  [.151, .062], [.156, .077], [.158, .096],
  [.158, weld - .006], [.1584, weld - .004], [.1602, weld - .002],
  [.1606, weld], [.1601, weld + .002], [.1583, weld + .004], [.158, weld + .006],
  [.158, .43], [.157, .451], [.153, .473], [.146, .491], [.135, .508],
  [.12, .524], [.105, .533], [.102, shoulder], [.079, shoulder],
  [.063, .542], [.04, .547], [.035, neck], [.031, neck], [.017, neck], [0, neck],
]

function enamel() {
  // Use the same chips for paint loss, surface relief and dull exposed rust.
  const layer = (surface: boolean) => canvasMap(768, 448, c => {
    const r = random(932)
    const row = (height: number) => 448 * (1 - height / neck)
    const base = c.createLinearGradient(0, 0, 0, 448)
    base.addColorStop(0, surface ? '#ad9a00' : '#833628')
    base.addColorStop(.23, surface ? '#b08600' : '#ae4733')
    base.addColorStop(.82, surface ? '#af9100' : '#993827')
    base.addColorStop(1, surface ? '#97da00' : '#522f23')
    c.fillStyle = base
    c.fillRect(0, 0, 768, 448)
    for (let i = 0; i < 24000; i++) {
      c.fillStyle = i % 2 ? '#ffeacc12' : '#23160c17'
      c.fillRect(r() * 768, r() * 448, 1 + 2 * r(), .6 + r())
    }
    for (let i = 0; i < 310; i++) {
      const x = 12 + 744 * r()
      const h = [weld, .062, .494, .05 + .46 * r()][i % 4]
      const y = row(h) + (r() - .5) * (i % 4 === 0 ? 5 : 29)
      const length = 1 + r() ** 3 * 10
      const slope = (r() - .5) * .65
      for (let j = 0; j < 10; j++) {
        const dx = r() * length
        const dy = y + slope * dx + 2 * r()
        c.fillStyle = surface ? '#70e50099' : '#51220fa6'
        c.fillRect(x + dx, dy, 1.5, 1.2)
        c.fillStyle = surface ? '#57ce00' : j % 3 ? '#574135' : '#d49462'
        c.fillRect(x + dx, dy + .6, 1, .55)
      }
    }
  })
  const relief = layer(true)
  relief.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map: layer(false), bumpMap: relief, bumpScale: .00065, roughnessMap: relief, roughness: 1, metalness: .13,
  })
}

export function kitchenBottle(g: T.Group, x: number, y: number, z: number) {
  const sides = tier === 'low' ? 24 : 48
  const lathe = (points: [number, number][]) => new T.LatheGeometry(points.map(([r, h]) => new T.Vector2(r, h)), sides)
  const shell = lathe(profile)
  const { position, uv } = shell.attributes
  for (let i = 0; i < position.count; i++) {
    // Put the texture join behind the bottle. Map by height, independent of profile density.
    uv.setXY(i, uv.getX(i) + .5, position.getY(i) / neck)
  }
  const body = new T.Mesh(shell, enamel())
  body.position.set(x, y, z)
  body.name = 'Gas bottle'
  g.add(body)

  const arc = Math.PI / 4
  const paper = new T.Mesh(new T.CylinderGeometry(.1585, .1585, .137, sides / 4, 1, true, -arc, 2 * arc), stencil())
  paper.position.set(x, y + .355, z)
  paper.name = 'LPG safety label'
  g.add(paper)

  // The skirt returns inside the dished bottom. Its top follows the slope of the shell.
  const foot = new T.Mesh(lathe([
    [.107, .0293], [.107, .008], [.109, .003], [.112, .0006], [.117, .0006],
    [.119, .002], [.119, .005], [.113, .009], [.112, .012], [.112, .0305],
  ]), metal('#563e32'))
  foot.name = 'Rolled steel foot'
  foot.position.copy(body.position)
  g.add(foot)

  const grip = metal('#8b392c')
  for (const side of [-1, 1]) {
    const dx = x + side * .078
    const path: [number, number, number][] = []
    for (const [offset, height] of [
      [-.046, shoulder + .0003], [-.046, .566], [-.046, .598], [-.042, .611],
      [-.029, .616], [.029, .616], [.042, .611], [.046, .598], [.046, .566], [.046, shoulder + .0003],
    ]) path.push([dx, y + height, z + offset])
    bend(g, 'Bottle guard', path, .008, grip)
  }

  turned(g, 'Valve union', [x, y, z], [
    [.024, neck + .0002], [.026, .552], [.026, .565], [.023, .568], [0, .568],
  ], metal('#a47a44'), 6)
  turned(g, 'Regulator', [x, y, z], [
    [.018, .5682], [.018, .571], [.034, .573], [.043, .577], [.046, .578], [.046, .581],
    [.043, .582], [.041, .587], [.028, .595], [.015, .598], [.013, .599],
    [.013, .604], [.015, .605], [.015, .608], [.013, .609], [.013, outlet], [0, outlet],
  ], metal('#82786b'), 24)

  // Rise vertically from the ferrule, then turn through the slot behind the hob.
  wire(g, [
    [x, y + outlet + .0002, z], [x, y + .639, z], [x, y + .66, z - .015],
    [x, y + .669, z - .16], [x, y + .687, z - .197], [x, y + .72, z - .21],
    [x, y + .8, z - .21], [x, y + .824, z - .197], [x, y + .83, z - .183], [x, y + .83, z - .171],
  ], .009, new T.MeshStandardMaterial({ color: '#292725', roughness: .82 }))
}
