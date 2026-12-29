import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'
import { column } from './post'
import { loft, revolve, type Section } from '../lamp-post/shapes'
import { rust, shadowGap } from '../lamp-post/finishes'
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
      c.beginPath()
      c.ellipse(r() * 256, r() * 512, .5 + r() * 3, 5 + r() * 38, 0, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 650; i++) {
      c.fillStyle = i % 4 ? 'rgba(122,70,34,.55)' : 'rgba(40,30,20,.6)'
      c.beginPath(); c.ellipse(r() * 256, r() * 512, .35 + r() ** 4 * 2, .35 + r() ** 4 * 2.5, 0, 0, 7); c.fill()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .0012, roughness: .48, metalness: .12 })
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

// Length from socket, half width, bottom, shoulder and crown in metres.
const sections: Section[] = [
  [0, .064, -.06, 0, .064], [.07, .08, -.061, 0, .075], [.16, .13, -.066, 0, .11],
  [.27, .18, -.066, 0, .138], [.36, .2, -.066, 0, .138], [.52, .21, -.066, 0, .132],
  [.68, .19, -.066, 0, .11], [.74, .169, -.066, 0, .098], [.78, .145, -.066, 0, .085],
  [.815, .115, -.063, 0, .068], [.84, .08, -.058, 0, .05], [.856, .048, -.048, 0, .035],
  [.865, .012, -.032, 0, .02],
]

// Plane the mating surfaces flat. The inset strip between castings is the gasket.
function housing(head: T.Group, cast: T.Material, steel: T.Material) {
  function shell(profile: Section[], bottom: number, top: number, finish: T.Material) {
    const geometry = loft(profile, 32, .85, .4).rotateY(-Math.PI / 2)
    const at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) at.setY(i, T.MathUtils.clamp(at.getY(i), bottom, top))
    geometry.computeVertexNormals()
    head.add(new T.Mesh(geometry, finish))
  }
  shell(sections, -.042, .134, cast)
  const frame: Section[] = sections.slice(2, -2).map(([x, half]) => [x, half * .97, -.096, -.058, -.035])
  shell(frame.map(([x, half]) => [x, half * .95, -.048, -.045, -.0425]), -.048, -.0425, shadowGap())
  shell(frame, -.078, -.0485, steel)
  box(head, [-.798, -.087, 0], [.029, .017, .054], rust())
  rod(head, [-.315, .1345, 0], [-.315, .15, 0], .039, steel, 20)
  rod(head, [-.315, .1505, 0], [-.315, .19, 0], .032, shadowGap(), 20)

  const socket = revolve([[.052, -.11], [.068, -.11], [.072, -.104], [.072, -.09],
    [.068, -.085], [.068, -.019], [.073, -.013], [.073, -.001], [0, -.001]], 32, () => Infinity)
  head.add(new T.Mesh(socket.rotateZ(Math.PI / 2), steel))
}

// A tube whose radius falls from `from` to `to` along the curve.
function tapered(curve: T.Curve<T.Vector3>, from: number, to: number) {
  const g = new T.TubeGeometry(curve, 48, 1, 32), at = g.attributes.position, p = new T.Vector3(), v = new T.Vector3()
  const start = curve.getPoint(0).y, length = curve.getLength()
  for (let i = 0; i <= 48; i++) {
    curve.getPointAt(i / 48, p)
    for (let k = 0; k <= 32; k++) {
      const n = i * 33 + k
      v.fromBufferAttribute(at, n).sub(p).multiplyScalar(from + (to - from) * i / 48).add(p)
      g.attributes.uv.setXY(n, k / 32, (start + length * i / 48) / 1.65)
      // TubeGeometry estimates the tangent using a finite step. Seat the first ring exactly.
      at.setXYZ(n, v.x, i === 0 ? start : v.y, v.z)
    }
  }
  return g
}

const prisms = () => canvasMap(384, 128, c => {
  c.fillStyle = '#c9cec8'; c.fillRect(0, 0, 384, 128)
  for (let x = 0; x < 384; x += 8) {
    c.fillStyle = '#abb3ae'
    c.fillRect(x, 0, 2, 128)
    c.fillStyle = '#eef2ec'
    c.fillRect(x + 3, 0, 2, 128)
  }
  for (let y = 8; y < 128; y += 13) { c.fillStyle = '#acb6ae'; c.fillRect(0, y, 384, 2) }
  const r = random(29)
  for (let i = 0; i < 260; i++) {
    c.fillStyle = i % 3 ? '#5a513c60' : '#241f1690'
    c.fillRect(r() * 384, 128 - r() * r() * 70, 1 + r() * 4, 1 + r() * 3)
  }
})

// Height in metres. Seen from the far pavement at either end of the lane road.
export function swanNeckLamp(height = 8) {
  const g = new T.Group()
  const steel = paint(2, '#a7ada8'), cast = paint(3, '#bcc2bb')
  const bend = height * .72
  column(g, height, bend, steel, cast)
  const head = new T.Group()
  head.position.set(-1.78, height * .965, 0)
  head.rotation.z = -.07
  // End the bend square to the socket, with the last control point on its axis.
  const axis = (x: number) => new T.Vector3(x, 0, 0).applyEuler(head.rotation).add(head.position)
  const neck = new T.CurvePath<T.Vector3>()
  const crown = new T.Vector3(-1.09, height * .98, 0)
  neck.add(new T.CubicBezierCurve3(new T.Vector3(0, bend, 0), new T.Vector3(0, height * .91, 0),
    new T.Vector3(-.48, crown.y, 0), crown))
  neck.add(new T.CubicBezierCurve3(crown, new T.Vector3(-1.32, crown.y, 0), axis(.32), axis(.1105)))
  g.add(new T.Mesh(tapered(neck, .088, .052), steel))
  housing(head, cast, steel)
  const rim = revolve([[.25, -.098], [.263, -.098], [.272, -.09], [.272, -.079]], 96, () => Infinity)
  rim.scale(1, 1, .56).translate(-.48, 0, 0)
  head.add(new T.Mesh(rim, shadowGap()))
  const map = prisms()
  const glass = afterDark(new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .0008, emissive: '#e8f0ff', emissiveMap: map, roughness: .12, metalness: .1,
  }),
    '#include <emissivemap_fragment>', 'totalEmissiveRadiance *= lamp * 2.2;')
  // Pressed ribs fade towards the pole of the glass and stop at the retaining rim.
  const lens = new T.SphereGeometry(1, 96, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
  const points = lens.attributes.position
  for (let i = 0; i < points.count; i++) {
    const row = Math.floor(i / 97)
    const rib = (i % 97) % 2 && row > 0 ? .012 : 0
    const ring = row % 2 ? .009 : 0
    const scale = 1 + (rib + ring) * (1 - row / 20)
    points.setXYZ(i, points.getX(i) * scale, points.getY(i) * scale, points.getZ(i) * scale)
  }
  lens.computeVertexNormals()
  const bowl = new T.Mesh(lens, glass)
  bowl.scale.set(.25, .125, .14)
  bowl.position.set(-.48, -.098, 0)
  head.add(bowl)
  g.add(head)
  // The halo and star the lit tube throws in the night view.
  const halo = canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    fade.addColorStop(0, '#ffffffc0'); fade.addColorStop(.25, '#f8faff90')
    fade.addColorStop(.5, '#e8ecff30'); fade.addColorStop(1, '#e8ecff00')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
  })
  const glowCenter = bowl.position.clone().applyEuler(head.rotation).add(head.position)
  glowCenter.y -= .12
  for (const [turn, wide, high] of [[0, 1.2, 1.2], [.3, 1.6, .05], [1.35, 1.6, .05], [2.4, 1.6, .05]]) {
    const material = afterDark(new T.SpriteMaterial({
      map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, rotation: turn,
    }),
      '#include <map_fragment>', 'diffuseColor.a *= lamp * .6;')
    const glow = new T.Sprite(material)
    glow.position.copy(glowCenter)
    glow.scale.set(wide, high, 1)
    g.add(glow)
  }
  g.add(contactShadow(.9, .9, .0005))
  // Kept out of the static batching, which drops sprites.
  g.userData.live = true
  return g
}
