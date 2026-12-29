// Local coordinates in metres. The display bag faces the lane (+Z).
import * as T from 'three'

const ease = (a: number, b: number, t: number) => T.MathUtils.smoothstep(t, a, b)
const ridge = (d: number) => Math.exp(-d * d)

export const displayHeight = .298

// Map a box to the bag, keeping the printed front continuous from the foot to the hem.
export function upright(u: number, v: number, w: number) {
  const t = (v + 1) / 2, side = Math.abs(u)
  const foot = 1 - ease(0, .19, t), neck = ease(.61, .92, t)
  const hem = ease(.92, 1, t)
  const corner = side ** 4 * w ** 4 * (1 - neck)
  const fullness = 1 - .19 * foot - .1 * t + .08 * ridge((t - .26) / .2)
  // Diagonal compression folds run in from the gussets. The two ends pull differently.
  const pull = t - .29 * (1 - side) + .045 * u
  const crease = side * (ridge((pull - .13) / .044) + .65 * ridge((pull - .3) / .04))
  const flute = Math.sin(24 * u + 4 * t + Math.sin(8 * u))
  const depth = .064 * fullness * (1 - .35 * u ** 4 - .14 * crease)
  const pinched = T.MathUtils.lerp(depth, .004, neck) + .0016 * hem
  const z = w * pinched + neck * (.006 * flute + .009 * u) - .012 * t
  const x = .18 * u * (1 - .04 * corner - .09 * foot + .035 * neck) - .009 * t
  const y = displayHeight * t + foot * (.014 * u ** 6 + .007 * w ** 4)
    + neck * (.013 * u * u - .005 * u + .002 * flute)
  return new T.Vector3(x, y, z)
}

// One continuous double-sided sheet per empty. The cloth turns back over a
// rounded fold at the near edge. The shorter upper leaf exposes the one below.
export function foldedCloth(layer: number) {
  const across = 28, cloth = new T.PlaneGeometry(1, 1, across, 32)
  const { position, uv } = cloth.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1, row = Math.floor(i / (across + 1))
    const bend = T.MathUtils.clamp((row - 13) / 6, 0, 1) * Math.PI
    const lift = (1 - Math.cos(bend)) * .5
    const run = row < 13 ? 13 - row : Math.max(0, row - 19) * (.84 + .08 * u)
    const x = .098 * u + .006 * Math.sin(layer * 3 + row * .11) + .008 * (layer - 1)
    const z = .061 - run * .01 + .004 * Math.sin(bend) + .005 * Math.sin(u * 4 + layer) - .006 * layer
    // Evaluate the same underlying ripple in stack coordinates for all six leaves.
    const ripple = .005 * ridge((z + .4 * x) / .022) + .003 * ridge((x - .04 + .3 * z) / .018)
    const curl = layer === 2 ? .013 * lift * ease(.45, 1, u) * ease(23, 32, row) : 0
    position.setXYZ(i, x, layer * .009 + lift * .007 + ripple + curl, z)
    const shade = .52 + .12 * layer + .17 * lift - .11 * Math.sin(bend)
    colors.push(shade, shade * .97, shade * .9)
    // Show only the corner of the original print on the turned-back cloth.
    if (layer === 2) uv.setXY(i, .03 + (u + 1) * .26, .04 + row * .028)
    else uv.setXY(i, x / .25 + layer * .37, row * .035)
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  cloth.computeVertexNormals()
  return cloth
}
