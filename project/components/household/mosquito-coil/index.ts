//<mosquito-coil
import { coilStandWear } from './stand-wear'
//mosquito-coil>
import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { coilEnd, coilHeight, coilReach, joined, sweep, tinted } from './stick'
import { textureURL } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
let label: T.Texture | undefined

// A burning coil on a tin stand, standing on y = 0. Keep it out of batched groups and call drift each frame.
export function mosquitoCoil() {
  const g = new T.Group()
  const r = random(8821)
  // Pressed sawdust paste: dull, speckled and pitted.
  const grain = canvasMap(128, 64, c => {
    c.fillStyle = '#3d5a34'
    c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['#2b4527', '#56744a', '#6f7445', '#1f3320', '#7d8a62'][i % 5]
      c.fillRect(r() * 128, r() * 64, .8 + r() * 2.2, .8 + r() * 1.4)
    }
  })
  const paste = new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: .7, vertexColors: true, roughness: .96 })
  const spot = (a: number, y = coilHeight) => new T.Vector3(Math.cos(a) * coilReach(a), y, Math.sin(a) * coilReach(a))
  const fresh = new T.Color('#ffffff'), toasted = new T.Color('#4a2c18'), burning = coilEnd - .06
  const stick = sweep(420, t => spot(t * burning), t => {
    const uneven = 1 + .035 * Math.sin(t * 211) + .025 * Math.sin(t * 87 + 1)
    return [.0068 * uneven, .0042]
  }, t => fresh.clone().lerp(toasted, T.MathUtils.smoothstep(t * burning, coilEnd - .3, burning)))
  // The broad eye at the middle, slotted to sit on the support.
  const eye = new T.Shape().absarc(0, 0, .0081, 0, Math.PI * 2, false)
  eye.holes.push(new T.Path([[-.0011, -.0037], [-.0011, .0037], [.0011, .0037], [.0011, -.0037]].map(([x, y]) => new T.Vector2(x, y))))
  const head = new T.ExtrudeGeometry(eye, { depth: .0028, bevelThickness: .0004, bevelSize: .0004, bevelSegments: 2, curveSegments: 24 })
  head.rotateX(-Math.PI / 2).translate(0, coilHeight - .0014, 0)
  const uv = head.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 50, uv.getY(i) * 50)
  g.add(joined([stick, tinted(head, fresh)], paste))

  // The ember: a ring of glow broken by the first skin of ash.
  const glows = ['#ff5a10', '#e83206', '#ff8a2a', '#8a2a14', '#77665c'].map(tone => new T.Color(tone))
  const ember = new T.MeshBasicMaterial({ vertexColors: true })
  g.add(new T.Mesh(sweep(6, t => spot(burning + t * .06), () => [.0064, .004], () => glows[Math.floor(r() * glows.length)]), ember))

  // The ash still holding to the end: the stick's own section, shrunk, cracked and beginning to droop.
  const greys = ['#c4c0b6', '#aaa69d', '#d6d2c9', '#918d85'].map(tone => new T.Color(tone)), scorched = new T.Color('#4d4640')
  g.add(new T.Mesh(sweep(30, t => {
    const a = coilEnd + t * .38
    return spot(a, coilHeight - .008 * t * t)
  }, t => {
    const thin = (.82 + r() * .16) * (t > .96 ? .55 : 1) * (Math.abs(t - .55) < .02 ? .7 : 1)
    return [.0064 * thin, .0039 * thin]
  }, t => greys[Math.floor(r() * greys.length)].clone().lerp(scorched, 1 - T.MathUtils.smoothstep(t, 0, .2))),
  new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })))

  // Smoke rises as one thin thread that wavers and spreads: two crossed ribbons, clear at their edges.
  const tip = spot(coilEnd, coilHeight + .0025), steps = 40
  const place = new Float32Array(2 * (steps + 1) * 3 * 3), tone = new Float32Array(2 * (steps + 1) * 3 * 4), quads: number[] = []
  const grey = new T.Color('#b9bcbd')
  for (let k = 0; k < 2; k++) for (let i = 0; i <= steps; i++) for (let j = 0; j < 3; j++) {
    const n = (k * (steps + 1) + i) * 3 + j
    tone.set([grey.r, grey.g, grey.b, 0], n * 4)
    if (i < steps && j < 2) quads.push(n, n + 1, n + 3, n + 1, n + 4, n + 3)
  }
  const thread = new T.BufferGeometry()
  const at = new T.BufferAttribute(place, 3), shade = new T.BufferAttribute(tone, 4)
  thread.setAttribute('position', at)
  thread.setAttribute('color', shade)
  thread.setIndex(quads)
  const smoke = new T.Mesh(thread, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }))
  smoke.frustumCulled = false
  // A tap on the air above the coil should not pick it.
  smoke.raycast = () => {}
  g.add(smoke)
  function drift(time: number) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, sway = t * t * .05, curl = t * .012
      const x = tip.x + sway * Math.sin(time * .9 - t * 8) + curl * Math.sin(time * 2.3 - t * 21)
      const z = tip.z + sway * Math.cos(time * .7 - t * 7) + curl * Math.cos(time * 1.9 - t * 18)
      const y = tip.y + t * .42, wide = .0009 + t * t * .016
      const dense = .42 * (1 - t) ** 1.4 * Math.min(1, t * 14) * (.75 + .25 * Math.sin(t * 29 - time * 4))
      for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) {
        const n = (k * (steps + 1) + i) * 3 + j, off = (j - 1) * wide
        at.setXYZ(n, x + (k ? 0 : off), y, z + (k ? off : 0))
        shade.setW(n, j === 1 ? dense : 0)
      }
    }
    at.needsUpdate = shade.needsUpdate = true
    ember.color.setScalar(.92 + .08 * Math.sin(time * 1.9) * Math.sin(time * .73))
  }
  drift(0)
  //<mosquito-coil
  coilStandWear(g)
  //mosquito-coil>
  return { model: g, drift }
}

// A flat box of ten coils, standing on edge, front towards +Z. `seed` fades and dents each a little.
// One material to a mesh: the street's merging passes drop a box that carries one to each face.
const faces = new Map<number, [T.Material, T.Material]>()
export function coilBox(seed = 0) {
  const g = new T.Group()
  const tone = seed % 3
  let found = faces.get(tone)
  if (!found) {
    const shade = ['#ffffff', '#e4d9c2', '#cfc6b4'][tone]
    if (!label) {
      const file = 'prop-coil-box.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      label = map
    }
    const print = new T.MeshStandardMaterial({ map: label, color: shade, roughness: .62 })
    const card = new T.MeshStandardMaterial({ color: new T.Color('#21603a').multiply(new T.Color(shade)), roughness: .8 })
    faces.set(tone, found = [card, print])
  }
  const body = new T.Mesh(new T.BoxGeometry(.128, .128, .032), found[0])
  body.position.y = .064
  g.add(body)
  for (const s of [1, -1]) {
    const face = new T.Mesh(new T.PlaneGeometry(.127, .127), found[1])
    face.position.set(0, .064, s * .0163)
    face.rotation.y = s > 0 ? 0 : Math.PI
    g.add(face)
  }
  // The end flap's cut line and thumb notch on top.
  box(g, [0, .1283, .006], [.124, .0005, .001], '#0f2a1a')
  rod(g, [0, .1282, .0155], [0, .1287, .0155], .006, '#0f2a1a', 12)
  return g
}
