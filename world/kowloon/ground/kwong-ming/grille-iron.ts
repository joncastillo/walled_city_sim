import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The ironwork of the stair grille: angle stiles, punched flat rails, round bars, a concrete sill, lugs to the
// jambs and a padlocked chain. It faces +z about its own middle plane, y = 0 at the floor, and fits an opening
// .56 wide and 2 high whose wall face stands `face` in front of that plane.
export const face = .0115
const wide = .56, high = 2
const rails = [.66, 1.56], rail = .019, head = 1.935, sill = .05, gap = .0003

// One sheet of old black paint over the whole grille, so rust gathers where water lies: the foot and the joints.
function ironPaint(seed: number) {
  return canvasMap(256, 1024, c => {
    const r = random(seed), row = (y: number) => (1 - y / high) * 1024
    const blot = (x: number, y: number, R: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(' + tone + ')'); g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    c.fillStyle = '#29252a'; c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 420; i++) blot(r() * 256, r() * 1024, 4 + r() * r() * 34, ['12,9,14,.6', '92,84,88,.34', '96,52,32,.42'][i % 3])
    for (const y of [sill, ...rails.flatMap(at => [at - rail, at + rail]), head])
      for (let i = 0; i < 46; i++) blot(r() * 256, row(y) + (r() - .3) * 26, 3 + r() * r() * 15, i % 3 ? '126,62,30,.75' : '62,30,20,.8')
    for (let i = 0; i < 260; i++) blot(r() * 256, 1024 - r() * r() * 190, 3 + r() * 15, i % 3 ? '118,58,28,.7' : '164,96,52,.55')
    // Hands on the bars by the chain have worn the paint to dull steel.
    for (let i = 0; i < 90; i++) blot(100 + r() * 90, row(1.08) + (r() - .5) * 120, 3 + r() * 9, '142,136,128,.4')
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = ['rgba(8,6,9,.6)', 'rgba(150,80,42,.55)', 'rgba(158,150,146,.3)'][i % 3]
      c.fillRect(r() * 256, r() * 1024, 1 + r() * 1.6, 1 + r() * r() * 5)
    }
  })
}

function concrete(seed: number) {
  return canvasMap(512, 64, c => {
    const r = random(seed)
    c.fillStyle = '#6c6668'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['rgba(30,24,28,.55)', 'rgba(180,172,160,.45)', 'rgba(72,52,40,.4)'][i % 3]
      c.fillRect(r() * 512, r() * 64, 1 + r() * r() * 6, 1 + r() * r() * 4)
    }
  })
}

export function grilleIron(o: T.Object3D, seed: number) {
  const r = random(seed)
  const map = ironPaint(seed + 1)
  const paint = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, metalness: .45, roughness: .5 })
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    o.add(mesh)
    return mesh
  }
  // The paint sheet is laid flat through the grille from the front.
  const iron = (geometry: T.BufferGeometry) => {
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / wide + .5, at.getY(i) / high)
    return add(geometry, paint)
  }
  const flat = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    iron(new T.BoxGeometry(x1 - x0 - gap * 2, y1 - y0 - gap * 2, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
  const dome = (x: number, y: number, z: number, radius: number) =>
    iron(new T.SphereGeometry(radius, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(x, y, z))

  // Frame: two stiles on the sill, a head rail across them and one upright between.
  flat(-.278, -.248, sill, head, -.0112, .0112)
  flat(.238, .276, sill, head, -.0112, .0112)
  flat(-.032, -.008, sill, head, -.008, .008)
  flat(-.278, .276, head, head + .04, -.01, .01)
  for (const y of rails) {
    flat(-.248, -.032, y - rail, y + rail, -.0062, .0062)
    flat(-.008, .238, y - rail, y + rail, -.0062, .0062)
    dome(-.02, y, .008, .0075)
  }
  for (const x of [-.263, -.02, .257]) dome(x, head + .02, .01, .007)

  // Round bars threaded through the rails, a welded collar each side. One has been levered sideways.
  const stops = [sill, ...rails.flatMap(y => [y - rail, y + rail]), head]
  for (const x of [-.176, -.104, .074, .156]) for (let i = 0; i < stops.length; i += 2) {
    const y0 = stops[i], y1 = stops[i + 1], long = y1 - y0
    if (x === -.104 && i === 2) {
      const bent = [[0, 0], [.002, .3], [.017, .47], [.004, .66], [0, 1]].map(([dx, k]) => new T.Vector3(x + dx, y0 + long * k, 0))
      iron(new T.TubeGeometry(new T.CatmullRomCurve3(bent), 32, .0075, 10))
    } else iron(new T.CylinderGeometry(.0075, .0075, long, 10, 1, true).translate(x, y0 + long / 2, 0))
    for (const y of [y0 + .0034, y1 - .0034]) iron(new T.CylinderGeometry(.0104, .0104, .006, 10).translate(x, y, 0))
  }

  // Flat lugs cross on to the face of each jamb, held by a round-headed nail.
  for (const s of [-1, 1]) for (const y of [.18, .84, 1.4, high - .16]) {
    flat(Math.min(s * .256, s * .34), Math.max(s * .256, s * .34), y - .016, y + .016, face + .0001, face + .0047)
    dome(s * .318, y, face + .0047, .0085)
  }

  // A concrete sill, its front arris broken away in places.
  const stone = concrete(seed + 2)
  const ledge = new T.BoxGeometry(.556, sill, .027, 40, 1, 1).translate(0, sill / 2, .0045)
  const at = ledge.attributes.position
  for (let i = 0; i < at.count; i++) if (at.getY(i) > sill - .001 && at.getZ(i) > .017) {
    const x = at.getX(i), chip = .0015 + .011 * Math.max(0, Math.sin(x * 47) * Math.sin(x * 19 + 1)) ** 2
    at.setY(i, sill - chip); at.setZ(i, .018 - chip * .6)
  }
  ledge.computeVertexNormals()
  add(ledge, new T.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 2, roughness: .9 }))

  chain(o, r)

  // Old webs, grey with dust, sag across the corners behind the bars.
  const threads: number[] = [], z = -.011
  for (const [cx, cy, reach] of [[-.248, head, .2], [.238, head, .16], [-.248, 1.541, .1], [-.032, .641, .09]]) {
    const inward = cx < -.1 ? 1 : -1
    const spokes = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2, far = reach * (.6 + r() * .6); return [cx + inward * Math.cos(a) * far, cy - Math.sin(a) * far] })
    for (const [x, y] of spokes) threads.push(cx, cy, z, x, y, z)
    for (const t of [.35, .6, .85]) for (let i = 0; i < 5; i++) {
      const [ax, ay] = spokes[i], [bx, by] = spokes[i + 1], k = t + (r() - .5) * .1
      const mx = cx + ((ax + bx) / 2 - cx) * k, my = cy + ((ay + by) / 2 - cy) * k - .012 * r()
      threads.push(cx + (ax - cx) * k, cy + (ay - cy) * k, z, mx, my, z, mx, my, z, cx + (bx - cx) * k, cy + (by - cy) * k, z)
    }
  }
  const webs = new T.BufferGeometry()
  webs.setAttribute('position', new T.Float32BufferAttribute(threads, 3))
  o.add(new T.LineSegments(webs, new T.LineBasicMaterial({ color: '#77737c', transparent: true, opacity: .24, depthWrite: false })))
}

// A chain looped round the upright and the bar beside it, its slack sagging in front under the weight of a brass
// padlock.
function chain(o: T.Object3D, r: () => number) {
  const loop = new T.CatmullRomCurve3([[-.047, 1.096, 0], [-.039, 1.072, .022], [-.008, 1.012, .025], [.022, .986, .026], [.056, 1.012, .025],
    [.086, 1.066, .022], [.098, 1.088, 0], [.086, 1.093, -.022], [.025, 1.07, -.024], [-.038, 1.096, -.022]].map(p => new T.Vector3(...p as [number, number, number])), true)
  const steel = new T.MeshStandardMaterial({ color: '#625a52', metalness: .7, roughness: .42 })
  const rusty = new T.MeshStandardMaterial({ color: '#5c3b2a', metalness: .5, roughness: .6 })
  // Links are oval rings, turned a quarter turn from one to the next so each passes through its neighbours.
  const link = new T.TorusGeometry(.0095, .0027, 6, 14).scale(1.5, 1, 1)
  // An even number, or the last link would not pass through the first.
  const count = 2 * Math.round(loop.getLength() / .043)
  const points = Array.from({ length: count }, (_, i) => loop.getPointAt(i / count))
  let low = 0
  points.forEach((p, i) => { if (p.z > 0 && (points[low].z <= 0 || p.y < points[low].y)) low = i })
  const up = new T.Vector3(0, 1, 0)
  points.forEach((p, i) => {
    const along = loop.getTangentAt(i / count), out = new T.Vector3().crossVectors(along, up).normalize()
    const upright = new T.Vector3().crossVectors(out, along).normalize()
    const across = (i - low) % 2 ? out : upright
    const mesh = new T.Mesh(link, r() < .3 ? rusty : steel)
    mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(along, across, new T.Vector3().crossVectors(along, across)))
    mesh.position.copy(p)
    o.add(mesh)
  })

  // The padlock hangs by its shackle from the lowest link, twisted so its face half shows.
  const lock = new T.Group()
  lock.position.copy(points[low])
  lock.rotation.y = .92
  o.add(lock)
  const part = (geometry: T.BufferGeometry, material: T.Material) => lock.add(new T.Mesh(geometry, material))
  part(new T.TorusGeometry(.011, .0028, 8, 16, Math.PI).translate(0, -.0155, 0), steel)
  for (const x of [-.011, .011]) part(new T.CylinderGeometry(.0028, .0028, .01, 8, 1, true).translate(x, -.0205, 0), steel)
  const shape = new T.Shape()
  shape.moveTo(-.017, -.0245); shape.lineTo(.017, -.0245); shape.lineTo(.017, -.05)
  shape.quadraticCurveTo(.015, -.062, 0, -.063); shape.quadraticCurveTo(-.015, -.062, -.017, -.05)
  const brass = new T.MeshStandardMaterial({ color: '#8c713e', metalness: .75, roughness: .4 })
  part(new T.ExtrudeGeometry(shape, { depth: .013, bevelThickness: .0025, bevelSize: .0025, bevelSegments: 2 }).translate(0, 0, -.0065), brass)
  const dark = new T.MeshStandardMaterial({ color: '#171210', roughness: .7 })
  part(new T.CircleGeometry(.0034, 10).translate(0, -.045, .0093), dark)
  part(new T.PlaneGeometry(.0022, .007).translate(0, -.0522, .0093), dark)
}
