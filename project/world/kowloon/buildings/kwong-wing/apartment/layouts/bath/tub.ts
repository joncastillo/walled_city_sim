import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { soft } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { cotton } from '../bedding'

// Keep the rim, water and scoop on matching angular divisions, even on low graphics.
const sides = 64
const scoopX = -.06

function plastic() {
  const map = canvasMap(1024, 384, c => {
    const rand = random(173)
    c.fillStyle = '#b3402d'
    c.fillRect(0, 0, 1024, 384)
    const fade = c.createLinearGradient(0, 0, 0, 384)
    fade.addColorStop(0, '#561f1970')
    fade.addColorStop(.38, '#70211400')
    fade.addColorStop(.5, '#ffbb8444')
    fade.addColorStop(.58, '#ffbb8400')
    fade.addColorStop(.89, '#4d1e1600')
    fade.addColorStop(1, '#421f1590')
    c.fillStyle = fade
    c.fillRect(0, 0, 1024, 384)
    // Scrubbing dulls the rolled edge. Shorter scratches collect around the foot.
    for (let i = 0; i < 1600; i++) {
      const x = rand() * 1024
      const y = i < 650 ? 186 + rand() * 22 : i < 1150 ? 358 - rand() ** 2 * 45 : rand() * 384
      c.strokeStyle = i % 3 ? '#ffdab04a' : '#51211944'
      c.lineWidth = .25 + .62 * rand()
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 2, y - 1, x + 3 + rand() ** 4 * 19, y + (rand() - .5) * 6)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .43, bumpMap: map, bumpScale: .00045 })
}

function shell() {
  // Radius and elevation in metres. Both ribs are part of the wall.
  const profile = [
    [0, .009], [.257, .009], [.261, .002], [.275, .002], [.28, .004], [.287, .012],
    [.33, .257], [.334, .259], [.334, .262], [.331, .264],
    [.332, .27], [.336, .272], [.336, .275], [.333, .277],
    [.335, .29], [.351, .291], [.353, .284], [.358, .284], [.36, .298],
    [.358, .303], [.354, .306], [.337, .307], [.331, .305], [.328, .3],
    [.31, .2], [.28, .035], [.277, .025], [.27, .019], [.255, .017], [0, .017],
  ].map(([r, y]) => new T.Vector2(r, y))
  const geo = new T.LatheGeometry(profile, sides)
  // Allocate the texture by distance along the wall, reserving a strip for each base.
  const distance = [0]
  for (let i = 1; i < profile.length; i++)
    distance.push(distance[i - 1] + Math.min(.05, profile[i].distanceTo(profile[i - 1])))
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, distance[i % profile.length] / distance[profile.length - 1])
  const tub = new T.Mesh(geo, plastic())
  tub.name = 'Bath with turned lip'
  return tub
}

function water() {
  // The two edges turn up to the wall and the off-centre bowl at y = .2.
  const geo = new T.PlaneGeometry(1, 1, sides, 20)
  const { uv, position } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const angle = uv.getX(i) * Math.PI * 2
    const t = uv.getY(i)
    const r = T.MathUtils.lerp(.3098, .0662, t)
    const x = scoopX * t + r * Math.sin(angle), z = r * Math.cos(angle)
    const d = Math.hypot(x - scoopX, z)
    const edge = Math.abs(2 * t - 1)
    const ripple = .00065 * Math.sin(d * 133 + z * 9) * (1 - edge)
    position.setXYZ(i, x, .198 + .002 * edge ** 18 + ripple, z)
  }
  geo.computeVertexNormals()
  const surface = new T.Mesh(geo, new T.MeshStandardMaterial({
    color: '#759994', roughness: .12, transparent: true, opacity: .56, depthWrite: false,
  }))
  surface.name = 'Bath water'
  return surface
}

function towel() {
  // Cross-section from the outer hem over the lip to the shorter wet end.
  // The third value allows the loose ends to gather more than the supported fold.
  const rows = [
    [.325, .145, 1], [.326, .149, 1], [.324, .156, .95], [.334, .209, .8],
    [.348, .254, .55], [.364, .283, .25], [.365, .299, .18], [.363, .305, .12],
    [.358, .309, .08], [.35, .3095, .08], [.337, .309, .08], [.329, .308, .1],
    [.325, .304, .12], [.322, .295, .2], [.315, .27, .4], [.304, .231, .55],
    [.299, .219, .6], [.298, .215, .6],
  ]
  const geo = new T.PlaneGeometry(1, 1, 36, rows.length - 1)
  const { position, uv } = geo.attributes
  let length = 0
  for (const [j, [r, y, slack]] of rows.entries()) {
    if (j) length += Math.hypot(r - rows[j - 1][0], y - rows[j - 1][1])
    for (let k = 0; k <= 36; k++) {
      const u = k / 36, a = (u - .5) * .53 - .43
      const fold = Math.cos(23 * u + slack) + .44 * Math.sin(39 * u)
      const radius = r + .006 * slack * fold
      const height = y + slack ** 2 * (.012 * (u - .5) + .002 * fold)
      position.setXYZ(j * 37 + k, Math.sin(a) * radius, height, -Math.cos(a) * radius)
      uv.setXY(j * 37 + k, u * .44, length * 2.4)
    }
  }
  geo.computeVertexNormals()
  const cloth = cotton('checks').clone()
  cloth.side = T.DoubleSide
  const mesh = new T.Mesh(geo, cloth)
  mesh.name = 'Checked bath towel'
  return mesh
}

export function bathTub(prop: T.Object3D) {
  if (!(prop instanceof T.Group)) return
  // stand puts its contact planes immediately after the prop. Keep one
  // below the recessed foot, clear of both the floor and the plastic.
  const parent = prop.parent
  if (parent) {
    const next = parent.children.indexOf(prop) + 1
    const shade = parent.children[next]
    if (shade?.userData.contact) {
      shade.position.y = prop.position.y + .001
      const extra = parent.children[next + 1]
      if (extra?.userData.contact) parent.remove(extra)
    }
  }
  prop.clear()
  prop.add(shell(), water(), towel())
  const cream = new T.MeshStandardMaterial({ color: '#ebe0b8', roughness: .36 })
  const bowl = new T.LatheGeometry([
    [0, .184], [.052, .184], [.06, .188], [.066, .2], [.083, .245],
    [.083, .255], [.081, .257], [.078, .256], [.077, .248], [.058, .196], [.052, .191], [0, .191],
  ].map(([r, y]) => new T.Vector2(r, y)), sides)
  const dipper = new T.Mesh(bowl, cream)
  dipper.name = 'Dipper'
  dipper.position.x = scoopX
  prop.add(dipper)
  soft(prop, 'Thumb grip', [.1142, .25, 0], [.182, .01, .033], .004, cream)
}
