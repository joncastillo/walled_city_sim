import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

// Floor and foot centres agree with floor-scraps. All dimensions in metres.
const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
const floor = .005, sole = floor + .0015, legRadius = .019
const sides = 24
const tau = Math.PI * 2

// Straight grain follows the length of each piece, including the replacement stick.
function timber() {
  const map = canvasMap(256, 512, c => {
    const r = random(374)
    c.fillStyle = '#775032'
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 1150; i++) {
      const x = r() * 256, y = r() * 640 - 128
      c.strokeStyle = r() < .48 ? 'rgba(39,18,6,.15)' : 'rgba(232,181,114,.1)'
      c.lineWidth = .45 + r() ** 3 * 3
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 4, y + 30, x + r() * 4, y + 40 + r() * 160)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .6, bumpMap: map, bumpScale: .00035 })
}

let wood: T.MeshStandardMaterial | undefined

// A turned piece with level rings. Moving the rings sideways splays a leg without tilting its sole.
function turned(g: T.Group, profile: [number, number, number][], offset: number, place: (y: number, u: number, v: number) => T.Vector3) {
  const geo = new T.LatheGeometry(profile.map(([y, radius]) => new T.Vector2(radius, y)), sides)
  const { position, uv } = geo.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const [y, , shade] = profile[i % profile.length], u = position.getX(i), v = position.getZ(i)
    const point = place(y, u, v)
    position.setXYZ(i, point.x, point.y, point.z)
    uv.setXY(i, uv.getX(i) + offset, y * 2)
    colors.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, wood ??= timber()))
}

export function repairFrame(g: T.Group, height: number, radius: number) {
  const head = height - .0783, foot = radius * .8
  const spread = (y: number) => T.MathUtils.lerp(foot, radius * .56, (y - sole) / (head - sole))
  // The seat board ends inside the rolled band. The tacks are shallow domes on its outer face.
  turned(g, [[head + .0002, 0, .36], [head + .0002, radius * .92, .48], [head + .003, radius * .95, .8],
    [height - .0483, radius * .95, .7], [height - .0483, 0, .5]], 0, (y, u, v) => new T.Vector3(u, y, v))
  const rim = radius * .97
  const band = [[rim - .002, -.077], [rim, -.075], [rim, -.051], [rim - .002, -.049]]
  const metal = aged('#756a55').clone()
  metal.side = T.DoubleSide
  g.add(new T.Mesh(new T.LatheGeometry(band.map(([r, y]) => new T.Vector2(r, height + y)), 84), metal))
  const cap = new T.SphereGeometry(.005, 10, 5, 0, tau, 0, Math.PI / 2).scale(1, .55, 1).rotateX(Math.PI / 2)
  for (let i = 0; i < 28; i++) {
    const a = tau * i / 28
    const stud = new T.Mesh(cap, aged('#ac905a'))
    stud.position.set(Math.sin(a) * (rim + .0001), height - .059, Math.cos(a) * (rim + .0001))
    stud.rotation.y = a
    g.add(stud)
  }

  corners.forEach(([x, z], i) => {
    const wet = .045 + i * .008
    turned(g, [[sole, 0, .12], [sole, .014, .16], [.009, .016, .22], [.018, .017, .32],
      [wet, .018, .67], [.09, legRadius, 1], [.36, legRadius, .92], [.378, .018, .85],
      [.382, .017, .55], [.385, .017, .55], [.389, .02, .95], [.397, .021, .77],
      [head, .021, .38], [head, 0, .3]], i * .23,
    (y, u, v) => new T.Vector3(x * spread(y) + u, y, z * spread(y) + v))

    // Cope each rail end around the inside of the leg. Shoes polish and thin the middle of the low rails.
    const low = i % 2 === 1, level = low ? .13 : .18, half = spread(level)
    const end = half - legRadius - .0003
    turned(g, [[-end, .01, .46], [-end + .008, .012, .7], [-.06, .012, 1], [-.027, low ? .0105 : .012, low ? 1.7 : 1],
      [.01, low ? .009 : .012, low ? 2.1 : 1], [.058, .012, 1], [end - .008, .012, .7], [end, .01, .46]], i * .31,
    (along, u, v) => {
      const y = level + v
      if (Math.abs(along) === end) {
        const cross = u + half - spread(y)
        along = Math.sign(along) * (spread(y) - Math.sqrt(legRadius ** 2 - cross ** 2) - .0003)
      }
      return low ? new T.Vector3(x * (half + u), y, -x * along) : new T.Vector3(z * along, y, z * (half + u))
    })
  })
  legSplint(g, spread)
  floorShade(g, radius)
}

// Tie wire follows the two tangent arcs and straight spans around the mismatched timbers.
function legSplint(g: T.Group, spread: (y: number) => number) {
  const thin = .009, out = legRadius + thin + .0003
  turned(g, [[.2, 0, .6], [.2, .007, .8], [.202, thin, 1.7], [.355, thin, 1.9], [.36, .007, 2], [.36, 0, 1]],
    .4, (y, u, v) => new T.Vector3(-spread(y) + u, y, spread(y) + out + v))
  const angle = Math.asin((legRadius - thin) / out)
  const iron = aged('#696056')
  for (const start of [.215, .325]) {
    const points: T.Vector3[] = []
    for (let i = 0; i <= 5 * 32; i++) {
      const step = i % 32, outer = step <= 12, y = start + i * .0033 / 32
      const a = outer ? angle + step / 12 * (Math.PI - 2 * angle) : Math.PI - angle + (step - 13) / 18 * (Math.PI + 2 * angle)
      const reach = (outer ? thin : legRadius) + .00155
      points.push(new T.Vector3(-spread(y) + reach * Math.cos(a), y, spread(y) + (outer ? out : 0) + reach * Math.sin(a)))
    }
    const path = new T.CurvePath<T.Vector3>()
    for (let i = 1; i < points.length; i++) path.add(new T.LineCurve3(points[i - 1], points[i]))
    g.add(new T.Mesh(new T.TubeGeometry(path, 320, .00095, 5), iron))
  }
}

let shade: T.Material | undefined
function floorShade(g: T.Group, radius: number) {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 128, c => {
    const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    soft.addColorStop(0, 'rgba(8,7,5,.88)')
    soft.addColorStop(.35, 'rgba(8,7,5,.65)')
    soft.addColorStop(1, 'rgba(8,7,5,0)')
    c.fillStyle = soft
    c.fillRect(0, 0, 128, 128)
  }) })
  const patch = (x: number, y: number, z: number, size: number, material: T.Material) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), material)
    mesh.position.set(x, y, z)
    mesh.userData.contact = true
    g.add(mesh)
  }
  const broad = shade.clone()
  broad.opacity = .47
  patch(0, floor + .0008, 0, radius * 2.8, broad)
  for (const [x, z] of corners) patch(x * radius * .8, floor + .0012, z * radius * .8, .088, shade)
}
