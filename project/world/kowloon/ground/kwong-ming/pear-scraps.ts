import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Torn leaves and curls of wood wool below the pear tray. Local metres from the old floor mark.
// Keep each strip in its own patch, between the lychee litter and the freezer.
export function pearScraps() {
  const r = random(731)
  const positions: number[] = [], colours: number[] = [], faces: number[] = []
  const patches: [number, number, number, number, number][] = []
  // Centre, length, width and heading. A narrow strip is a shaving.
  for (const [x, z, length, width, angle] of [
    [-.104, .023, .043, .019, -.6], [-.066, .042, .018, .011, 1.2],
    [-.034, -.015, .038, .002, .5], [.011, .038, .052, .0025, -.8],
    [.047, .052, .016, .009, .9], [.074, .012, .03, .014, .4],
    [.098, -.021, .028, .002, 1.8], [.069, -.034, .011, .006, -.3],
    [.035, .006, .022, .0018, -.9], [-.085, -.041, .024, .0022, .4],
  ]) {
    const leaf = width > .004
    const dry = new T.Color(leaf ? '#885326' : '#d4b477')
    const base = new T.Color(leaf ? '#62612d' : '#a17a43')
    const bend = (r() - .5) * .18
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const rows = leaf ? 10 : 14
    for (let i = 0; i <= rows; i++) {
      const u = i / rows, t = u - .5
      const arch = Math.sin(Math.PI * u)
      const centre = length * bend * arch
      const lift = .00095 + t * t * (leaf ? .003 : .005)
      const px = x + cos * length * t - sin * centre, pz = z + sin * length * t + cos * centre
      patches.push([px, pz, width, angle, lift])
      for (const side of [-1, 0, 1]) {
        const torn = leaf ? (.23 + .77 * arch) * (.63 + r() * .45) : 1
        const across = side * width * .5 * torn
        const y = lift + Math.abs(across) * .12 + across * t * .12
        const k = positions.length / 3
        positions.push(px - sin * across, y, pz + cos * across)
        const tint = base.clone().lerp(dry, .15 + .45 * r() + .35 * Math.abs(side))
        if (!side && leaf) tint.lerp(new T.Color('#b79b54'), .45)
        colours.push(tint.r, tint.g, tint.b)
        if (i && side !== -1) faces.push(k - 4, k - 3, k, k - 4, k, k - 1)
      }
    }
  }
  const scraps = new T.BufferGeometry()
  scraps.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  scraps.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  scraps.setIndex(faces)
  scraps.computeVertexNormals()
  const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: .89, side: T.DoubleSide })
  // One soft contact print for the whole scatter. Lifted ends leave less shade.
  const map = canvasMap(512, 256, c => {
    c.scale(1600, 1600)
    c.filter = 'blur(2px)'
    for (const [x, z, width, angle, lift] of patches) {
      c.globalAlpha = .00031 / lift
      c.beginPath()
      c.ellipse(.16 + x, .08 + z, .003, width * .42 + .001, angle, 0, Math.PI * 2)
      c.fill()
    }
  })
  const shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  return { scraps, finish, shade }
}
