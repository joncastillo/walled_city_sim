import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { textureURL } from '../../../engine/quality'
import { jarLid } from '../jar-lid'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export type Dried = 'dates' | 'peel'
const made = new Map<string, T.Material>()
const kept = (key: string, build: () => T.Material) => made.get(key) ?? (made.set(key, build()), made.get(key)!)

// One wrinkled red date: a plump oval with lengthwise creases and a puckered stalk end.
function date(r: () => number) {
  const geo = new T.SphereGeometry(.0115, 14, 10), p = geo.attributes.position, turn = r() * 6
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x)
    const crease = 1 - .1 * Math.abs(Math.sin(a * 5 + turn + y * 260)) - .06 * Math.sin(y * 700 + a * 9)
    p.setXYZ(i, x * crease, y * 1.55 * (1 - .12 * Math.max(0, y / .0115) ** 6), z * crease)
  }
  return geo
}

// A curl of dried tangerine peel: a thin torn petal, cupped, orange-brown outside.
function peel(r: () => number) {
  const geo = new T.PlaneGeometry(.036, .022, 6, 4), p = geo.attributes.position, cup = .006 + r() * .006
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / .018, v = p.getY(i) / .011, rim = Math.max(Math.abs(u), Math.abs(v)) > .99 ? .72 + r() * .3 : 1
    p.setXYZ(i, p.getX(i) * rim * (1 - .35 * v * v), p.getY(i) * rim, cup * (u * u + .5 * v * v))
  }
  return geo
}

// A glass sweet jar of dried goods with a pressed tin lid and a red paper label. Base at the origin, label faces -Z.
export function driedJar(kind: Dried, seed = 1) {
  const g = new T.Group(), r = random(seed * 7919), radius = .07
  const tones = kind === 'dates' ? ['#7a1f14', '#8f2c18', '#5c150f'] : ['#8a4a1c', '#6a3514', '#a2602a']
  const parts: T.BufferGeometry[][] = [[], [], []]
  // Pieces fill the jar; only those against the glass and on top can be seen, so only those are made.
  const rise = kind === 'dates' ? .017 : .009
  for (let y = .016, layer = 0; y < .135; y += rise, layer++) {
    const top = y + rise >= .135
    for (let ring = top ? 0 : 1; ring <= 1; ring += .5) {
      const reach = (radius - (kind === 'dates' ? .016 : .022)) * ring, count = ring ? Math.round(reach * (kind === 'dates' ? 300 : 260)) : 1
      for (let i = 0; i < count; i++) {
        const a = (i + layer * .5) / count * Math.PI * 2 + r() * .2
        const piece = kind === 'dates' ? date(r) : peel(r)
        if (kind === 'dates') piece.rotateZ(1.2 + (r() - .5)).rotateY(r() * 6)
        else piece.rotateX(-1.2 + (r() - .5) * 1.6).rotateY(-a + 1.57 + (r() - .5))
        piece.translate(Math.cos(a) * reach, y + (r() - .5) * .008, Math.sin(a) * reach)
        parts[Math.floor(r() * 3)].push(piece)
      }
    }
  }
  parts.forEach((list, i) => {
    g.add(new T.Mesh(mergeGeometries(list), kept(kind + i, () => new T.MeshStandardMaterial({
      color: tones[i], roughness: kind === 'dates' ? .42 : .85, side: kind === 'dates' ? T.FrontSide : T.DoubleSide }))))
    list.forEach(one => one.dispose())
  })
  const glass = kept('glass', () => new T.MeshPhongMaterial({ color: '#cfe2d8', transparent: true, opacity: .16, depthWrite: false, shininess: 120, specular: '#ffffff' }))
  const profile = [[0, .001], [radius * .9, .001], [radius, .012], [radius, .148], [radius * .96, .162], [radius * .84, .174], [radius * .84, .188]]
  g.add(new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 32), glass))
  // The thick glass of the foot and lip catches the light.
  const lip = kept('lip', () => new T.MeshPhongMaterial({ color: '#dcefe6', transparent: true, opacity: .45, depthWrite: false, shininess: 140, specular: '#ffffff' }))
  for (const [ring, y] of [[radius * .97, .008], [radius * .86, .176]]) {
    const hoop = new T.Mesh(new T.TorusGeometry(ring, .0028, 6, 36).rotateX(Math.PI / 2), lip)
    hoop.position.y = y
    g.add(hoop)
  }
  const lid = jarLid(.064, .03, kept('lid', () => new T.MeshStandardMaterial({ color: '#9c2a1c', roughness: .34, metalness: .55 })))
  lid.position.y = .183
  g.add(lid)
  const label = kept('label' + kind, () => {
    const file = 'prop-label-' + kind + '.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return new T.MeshStandardMaterial({ map, roughness: .8, side: T.DoubleSide })
  })
  // Pasted round the glass, a little crooked.
  const paper = new T.Mesh(new T.CylinderGeometry(radius + .0008, radius + .0008, .067, 16, 1, true, Math.PI - .36, .72), label)
  paper.position.y = .086
  paper.rotation.y = (r() - .5) * .25
  g.add(paper)
  return g
}
