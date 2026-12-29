import * as T from 'three'

// Metres in the parapet frame. The lane is on the -Z side.
export const drainHeight = .098
const depth = .14, radius = .036, lip = .041, sides = 24
const fall = (out: number) => Math.max(0, out - .022) * .032 / .168
const angle = (i: number) => i * 2 * Math.PI / sides

// Cut both faces from the same section as the pipe. The exposed pipe skins
// end at the plaster, leaving the reveal to the wall.
export function piercedWall(length: number, mouths: number[]) {
  const shape = new T.Shape()
  shape.moveTo(0, 0)
  shape.lineTo(length, 0)
  shape.lineTo(length, .42)
  shape.lineTo(0, .42)
  for (const x of mouths) {
    shape.holes.push(new T.Path(Array.from({ length: sides }, (_, i) =>
      new T.Vector2(x + radius * Math.sin(angle(i)), drainHeight + radius * Math.cos(angle(i))))))
  }
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  // The wall shader measures edge wear over one UV span per face.
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    if (Math.abs(normal.getZ(i)) > .5) uv.setXY(i, normal.getZ(i) > 0 ? x / length : 1 - x / length, y / .42)
    else if (Math.abs(normal.getY(i)) > .99) uv.setXY(i, x / length, z / depth)
    else uv.setXY(i, z / depth, y / .42)
  }
  return geometry
}

// Each section runs from the outside round the rim into the bore. Keep the
// pipe straight through both mortar collars before it falls towards the lane.
type Section = [radius: number, distanceOut: number]
function surface(profile: Section[], seed: number) {
  const geometry = new T.LatheGeometry(profile.map(([r, out]) => new T.Vector2(r, out)), sides)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const a = angle(Math.floor(i / profile.length))
    const out = position.getY(i)
    const chip = Math.max(0, Math.sin(3 * a + seed)) * .006 + .002 * Math.sin(7 * a)
    const along = out - chip * T.MathUtils.smoothstep(out, .169, .188)
    position.setXYZ(i, position.getX(i), position.getZ(i) - fall(along), -along)
    uv.setXY(i, uv.getX(i) * .25 + seed % 17 / 17, (out + .18) / .9)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function drainSections(seed: number) {
  return {
    outlet: surface([[radius, 0], [radius, .022], [radius, .156], [lip, .158], [lip, .186],
      [.038, .19], [.032, .188]], seed),
    bore: surface([[.032, .188], [.029, .169], [.028, .022], [.028, -.154], [.031, -.163]], seed),
    inlet: surface([[.031, -.163], [.035, -.163], [radius, -.161], [radius, -depth]], seed),
  }
}

// Fit the broad end of each deposit to the facets on the underside of the lip.
export function limeDrop(i: number, r: () => number) {
  const across = (i - 1) * .011 + (r() - .5) * .002, drop = .006 + r() * r() * .028
  const wide = .0025 + r() * .0015, out = .168 + r() * .004
  const geometry = new T.LatheGeometry([
    new T.Vector2(0, -drop), new T.Vector2(wide * .42, -drop * .74),
    new T.Vector2(wide * .63, -drop * .22), new T.Vector2(wide, 0),
  ], 7)
  const { position } = geometry.attributes
  for (let k = 0; k < position.count; k++) {
    const x = across + position.getX(k), z = out - position.getZ(k)
    const facet = Math.floor(Math.asin(x / lip) / angle(1)) + .5
    const a = angle(facet)
    const under = (x * Math.sin(a) - lip * Math.cos(angle(.5))) / Math.cos(a)
    position.setXYZ(k, x, under - fall(z) + position.getY(k) - .0001, -z)
  }
  geometry.computeVertexNormals()
  return geometry
}
