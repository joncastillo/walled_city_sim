import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { rust } from '../lamp-post/finishes'
import { revolve, tinted, wrapped } from '../lamp-post/shapes'

const footRadius = (y: number) => .165 - .007 * (y - .08) / .64

export function column(g: T.Group, height: number, bend: number, steel: T.MeshStandardMaterial, cast: T.Material) {
  // Turn the shoulders and rolled bands in the post skin so there are no buried cylinder ends.
  const profile: [number, number][] = [
    [.236, .001], [.24, .005], [.24, .026], [.236, .03], [.177, .03], [.17, .043],
    [footRadius(.08), .08], [footRadius(.72), .72], [.173, .745], [.175, .75], [.175, .782],
    [.17, .792], [.144, .816], [.132, .84],
  ]
  const radius = (y: number) => .132 - .044 * (y - .84) / (bend - .84)
  for (const center of [height * .2, height * .46]) {
    if (center - .04 <= .84) continue
    for (const [dy, lip] of [[-.04, 0], [-.036, .006], [-.031, .009], [.031, .009], [.036, .006], [.04, 0]]) {
      const y = center + dy
      profile.push([radius(y) + lip, y])
    }
  }
  profile.push([.088, bend])
  const post = revolve(profile, 32, y => y < .1 ? .025 : Infinity)
  // Road splash leaves a broken brown tide mark round the bottom of the casting.
  tinted(post, (x, y, z) => {
    const dirt = Math.max(0, 1 - y / .24) * (.8 + .2 * Math.sin(72 * x + 31 * z))
    return [1 - .36 * dirt, 1 - .55 * dirt, 1 - .65 * dirt]
  })
  const finish = steel.clone()
  finish.vertexColors = true
  const uv = post.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, post.attributes.position.getY(i) / 1.65)
  g.add(new T.Mesh(post, finish))

  const washer = revolve([[.025, .0305], [.025, .037], [.022, .039], [.012, .039]], 16, () => Infinity)
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + Math.PI / 4
    const x = Math.cos(angle) * .205, z = Math.sin(angle) * .205
    const ring = new T.Mesh(washer, cast)
    ring.position.set(x, 0, z)
    g.add(ring)
    rod(g, [x, .0395, z], [x, .061, z], .02, rust(), 6)
    rod(g, [x, .0615, z], [x, .073, z], .011, steel, 12)
  }

  // Pressed lip around the fuse cover. Follow the foot taper all the way to the corners.
  const cover = wrapped(footRadius, [.23, .61], [-.41, .41], (u, v) => {
    const edge = Math.min(u, 1 - u, v * 2, (1 - v) * 2)
    return .001 + .009 * Math.min(1, edge * 14)
  }, [.2, .36], 16, 26)
  const coverUV = cover.attributes.uv
  for (let i = 0; i < coverUV.count; i++) coverUV.setY(i, .3 + coverUV.getY(i) * .23)
  g.add(new T.Mesh(cover, cast))
  for (const y of [.27, .57]) {
    const z = footRadius(y) + .0105
    rod(g, [0, y, z], [0, y, z + .005], .009, rust(), 6)
  }
}
