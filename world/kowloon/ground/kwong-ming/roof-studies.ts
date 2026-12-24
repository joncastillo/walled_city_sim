import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { block, line, mottled, stick, vec } from './roof-kit'

// Rooftop and roadside things studied from reference photographs. Each stands on y = 0 and faces +Z.
// Copies no pixels.

const iron = () => mottled(11, '#2b2a28', '#0e0d0c', '#6d5a46', { size: 128, roughness: .55, metalness: .6 })

// P57 (a cutaway drawing of the City): a red and white sunshade among the pots on a roof.
export function parasol({ deck: withRoof = true } = {}) {
  const all = new T.Group(), r = random(57)
  const cloth = canvasMap(256, 64, c => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ece6da' : '#a81e48'; c.fillRect(i * 32, 0, 32, 64) }
    for (let i = 0; i < 900; i++) { c.fillStyle = '#3a101822'; c.fillRect(r() * 256, r() * 64, 2, 2) }
  })
  const dome = new T.ConeGeometry(.95, .42, 8, 3, true), p = dome.attributes.position
  // Bulge the gores so the canopy reads as stretched cloth over ribs.
  for (let i = 0; i < p.count; i++) {
    const t = .5 - p.getY(i) / .42
    p.setY(i, p.getY(i) + Math.sin(t * Math.PI) * .17)
  }
  dome.computeVertexNormals()
  const top = new T.Group()
  top.add(new T.Mesh(dome, new T.MeshStandardMaterial({ map: cloth, roughness: .8, side: T.DoubleSide, flatShading: true })))
  top.add(new T.LineSegments(new T.EdgesGeometry(dome, 20), new T.LineBasicMaterial({ color: '#4a1020' })))
  top.position.y = 2.05
  top.scale.set(.86, 1.1, .86)
  top.rotation.set(.45, 0, .16)
  all.add(top)
  const dark = iron()
  stick(all, vec(.06, 0, -.1), vec(-.02, 2.3, 0), .022, dark)
  const base = new T.Mesh(new T.CylinderGeometry(.22, .25, .09, 18), mottled(58, '#8f9092', '#484a4c', '#c0c2c2', { size: 64 }))
  base.position.set(.06, .045, -.1)
  all.add(base)
  if (withRoof) drawnRoof(all)
  return all
}

// The roof corner of the drawing, with its washing and figures.
function drawnRoof(all: T.Group) {
  // Washing and two small figures, as the cutaway draws on its roofs.
  const extras = new T.Group()
  const skin = mottled(575, '#e8c0a0', '#a8785a', '#f8e0cc', { size: 32 })
  const tones = ['#d86a78', '#6a98c8', '#e8e4dc', '#88b070'].map((t, i) => mottled(576 + i, t, '#404048', '#ffffff', { size: 32 }))
  stick(extras, vec(-1.9, .75, .2), vec(-.5, .75, -1.1), .012, skin)
  for (let i = 0; i < 4; i++) block(extras, -1.75 + i * .34, .55, .06 - i * .31, .24, .34, .02, tones[i]).rotation.y = .75
  for (const [i, [x, z]] of [[-.6, .7], [-.3, .85]].entries()) {
    block(extras, x, .28, z, .17, .56, .11, tones[i + 1])
    const head = new T.Mesh(new T.SphereGeometry(.09, 12, 8), skin)
    head.position.set(x, .66, z)
    extras.add(head)
  }
  extras.rotation.y = -.6
  all.add(extras)
  // The corner of roof it stands on: a pale deck with a pink rendered edge, a low rail, a hutch and pots.
  const deck = mottled(571, '#c6c8c4', '#8a8e8a', '#e8eae4', { size: 256 })
  const pink = mottled(572, '#c89a96', '#8a5e5a', '#e8c4be', { size: 128 })
  const roofBit = new T.Group()
  block(roofBit, 0, -.12, 0, 4.2, .24, 3, deck)
  block(roofBit, 0, -.72, 0, 4.1, .96, 2.9, pink)
  const rail = mottled(573, '#5a6468', '#22282a', '#98a4a8', { size: 64 })
  for (const z of [1.45, -1.45]) {
    block(roofBit, 0, .08, z, 4.2, .16, .1, deck)
    stick(roofBit, vec(-2.05, .55, z), vec(2.05, .55, z), .025, rail)
    for (let x = -2.05; x <= 2.1; x += .41) stick(roofBit, vec(x, 0, z), vec(x, .55, z), .02, rail)
  }
  block(roofBit, 1.35, .35, -.5, .9, .7, .8, deck)
  block(roofBit, 1.35, .28, -.09, .26, .5, .02, rail)
  const tank = new T.Mesh(new T.CylinderGeometry(.25, .25, .42, 16), mottled(579, '#8aa8b8', '#44606e', '#c8dce4', { size: 64 }))
  tank.position.set(-1.45, .22, -.8)
  roofBit.add(tank)
  for (let x = -1.8; x < 0; x += .3) block(roofBit, x, .16, -1.3, .22, .2, .16, mottled(580, '#7aa858', '#36561e', '#c0dc90', { size: 32 }))
  for (let x = -1.9; x < 2; x += .55) block(roofBit, x, -.6, 1.47, .24, .4, .02, rail)
  block(roofBit, 1.35, .74, -.5, 1, .08, .9, pink)
  for (const [x, z] of [[-1.5, .9], [-1.2, 1.1], [.9, 1]]) {
    const bush = new T.Mesh(new T.IcosahedronGeometry(.22, 1), mottled(574, '#6a9a48', '#2e4a1e', '#b0d080', { size: 64 }))
    bush.position.set(x, .2, z)
    roofBit.add(bush)
  }
  for (const x of [-1.7, 1.8]) { stick(roofBit, vec(x, 0, -1), vec(x, 1.6, -1), .02, rail); stick(roofBit, vec(x - .3, 1.55, -1), vec(x + .3, 1.55, -1), .012, rail) }
  const ink = new T.LineBasicMaterial({ color: '#3a3a40' })
  for (const o of [...roofBit.children]) if (o instanceof T.Mesh && o.geometry.type === 'BoxGeometry') {
    const edges = new T.LineSegments(new T.EdgesGeometry(o.geometry), ink)
    edges.position.copy(o.position)
    roofBit.add(edges)
  }
  roofBit.rotation.y = -.6
  all.add(roofBit)
}

// P02: the road's swan-neck lamps, a tapered post curving over to a cobra head.
export function streetLamp(height = 8) {
  const all = new T.Group()
  const steel = mottled(2, '#8c9096', '#474a50', '#c4c8cc', { size: 128, roughness: .45, metalness: .7 })
  const paleHead = mottled(3, '#b4b8bc', '#6c7074', '#e4e8ec', { size: 64, roughness: .35, metalness: .6 })
  const post = new T.Mesh(new T.CylinderGeometry(.11, .17, height * .72, 14), steel)
  post.position.y = height * .36
  const neck = new T.CubicBezierCurve3(vec(0, height * .72, 0), vec(-.05, height * .97, 0), vec(-.75, height * 1.09, 0), vec(-1.85, height * .945, 0))
  all.add(post, new T.Mesh(new T.TubeGeometry(neck, 40, .13, 12), steel))
  // A soft halo about the lit lens, as the tube shows in the night view.
  const halo = canvasMap(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    g.addColorStop(0, '#ffffffff'); g.addColorStop(.25, '#f8faffe8'); g.addColorStop(.5, '#e8ecff50'); g.addColorStop(1, '#e8ecff00')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  })
  const glow = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  glow.position.set(-2.1, height * .93, .1)
  glow.scale.setScalar(2.1)
  all.add(glow)
  for (const turn of [0, 1.05, 2.1]) {
    const ray = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, rotation: turn + .3 }))
    ray.position.copy(glow.position)
    ray.scale.set(2.6, .1, 1)
    all.add(ray)
  }
  const collar = new T.Mesh(new T.CylinderGeometry(.16, .18, .5, 12), steel)
  collar.position.y = .25
  const head = new T.Mesh(new T.SphereGeometry(.28, 20, 12).scale(1.8, .65, .95), paleHead)
  head.position.set(-2.06, height * .95, 0)
  head.rotation.z = .1
  const lens = new T.Mesh(new T.SphereGeometry(.17, 16, 8, 0, 7, 1.6, 1.6).scale(1.6, 1, .95), new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 2.4 }))
  lens.position.set(-2.1, height * .945, 0)
  // Clamp bands up the post and the glass bowl hung under the head.
  for (const at of [.22, .48, .7]) {
    const band = new T.Mesh(new T.CylinderGeometry(.17 - at * .06, .17 - at * .06, .09, 14), steel)
    band.position.y = height * at
    all.add(band)
  }
  const bowl = new T.Mesh(new T.SphereGeometry(.19, 16, 10, 0, 7, 1.57, 1.6).scale(1.5, 1.15, 1), new T.MeshStandardMaterial({ color: '#e8f0ff', emissive: '#d8e4ff', emissiveIntensity: 1.4, roughness: .15 }))
  bowl.position.set(-2.12, height * .94, 0)
  all.add(collar, head, lens, bowl)
  return all
}
