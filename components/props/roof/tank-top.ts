import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scrap } from '../ground'
import { contact } from './contact'
import { fbm, noise } from './noise'

// A roof water tank seen from above: weathered render with damp runs, a rusty bolted lid plate, beans
// drying on sacking, litter, a coil of blue cord and galvanised pipes with a valve. Metres, origin on the
// deck under the middle, front toward +Z.

const WIDE = 1.9, DEEP = 1.05, HIGH = .55

// Old cement render. Runs fall from the upper edge; the top holds tar, moss and tide rings.
function render(seed: number, top: boolean) {
  const w = 768, h = top ? 432 : 256
  const data = new ImageData(w, h), r = random(seed)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / 400, z = j / 400, speck = noise(x * 120, z * 120)
    const stain = T.MathUtils.smoothstep(fbm(x * 3 + seed, z * 3) + (noise(x * 24, z * 24) - .5) * .16, .5, .66)
    const k = (.8 + fbm(x * 7, z * 7 + seed) * .45) * (speck > .82 ? 1.2 : speck < .14 ? .68 : 1)
    const base = top ? [168, 161, 146] : [178, 170, 152], dark = [70, 68, 58]
    for (let c = 0; c < 3; c++) data.data[(j * w + i) * 4 + c] = (base[c] + (dark[c] - base[c]) * stain * .85) * k
    data.data[(j * w + i) * 4 + 3] = 255
  }
  return canvasMap(w, h, c => {
    c.putImageData(data, 0, 0)
    if (!top) for (let i = 0; i < 130; i++) {
      const x = r() * w, long = 30 + r() * r() * 220, fall = c.createLinearGradient(0, 0, 0, long)
      fall.addColorStop(0, `rgba(30,30,22,${.25 + r() * .5})`); fall.addColorStop(1, 'rgba(30,30,22,0)')
      c.fillStyle = fall; c.fillRect(x, 0, 2 + r() * r() * 20, long)
    }
    if (!top) { const foot = c.createLinearGradient(0, h, 0, h * .7); foot.addColorStop(0, 'rgba(28,36,20,.85)'); foot.addColorStop(1, 'rgba(28,36,20,0)'); c.fillStyle = foot; c.fillRect(0, h * .7, w, h * .3) }
    c.strokeStyle = 'rgba(30,26,20,.7)'; c.lineWidth = 1.4
    for (let i = 0; i < 9; i++) {
      let x = r() * w, y = r() * h * .5
      c.beginPath(); c.moveTo(x, y)
      for (let s = 0; s < 14; s++) c.lineTo(x += (r() - .5) * 18, y += r() * 14)
      c.stroke()
    }
  })
}

function rust() {
  return canvasMap(256, 192, c => {
    const r = random(44)
    c.fillStyle = '#7a4a2e'; c.fillRect(0, 0, 256, 192)
    for (let i = 0; i < 1500; i++) { c.fillStyle = ['rgba(150,78,34,.5)', 'rgba(52,28,18,.5)', 'rgba(172,110,62,.35)', 'rgba(110,118,112,.3)'][i % 4]; c.beginPath(); c.arc(r() * 256, r() * 192, .5 + r() ** 3 * 16, 0, 7); c.fill() }
    c.strokeStyle = 'rgba(40,20,10,.8)'; c.lineWidth = 5; c.strokeRect(8, 8, 240, 176)
  })
}

export function tankTop(seed = 515) {
  const all = new T.Group(), r = random(seed)
  const solid = (geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geo, material)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    all.add(m)
    return m
  }
  const skin = (map: T.Texture) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: .9 })
  solid(new RoundedBoxGeometry(WIDE, HIGH, DEEP, 3, .022), skin(render(seed, false)), 0, HIGH / 2, 0)
  solid(new RoundedBoxGeometry(WIDE + .07, .062, DEEP + .07, 3, .016), skin(render(seed + 2, true)), 0, HIGH + .02, 0)
  const y = HIGH + .052

  const iron = new T.MeshStandardMaterial({ map: rust(), roughness: .62, metalness: .2, color: '#ffd8c0' })
  const lid = new T.Group()
  const plate = new T.Mesh(new RoundedBoxGeometry(.52, .022, .4, 2, .007), iron)
  lid.add(plate)
  for (const x of [-.23, .23]) for (const z of [-.17, 0, .17]) { const bolt = new T.Mesh(new T.CylinderGeometry(.012, .014, .012, 6), iron); bolt.position.set(x, .016, z); lid.add(bolt) }
  wire(lid, [[-.07, .01, 0], [-.05, .045, 0], [.05, .045, 0], [.07, .01, 0]], .007, iron)
  lid.position.set(.48, y + .01, -.2); lid.rotation.y = .1
  all.add(lid)

  // Beans spread on a square of sacking, heaped in the middle and strays all round it.
  const hessian = canvasMap(256, 256, c => {
    const s = random(9)
    c.fillStyle = '#8b7450'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 5) { c.fillStyle = 'rgba(46,34,18,.55)'; c.fillRect(i, 0, 2, 256); c.fillRect(0, i, 256, 2) }
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(40,28,14,.3)' : 'rgba(220,200,160,.25)'; c.fillRect(s() * 256, s() * 256, 2 + s() * 14, 1.5) }
  })
  const cloth = new T.PlaneGeometry(.56, .42, 28, 20).rotateX(-Math.PI / 2), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), edge = Math.max(Math.abs(x) / .28, Math.abs(z) / .21)
    p.setXYZ(i, x * (1 + (noise(z * 19, 3) - .5) * .09 * edge), Math.max(0, noise(x * 14, z * 14) - .45) * .02 * edge, z * (1 + (noise(x * 19, 7) - .5) * .1 * edge))
  }
  cloth.computeVertexNormals()
  solid(cloth, new T.MeshStandardMaterial({ map: hessian, roughness: .95, side: T.DoubleSide }), .36, y + .002, .23).rotation.y = -.16
  const count = 900
  const bean = new T.InstancedMesh(new T.SphereGeometry(.0085, 8, 6).scale(1.35, .8, 1), new T.MeshStandardMaterial({ roughness: .42 }), count)
  const at = new T.Object3D(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = r() * 6.3, far = i < count - 45 ? Math.sqrt(r()) : 1 + r() * .9
    at.position.set(.36 + Math.cos(a) * far * .21, y + .01 + Math.max(0, 1 - far * far) * r() * .034, .23 + Math.sin(a) * far * .145)
    at.rotation.set((r() - .5) * .8, r() * 6.3, (r() - .5) * .8)
    at.updateMatrix()
    bean.setMatrixAt(i, at.matrix)
    bean.setColorAt(i, tint.set(['#c79b42', '#dcb862', '#a87c30', '#e6c87a', '#7c5a24'][i % 17 === 0 ? 4 : i % 4]))
  }
  bean.castShadow = true
  all.add(bean)

  const white = new T.MeshStandardMaterial({ color: '#d4d2c8', roughness: .7, side: T.DoubleSide })
  for (let i = 0; i < 34; i++) {
    const bit = new T.Mesh(new T.CircleGeometry(.006 + r() * r() * .028, 5).rotateX(-Math.PI / 2), white)
    bit.position.set(-WIDE / 2 + r() * WIDE * .75, y + .002 + r() * .002, -DEEP / 2 + .05 + r() * (DEEP - .1))
    bit.rotation.y = r() * 6
    bit.scale.z = .4 + r() * .6
    all.add(bit)
  }
  for (const [kind, x, z, turn] of [['paper', -.5, .22, 3], ['wrapper', -.1, .34, 7], ['stick', -.05, -.3, 2], ['crumbs', .1, .05, 4], ['crumbs', -.55, -.2, 9], ['card', -.72, .25, 1], ['film', .72, .02, 5]] as const) {
    const s = scrap(kind, 5100 + turn)
    s.position.set(x, y + .002, z)
    s.rotation.y = turn
    all.add(s)
  }

  // A coil of blue nylon cord with its tail trailing over the front.
  const blue = new T.MeshStandardMaterial({ color: '#2b76c4', roughness: .38 })
  const coil: [number, number, number][] = []
  for (let i = 0; i <= 56; i++) {
    const a = i / 56 * Math.PI * 8, far = .085 + Math.sin(i * 1.7) * .014
    coil.push([-.3 + Math.cos(a) * far * 1.2, y + .008 + i * .0004, -.02 + Math.sin(a) * far])
  }
  wire(all, [...coil, [-.34, y + .012, .2], [-.42, y + .01, .42], [-.44, y - .02, DEEP / 2 + .045], [-.43, .24, DEEP / 2 + .02], [-.5, .012, DEEP / 2 + .12]], .0068, blue)

  // Galvanised pipes with rounded bends, sockets and clips, rust at every joint.
  const zinc = new T.MeshStandardMaterial({ color: '#8b9094', roughness: .42, metalness: .7 })
  const brown = new T.MeshStandardMaterial({ color: '#6a3c20', roughness: .7, metalness: .2 })
  const pipe = (points: [number, number, number][], radius: number, material: T.Material) => {
    const path = new T.CurvePath<T.Vector3>(), v = points.map(q => new T.Vector3(...q))
    let from = v[0]
    for (let i = 1; i < v.length; i++) {
      const last = i === v.length - 1
      const a = last ? v[i] : v[i].clone().addScaledVector(v[i - 1].clone().sub(v[i]).normalize(), .05)
      path.add(new T.LineCurve3(from, a))
      if (last) break
      from = v[i].clone().addScaledVector(v[i + 1].clone().sub(v[i]).normalize(), .05)
      path.add(new T.QuadraticBezierCurve3(a, v[i], from))
      for (const end of [a, from]) {
        const way = v[i].clone().sub(end).normalize().multiplyScalar(.014)
        rod(all, end.clone().sub(way).toArray() as [number, number, number], end.clone().add(way).toArray() as [number, number, number], radius * 1.3, brown, 10)
      }
    }
    solid(new T.TubeGeometry(path, 90, radius, 10), material, 0, 0, 0)
  }
  const front = DEEP / 2 + .07, over = y + .022
  pipe([[-WIDE / 2 - .08, over, -.14], [-.25, over, -.14], [.02, over, .4], [.3, over, .4], [.3, over, front], [WIDE / 2 + .08, over, front]], .021, zinc)
  pipe([[.02, 0, front], [.02, HIGH - .1, front], [.02, over, front - .1], [.02, over, .4]], .018, zinc)
  pipe([[-.62, .012, front + .02], [-.62, over, front], [-.62, over, -.43], [.2, over, -.36]], .012, brown)
  // Stop valve with a red wheel on the riser.
  rod(all, [.02, .24, front], [.02, .32, front], .032, brown, 10)
  rod(all, [.02, .28, front], [.02, .28, front + .06], .009, zinc, 8)
  const red = new T.MeshStandardMaterial({ color: '#8e2318', roughness: .5 })
  solid(new T.TorusGeometry(.042, .008, 8, 24), red, .02, .28, front + .062)
  for (const a of [0, Math.PI / 2]) rod(all, [.02 - Math.cos(a) * .042, .28 - Math.sin(a) * .042, front + .062], [.02 + Math.cos(a) * .042, .28 + Math.sin(a) * .042, front + .062], .005, red, 6)
  for (const x of [-.45, .65]) rod(all, [x, y, x < 0 ? -.14 : front - .045], [x, over + .022, x < 0 ? -.14 : front - .02], .007, brown, 6)
  const line = new T.MeshStandardMaterial({ color: '#8a867c', roughness: .5 })
  wire(all, [[-WIDE / 2 - .1, y + .25, .2], [-.6, y + .02, .12], [-.2, y + .06, .1], [.9, y + .2, .3]], .003, line)
  all.add(contact(WIDE * 1.2, DEEP * 1.35, .7, [0, .004, 0]))
  return all
}
