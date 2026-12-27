// P35's take-away goods: thin white carrier bags slumped on their loads, and lidded dishes knotted up in cloth.
import { T, place, random, wire, crinkled } from './kit'

type Point = [number, number, number]

// A carrier bag stood full: square gusseted foot, a load pressing out, the neck drawn in and two handle loops.
export function carrierBag(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, seed: number) {
  const r = random(seed * 53 + 9), lean = (r() - .5) * .5, turn = r() * 6
  const profile = [[.02, 0], [.82, .02], [1.04, .14], [1.02, .34], [.88, .52], [.66, .66], [.44, .74], [.24, .8], [.16, .84], [.22, .9]].map(([a, b]) => new T.Vector2(a * radius, b * height))
  const shape = new T.LatheGeometry(new T.SplineCurve(profile).getPoints(32), 56), at = shape.attributes.position
  // Bends a point of the upright bag the way this one has slumped.
  const slump = (p: Point): Point => [p[0] + lean * radius * 1.3 * (p[1] / height) ** 2, p[1], p[2]]
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), a = Math.atan2(pz, px), up = py / height
    const gusset = 1 + .09 * Math.cos(a * 4) * (1 - up)
    const lump = 1 + .13 * Math.max(0, Math.sin(a * 3 + up * 9 + seed)) * Math.sin(a * 2 - up * 13 + seed * 2) * (1 - up)
    const gather = 1 + (.05 + .34 * up * up) * Math.sin(a * 11 + seed + up * 4) * Math.sin(a * 4 + seed)
    const k = gusset * lump * gather
    at.setXYZ(i, ...slump([px * k, py + (up > .88 ? .02 * height * Math.sin(a * 7 + seed) : 0), pz * k * .84]))
  }
  shape.computeVertexNormals()
  const film = new T.MeshStandardMaterial({ color: ['#d9d9d0', '#cbcdc4', '#d2cec0'][seed % 3], map: crinkled(), bumpMap: crinkled(), bumpScale: 3.5, roughness: .3, envMapIntensity: 1.4, side: T.DoubleSide })
  const made = place(g, new T.Group(), x, y, z, turn)
  made.add(new T.Mesh(shape, film))
  // The handles are flat loops that flop to either side of the knot.
  for (const s of [-1, 1]) {
    const flop = .5 + r() * .5
    const loop = new T.CatmullRomCurve3([[s * .1, .83, .1], [s * (.2 + .2 * flop), 1.02, .07], [s * (.34 + .34 * flop), 1.08 - .2 * flop, 0], [s * (.26 + .24 * flop), 1.0 - .2 * flop, -.08], [s * .1, .83, -.1]]
      .map(([a, b, c]) => new T.Vector3(...slump([a * radius, b * height, c * radius]))))
    const strap = new T.Mesh(new T.TubeGeometry(loop, 24, radius * .075, 5), film)
    made.add(strap)
  }
  place(made, new T.Mesh(new T.TorusKnotGeometry(radius * .1, radius * .06, 40, 6), film), ...slump([0, height * .83, 0]))
  return made
}

// Lidded dishes stacked and wrapped in one cloth each, the rims showing through, tied crosswise and knotted.
export function wrappedDishes(g: T.Object3D, x: number, y: number, z: number, radius: number, tier: number, count: number, seed: number) {
  const r = random(seed * 31 + 7), made = place(g, new T.Group(), x, y, z, r() * 6)
  const cloth = new T.MeshStandardMaterial({ color: '#d5d0bd', map: crinkled(), bumpMap: crinkled(), bumpScale: 2.5, roughness: .93 })
  const string = new T.MeshStandardMaterial({ color: '#8a7a52', roughness: .9 })
  const side = [[0, 0], [.82, 0], [.93, .09], [.96, .3], [1.01, .42], [1.09, .72], [1.1, .82], [1.0, .9], [.9, 1]]
  for (let i = 0; i < count; i++) {
    const shape = new T.LatheGeometry(side.map(([a, b]) => new T.Vector2(a * radius, b * tier)), 40), at = shape.attributes.position
    for (let j = 0; j < at.count; j++) {
      const px = at.getX(j), pz = at.getZ(j), a = Math.atan2(pz, px), up = at.getY(j) / tier
      const fold = 1 + .035 * Math.sin(a * 13 + up * 5 + seed + i) * Math.sin(a * 5 + i) + .02 * Math.sin(a * 3 - up * 11)
      at.setXYZ(j, px * fold, at.getY(j), pz * fold)
    }
    shape.computeVertexNormals()
    place(made, new T.Mesh(shape, cloth), (r() - .5) * .012, i * tier, (r() - .5) * .012, r() * 6)
  }
  const top = count * tier
  place(made, new T.Mesh(new T.CircleGeometry(radius * .91, 40).rotateX(-Math.PI / 2), cloth), 0, top - .001, 0)
  // Two strings pass under the foot, up both sides and over the top to the knot.
  for (const yaw of [.2, .2 + Math.PI / 2]) {
    const c = Math.cos(yaw), s = Math.sin(yaw), path: Point[] = []
    const out = radius * 1.14
    for (const [along, up] of [[0, -.002], [-out * .86, -.002], [-out, top * .5], [-out * .9, top + .004], [0, top + .028], [out * .9, top + .004], [out, top * .5], [out * .86, -.002], [0, -.002]]) path.push([along * c, up, along * s])
    wire(made, path, .0032, string)
  }
  // The cloth's corners stand up out of the knot.
  for (let i = 0; i < 4; i++) {
    const ear = new T.Mesh(new T.ConeGeometry(radius * .2, radius * .62, 7, 1, true), cloth)
    const a = i * Math.PI / 2 + .6
    ear.position.set(Math.cos(a) * radius * .2, top + .03, Math.sin(a) * radius * .2)
    ear.rotation.set(Math.sin(a) * (.8 + r() * .5), 0, -Math.cos(a) * (.8 + r() * .5))
    ear.scale.z = .45
    made.add(ear)
  }
  place(made, new T.Mesh(new T.DodecahedronGeometry(radius * .2, 1), cloth), 0, top + .018, 0).scale.y = .6
  return made
}
