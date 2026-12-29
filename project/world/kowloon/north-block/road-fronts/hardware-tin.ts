import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { floor, tone, type Kit } from './parts'

// The display and its fittings are inferred. Dimensions in metres, facing the street (+z).
function zinc(used: boolean) {
  const map = canvasMap(512, 160, c => {
    const r = random(used ? 64 : 65)
    c.fillStyle = '#bfc4c1'
    c.fillRect(0, 0, 512, 160)
    // Keep each zinc crystal local, with a few fine scuffs across the grain.
    for (let i = 0; i < 3200; i++) {
      const x = r() * 512, y = r() * 160
      c.fillStyle = r() < .5 ? 'rgba(246,250,245,.26)' : 'rgba(57,68,74,.17)'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 10, y - r() * 6)
      c.lineTo(x + r() * 12, y + r() * 7)
      c.fill()
    }
    c.lineWidth = .65
    for (let i = 0; i < (used ? 110 : 24); i++) {
      const x = r() * 512, y = r() * 160
      c.strokeStyle = r() < .6 ? '#ffffff66' : '#45464355'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 3 + r() * 29, y + r() * 10 - 5)
      c.stroke()
    }
    const dirt = c.createLinearGradient(0, 122, 0, 160)
    dirt.addColorStop(0, 'rgba(66,49,30,0)')
    dirt.addColorStop(1, used ? 'rgba(66,49,30,.68)' : 'rgba(66,49,30,.18)')
    c.fillStyle = dirt
    c.fillRect(0, 122, 512, 38)
  })
  return new T.MeshStandardMaterial({ map, roughness: used ? .58 : .42, metalness: .38 })
}

// Follow the sheet up the outside and back down inside. Keep the grain at the same
// height across folded edges and darken the well below the lip.
function shell(profile: number[][], height: number) {
  const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 40)
  const { position, uv } = shape.attributes
  const colors = []
  const lip = profile.findIndex(([, y]) => y === height)
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i) / height
    uv.setY(i, .01 + h * .98)
    const shade = i % profile.length > lip ? .36 + .64 * h : 1
    colors.push(shade, shade, shade)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return shape
}

export function broomDrum(k: Kit, x: number, z: number) {
  const tin = zinc(true)
  tin.vertexColors = true
  const drum = shell([
    [.198, .001], [.202, 0], [.204, .003], [.204, .009], [.201, .012],
    [.215, .268], [.22, .274], [.221, .28], [.22, .286], [.216, .292],
    [.229, .526], [.234, .529], [.235, .535], [.232, .54], [.227, .54],
    [.225, .537], [.226, .526], [.213, .292], [.212, .268], [.198, .012], [.198, .001],
  ], .54)
  k.add(drum, tin, x, floor + .001, z)
}

export function hangingBuckets(k: Kit, width: number) {
  const tin = zinc(false), iron = tone('#595952', .52)
  tin.vertexColors = true
  // Match the underside of the two left stays in blind(). Cut the strap tops to the slope.
  const span = width / 2 - .03, z = 1.095, rail = 2.09
  const underside = 2.228 - (z - 1.06) * Math.tan(.6) - .01 / Math.cos(.6)
  for (const x of [-span, 0]) {
    const strap = new T.BoxGeometry(.016, underside - rail, .025)
    const p = strap.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) p.setY(i, p.getY(i) - p.getZ(i) * Math.tan(.6) - .0005)
    }
    strap.computeVertexNormals()
    k.add(strap, iron, x, (rail + underside) / 2, z)
  }
  k.tube(iron, -span / 2, rail - .0095, z, .009, .009, span + .032).rotation.z = Math.PI / 2

  for (const [i, radius] of [.11, .102, .094].entries()) {
    const x = -span * [.82, .5, .18][i]
    const bail = radius + .012, crown = rail - [.078, .142, .098][i]
    const bottom = crown - bail - .164
    const body = shell([
      [0, .006], [radius - .029, .006], [radius - .028, 0], [radius - .024, 0],
      [radius - .023, .004], [radius - .023, .009], [radius - .025, .012],
      [radius - .011, .099], [radius - .008, .102], [radius - .008, .105], [radius - .01, .108],
      [radius, .172], [radius + .004, .174], [radius + .005, .178], [radius + .002, .181],
      [radius - .002, .181], [radius - .003, .178], [radius - .002, .172],
      [radius - .027, .012], [radius - .029, .008], [0, .008],
    ], .181)
    body.rotateY(i * 1.7)
    k.add(body, tin, x, bottom, z)
    for (const side of [-1, 1]) {
      const pin = k.tube(iron, x + side * (radius + .008), bottom + .156, z, .0075, .0075, .018)
      pin.rotation.z = Math.PI / 2
    }
    k.add(new T.TorusGeometry(bail, .0025, 8, 32, Math.PI), iron, x, bottom + .164, z)

    // A closed wire link loops over the bar and cradles the handle at its crown.
    const link = new T.CurvePath<T.Vector3>()
    const point = (y: number, dz: number) => new T.Vector3(0, y, dz)
    const top = rail - .0095, low = crown + .007, bend = .012
    link.add(new T.CubicBezierCurve3(point(top, -bend), point(top + .016, -bend), point(top + .016, bend), point(top, bend)))
    link.add(new T.LineCurve3(point(top, bend), point(low, bend)))
    link.add(new T.QuadraticBezierCurve3(point(low, bend), point(low - .024, 0), point(low, -bend)))
    link.add(new T.LineCurve3(point(low, -bend), point(top, -bend)))
    k.add(new T.TubeGeometry(link, 48, .002, 6, true), iron, x, 0, z)
  }
}
