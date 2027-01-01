import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

// Floor and foot centres agree with floor-scraps. All dimensions in metres.
const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
const floor = .005, sole = floor + .00072, legRadius = .019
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
    // Short abrasions cut across the grain where shoes knock the frame.
    for (let i = 0; i < 145; i++) {
      const x = r() * 256, y = r() * 512
      c.strokeStyle = r() < .6 ? 'rgba(42,21,9,.42)' : 'rgba(232,183,117,.48)'
      c.lineWidth = .4 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 2 + r() ** 3 * 18, y + r() * 6 - 3)
      c.stroke()
    }
  })
  const finish = canvasMap(256, 512, c => {
    c.fillStyle = '#999999'
    c.fillRect(0, 0, 256, 512)
    c.globalAlpha = .35
    c.drawImage(map.image, 0, 0, 256, 512)
  })
  finish.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, vertexColors: true, roughnessMap: finish, bumpMap: map, bumpScale: .035 })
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
    // Uneven tide line and a knocked edge on the outside of each foot.
    const wet = .034 + i * .006, toe = Math.atan2(x, z) + .2 * Math.sin(i * 4)
    turned(g, [[sole, 0, .09], [sole, .014, .14], [.008, .016, .35], [.012, .0167, .28],
      [wet - .005, .0175, .43], [wet, .0177, .71], [wet + .009, .018, .8], [.09, legRadius, 1], [.36, legRadius, .92], [.378, .018, .85],
      [.382, .017, .55], [.385, .017, .55], [.389, .02, .95], [.397, .021, .77],
      [head, .021, .38], [head, 0, .3]], i * .23,
    (y, u, v) => {
      const a = Math.atan2(u, v)
      if (Math.abs(y - wet) <= .01) y += .004 * Math.sin(3 * a + toe) + .003 * Math.sin(7 * a - toe)
      const chip = Math.max(0, Math.cos(a - toe) - .88) * (1 - T.MathUtils.smoothstep(y, sole, .012))
      return new T.Vector3(x * spread(y) + u * (1 - chip), y, z * spread(y) + v * (1 - chip))
    })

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

// One sheet between the sweepings shadows and the loose scraps. Keep the dark
// core as wide as the sole, then let the leg shade trail inward under the seat.
let shade: T.Material | undefined
function floorShade(g: T.Group, radius: number) {
  const width = radius * 3.5
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(512, 512, c => {
    c.translate(256, 256)
    c.scale(512 / width, -512 / width)
    const pool = (size: number, stops: [number, number][]) => {
      const soft = c.createRadialGradient(0, 0, 0, 0, 0, size)
      for (const [distance, opacity] of stops) soft.addColorStop(distance, `rgba(14,10,6,${opacity})`)
      c.fillStyle = soft
      c.fillRect(-size, -size, size * 2, size * 2)
    }
    pool(width / 2, [[0, .36], [.56, .22], [1, 0]])
    for (const [x, z] of corners) {
      c.save()
      c.translate(x * radius * .8, z * radius * .8)
      pool(.037, [[0, .94], [.36, .86], [.44, .56], [.62, .17], [1, 0]])
      c.rotate(Math.atan2(-z, -x))
      c.translate(.041, 0)
      c.scale(1, .48)
      pool(.108, [[0, .3], [.57, .16], [1, 0]])
      c.restore()
    }
  }) })
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width).rotateX(-Math.PI / 2), shade)
  mesh.position.y = floor + .00056
  mesh.userData.contact = true
  g.add(mesh)
}
