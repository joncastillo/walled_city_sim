import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'
import { lampLevel } from '../lamp-post'

// The big road lamp of the 1980s photographs (P02): a tapered steel post that curves over into its own arm and
// ends in a cobra head. The post stands at the origin and the head reaches toward -X. Lit only after dark.

// Old grey paint over galvanising: chalked, streaked and freckled with rust.
function paint(seed: number, base: string) {
  const map = canvasMap(256, 512, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = ['#ffffff12', '#1c1e1c1c', '#6a6e6618'][i % 3]
      c.fillRect(r() * 256, r() * 512, 1 + r() * 9, 10 + r() * 90)
    }
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 4 ? 'rgba(122,70,34,.55)' : 'rgba(40,30,20,.6)'
      c.beginPath(); c.ellipse(r() * 256, r() * 512, .5 + r() * r() * 3.5, .5 + r() * r() * 5, 0, 0, 7); c.fill()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: .55, metalness: .25 })
}

// Glass that glows only when the weather turns the lamps on.
function afterDark<M extends T.Material>(material: M, chunk: string, code: string) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lamp = lampLevel
    shader.fragmentShader = 'uniform float lamp;\n' + shader.fragmentShader.replace(chunk, chunk + '\n' + code)
  }
  material.customProgramCacheKey = () => 'after-dark' + code
  return material
}

// Half widths and heights of the head along its length, from the neck (0) to the nose.
const sections: [number, number, number, number][] = [
  [0, .062, .058, .055], [.07, .075, .07, .062], [.16, .13, .105, .07], [.32, .19, .135, .072], [.52, .21, .135, .07],
  [.68, .19, .115, .062], [.78, .145, .085, .048], [.84, .08, .05, .028], [.865, .004, .012, .006],
]

// The cast canopy: a domed back over a nearly flat underside.
function canopy() {
  const around = 32, points: number[] = [], uvs: number[] = [], index: number[] = []
  for (const [at, half, top, under] of sections) for (let k = 0; k <= around; k++) {
    const a = k / around * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    const side = Math.sign(c) * Math.abs(c) ** .8, up = s > 0 ? s ** .85 * top : -(Math.abs(s) ** .35) * under
    points.push(-at, up, side * half)
    uvs.push(k / around * 2, at)
  }
  for (let i = 0; i < sections.length - 1; i++) for (let k = 0; k < around; k++) {
    const a = i * (around + 1) + k, b = a + around + 1
    index.push(a, a + 1, b, b, a + 1, b + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A tube whose radius falls from `from` to `to` along the curve.
function tapered(curve: T.Curve<T.Vector3>, from: number, to: number) {
  const g = new T.TubeGeometry(curve, 48, 1, 16), at = g.attributes.position, p = new T.Vector3(), v = new T.Vector3()
  for (let i = 0; i <= 48; i++) {
    curve.getPointAt(i / 48, p)
    for (let k = 0; k <= 16; k++) {
      const n = i * 17 + k
      v.fromBufferAttribute(at, n).sub(p).multiplyScalar(from + (to - from) * i / 48).add(p)
      at.setXYZ(n, v.x, v.y, v.z)
    }
  }
  return g
}

const prisms = () => canvasMap(256, 128, c => {
  c.fillStyle = '#c9cec8'; c.fillRect(0, 0, 256, 128)
  for (let x = 0; x < 256; x += 9) { c.fillStyle = '#7e8680'; c.fillRect(x, 0, 2, 128); c.fillStyle = '#eef2ec'; c.fillRect(x + 3, 0, 2, 128) }
  for (let y = 8; y < 128; y += 13) { c.fillStyle = '#8a928c'; c.fillRect(0, y, 256, 2) }
  const r = random(29)
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? '#5a513c60' : '#241f1690'; c.fillRect(r() * 256, 128 - r() * r() * 70, 1 + r() * 4, 1 + r() * 3) }
})

export function swanNeckLamp(height = 8) {
  const g = new T.Group()
  const steel = paint(2, '#a7ada8'), cast = paint(3, '#bcc2bb')
  const bend = height * .72
  // Flange, the fatter foot with its service door, then the long taper.
  const profile = [[.24, 0], [.24, .03], [.17, .045], [.165, .08], [.158, .72], [.175, .745], [.175, .79], [.132, .84], [.088, bend]]
  const post = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 24)
  const at = post.attributes.position, uv = post.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setY(i, at.getY(i) / 2.4)
  g.add(new T.Mesh(post, steel))
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * .205, z = Math.sin(a) * .205
    rod(g, [x, .03, z], [x, .075, z], .016, '#5a4030', 6)
    rod(g, [x, .03, z], [x, .042, z], .03, steel, 6)
  }
  // The hatch over the fuses, with its two screws, on the pavement side.
  box(g, [0, .42, .158], [.13, .38, .012], cast)
  for (const y of [.27, .57]) rod(g, [0, y, .162], [0, y, .17], .011, '#4a3a2c', 8)
  for (const y of [height * .2, height * .46]) {
    const r = .158 - (y - .72) / (bend - .72) * .06
    const band = new T.Mesh(new T.CylinderGeometry(r, r + .004, .08, 20), cast)
    band.position.y = y
    g.add(band)
  }
  const neck = new T.CubicBezierCurve3(new T.Vector3(0, bend, 0), new T.Vector3(0, height * .97, 0),
    new T.Vector3(-.75, height * 1.06, 0), new T.Vector3(-1.82, height * .962, 0))
  g.add(new T.Mesh(tapered(neck, .088, .052), steel))
  const head = new T.Group()
  head.position.set(-1.78, height * .965, 0)
  // Set tipped a little up from the arm, as these heads are.
  head.rotation.z = -.07
  head.add(new T.Mesh(canopy(), cast))
  // The seam where the hinged lower frame shuts against the canopy, its latch, and the photocell on the back.
  for (const s of [-1, 1]) {
    const seam = new T.CatmullRomCurve3(sections.slice(0, -1).map(([x, half]) => new T.Vector3(-x, -.012, s * (half + .001))))
    head.add(new T.Mesh(new T.TubeGeometry(seam, 40, .008, 6), steel))
  }
  box(head, [-.8, -.035, 0], [.022, .03, .05], '#3c342a')
  rod(head, [-.3, .12, 0], [-.3, .19, 0], .032, '#3a3d40', 12)
  const collar = new T.Mesh(new T.CylinderGeometry(.072, .072, .11, 16).rotateZ(Math.PI / 2), steel)
  head.add(collar)
  const map = prisms()
  const glass = afterDark(new T.MeshStandardMaterial({ map, emissive: '#e8f0ff', emissiveMap: map, roughness: .12, metalness: .1 }),
    '#include <emissivemap_fragment>', 'totalEmissiveRadiance *= lamp * 2.2;')
  const bowl = new T.Mesh(new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glass)
  bowl.scale.set(.25, .125, .14)
  bowl.position.set(-.48, -.062, 0)
  head.add(bowl)
  g.add(head)
  // The halo and star the lit tube throws in the night view.
  const halo = canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    fade.addColorStop(0, '#ffffffc0'); fade.addColorStop(.25, '#f8faff90'); fade.addColorStop(.5, '#e8ecff30'); fade.addColorStop(1, '#e8ecff00')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
  })
  for (const [turn, wide, high] of [[0, 1.2, 1.2], [.3, 1.6, .05], [1.35, 1.6, .05], [2.4, 1.6, .05]]) {
    const material = afterDark(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, rotation: turn }),
      '#include <map_fragment>', 'diffuseColor.a *= lamp * .6;')
    const glow = new T.Sprite(material)
    glow.position.set(-2.27, height * .965 - .2, 0)
    glow.scale.set(wide, high, 1)
    g.add(glow)
  }
  g.add(contactShadow(.9, .9, .003))
  // Kept out of the static batching, which drops sprites.
  g.userData.live = true
  return g
}
