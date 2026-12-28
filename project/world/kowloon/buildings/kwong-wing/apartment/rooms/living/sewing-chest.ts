import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { softBox, scuffs } from '../../../../../../../components/household/worn-kit'
import { canvasMap } from '../../../../../../../materials/canvas-map'

function veneer() {
  const map = canvasMap(1024, 512, c => {
    const r = random(113)
    c.fillStyle = '#915632'
    c.fillRect(0, 0, 1024, 512)
    // Long fibres bend together around the grain.
    for (let i = 0; i < 9500; i++) {
      const y = r() * 548 - 18, broad = i < 540
      const start = broad ? -10 : r() * 1210 - 186
      const length = broad ? 1050 : 4 + 180 * r() ** 3
      c.globalAlpha = broad ? .18 : .48
      c.strokeStyle = r() < .48 ? '#390f0426' : '#ffc58224'
      c.lineWidth = broad ? 2 + r() * 9 : .35 + r() * .9
      c.beginPath()
      const steps = broad ? 32 : 5
      for (let j = 0; j <= steps; j++) {
        const x = start + j * length / steps
        const swell = Math.exp(-(((x - 387) / 176) ** 2))
        c.lineTo(x, y + Math.sin(y * .026 + x * .008) * 3 + swell * 12 * Math.sin(y * .049))
      }
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .0006, roughnessMap: scuffs(), roughness: .55, vertexColors: true
  })
}

// One turned profile from the pressed rosette to the polished face, facing +Z.
function pull(g: T.Group, y: number, z: number, brass: T.Material) {
  const profile = [
    [0, 0], [.021, 0], [.022, .001], [.021, .003], [.018, .0035], [.017, .0028],
    [.015, .0036], [.009, .004], [.006, .007], [.006, .015], [.014, .019],
    [.016, .022], [.016, .025], [.014, .027], [.009, .0285], [0, .029]
  ]
  const geo = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 24)
  const pos = geo.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  for (let i = 0; i < pos.count; i++) {
    const shine = pos.getY(i) > .018 ? 1 : .52 + .18 * Math.sin(pos.getX(i) * 460)
    colors.setXYZ(i, shine, shine, shine)
  }
  geo.setAttribute('color', colors)
  const knob = new T.Mesh(geo, brass)
  knob.rotation.x = Math.PI / 2
  knob.position.set(0, y, z)
  g.add(knob)
}

// Floor origin, metres. Three inset fronts with a deeper bottom drawer.
export function sewingChest() {
  const g = new T.Group()
  const wood = veneer()
  const brass = new T.MeshStandardMaterial({
    color: '#d9a666', metalness: .62, roughness: .38, roughnessMap: scuffs(), vertexColors: true
  })
  const r = random(311)
  function board(at: T.Vector3Tuple, size: T.Vector3Tuple, tone = 1, radius = .003) {
    const geo = softBox(g, at, size, wood, radius, .92).geometry
    const { position: p, normal, uv } = geo.attributes
    const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    const offset = r() * .29
    for (let i = 0; i < p.count; i++) {
      // Keep the grain inside one sheet across the broad faces.
      const u = uv.getX(i) - at[0] * 3.1 - at[1]
      const v = uv.getY(i) - at[2] * 2.3
      uv.setXY(i, .35 + u + offset, .5 + v * 1.85 + (offset - .145) * (size[2] > .3 ? .4 : 1.8))
      const lip = normal.getZ(i) * normal.getY(i)
      const wear = lip > 0 && normal.getY(i) > 0 ? lip * (.48 + .32 * Math.sin(p.getX(i) * 51 + at[1] * 60)) : 0
      const shade = tone * Math.min(1, .62 + 4 * (at[1] + p.getY(i)))
      colors.setXYZ(i, shade + wear, shade + wear * 1.4, shade + wear * 1.8)
    }
    geo.setAttribute('color', colors)
  }
  for (const side of [-1, 1]) {
    for (const z of [-.154, .154]) board([side * .232, .029, z], [.052, .056, .055], .66)
    board([side * .256, .391, -.006], [.021, .610, .39], .86)
  }
  board([0, .0715, -.006], [.539, .028, .398], .77)
  board([0, .391, -.021], [.49, .609, .358], .24)
  board([0, .705, -.006], [.539, .017, .398], .72)
  board([0, .727, 0], [.56, .026, .422], 1, .006)

  let bottom = .090
  for (const [height, depth, tone] of [[.222, .187, .88], [.204, .189, 1], [.166, .188, .96]]) {
    const y = bottom + height / 2
    board([0, y, depth - .013], [.484, height, .026], tone, .004)
    pull(g, y + .009, depth + .0004, brass)
    bottom += height + .005
  }
  return g
}
