import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { fbm, hash } from '../../../../../../../materials/lattice-noise'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { cotton } from '../bedding'
import { dipper } from './dipper'

// Keep the rim, water and scoop on matching angular divisions, even on low graphics.
const sides = 64
const scoopX = -.06

function plastic(foot: number, lip: number, waterline: number) {
  // Green controls roughness. Red carries the fine surface relief separately
  // so the broad colour changes do not emboss the plastic.
  const finish = canvasMap(1024, 384, c => {
    const image = c.createImageData(1024, 384)
    for (let y = 0; y < 384; y++) {
      const wet = 1 / (1 + Math.exp((y - waterline) / 2))
      const rubbed = Math.exp(-(((y - lip) / 11) ** 2)) + Math.exp(-(((y - foot) / 17) ** 2))
      for (let x = 0; x < 1024; x++) {
        const i = (y * 1024 + x) * 4
        const haze = fbm(x / 1024, y / 384, 24, 7, 51, 3)
        const grain = hash(x, y, 331) - .5
        image.data[i] = 120 + 26 * grain + 16 * haze
        image.data[i + 1] = 84 + 52 * haze + 11 * grain + 65 * rubbed * haze - 51 * wet
        image.data[i + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  })
  finish.colorSpace = T.NoColorSpace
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
      const y = i < 650 ? lip + (rand() - .5) * 22 : i < 1150 ? foot - rand() ** 2 * 45 : rand() * 384
      c.strokeStyle = i % 3 ? '#ffdab04a' : '#51211944'
      c.lineWidth = .25 + .62 * rand()
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 2, y - 1, x + 3 + rand() ** 4 * 19, y + (rand() - .5) * 6)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, roughnessMap: finish, bumpMap: finish, bumpScale: .00022 })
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
  for (let i = 1; i < profile.length; i++) {
    const base = i === 1 || i === profile.length - 1
    distance.push(distance[i - 1] + (base ? .05 : profile[i].distanceTo(profile[i - 1])))
  }
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, distance[i % profile.length] / distance[profile.length - 1])
  // Canvas rows run downwards, opposite to the profile UVs.
  const row = (index: number) => 384 * (1 - uv.getY(index))
  const tub = new T.Mesh(geo, plastic(row(4), row(20), row(24)))
  tub.name = 'Bath with turned lip'
  return tub
}

function water() {
  // The two edges turn up to the wall and the off-centre bowl at y = .2.
  const geo = new T.PlaneGeometry(1, 1, sides, 30)
  const { uv, position } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const angle = uv.getX(i) * Math.PI * 2
    // Concentrate samples in the few millimetres where the meniscus turns up.
    const t = .5 - .5 * Math.cos(Math.PI * uv.getY(i))
    const r = T.MathUtils.lerp(.3098, .0662, t)
    const x = scoopX * t + r * Math.sin(angle), z = r * Math.cos(angle)
    const d = Math.hypot(x - scoopX, z)
    const edge = Math.abs(2 * t - 1)
    const ripple = .00032 * Math.sin(d * 96 + z * 9) * (1 - edge) * (1 + .4 * Math.sin(x * 29 - z * 13))
    position.setXYZ(i, x, .198 + .002 * edge ** 65 + ripple, z)
  }
  geo.computeVertexNormals()
  // Both copies of the UV seam must reflect the same highlight.
  const normals = geo.attributes.normal
  const normal = new T.Vector3(), other = new T.Vector3()
  for (let i = 0; i < normals.count; i += sides + 1) {
    normal.fromBufferAttribute(normals, i).add(other.fromBufferAttribute(normals, i + sides)).normalize()
    normals.setXYZ(i, normal.x, normal.y, normal.z)
    normals.setXYZ(i + sides, normal.x, normal.y, normal.z)
  }
  const surface = new T.Mesh(geo, new T.MeshStandardMaterial({
    color: '#809893', roughness: .095, transparent: true, opacity: .36, depthWrite: false,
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
  const scoop = dipper(sides)
  scoop.position.x = scoopX
  prop.add(scoop)
}
