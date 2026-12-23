import * as T from 'three'
import { road } from './road-plan'
import { kit, tone } from './road-shops'

// Kerbside things copied from two 1980s photographs of Tung Tau Tsuen Road (scene database P03 and P06): a red pillar
// hydrant, traffic signals with a banded kerb post and an orange litter bin beside them, the KENT box sign of a
// tobacco store on its own post, and buckets, cartons and a red bag left at the kerb. Sizes are judged by eye against
// people in the photographs. Where each one stands along the road is invented.
type Block = { x: number, z: number, hw: number, hd: number }

function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  return map
}

// The swan-neck pillar hydrant of P06: a flared foot, a collar, a tapering barrel and a fat head bent over to one
// side, ending in a flanged, capped outlet. Its mouth points along -x.
function hydrant() {
  const g = new T.Group(), k = kit(g)
  const red = new T.MeshStandardMaterial({ roughness: .5, map: drawn(128, 128, c => {
    c.fillStyle = '#b8391f'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 80; i++) { c.fillStyle = i % 3 ? 'rgba(70,16,8,.2)' : 'rgba(255,170,130,.16)'; c.fillRect((i * 43) % 128, (i * 71) % 128, 1 + i % 4, 2 + i % 11) }
    // Chips to bare iron and a dusty foot.
    for (let i = 0; i < 10; i++) { c.fillStyle = 'rgba(58,44,38,.75)'; c.fillRect((i * 59) % 122, (i * 37) % 122, 2 + i % 5, 2 + i % 3) }
    const dust = c.createLinearGradient(0, 128, 0, 100); dust.addColorStop(0, 'rgba(150,140,120,.45)'); dust.addColorStop(1, 'rgba(150,140,120,0)'); c.fillStyle = dust; c.fillRect(0, 100, 128, 28)
  }) })
  const profile: [number, number][] = [[0, 0], [.175, 0], [.17, .03], [.13, .13], [.118, .16], [.135, .165], [.135, .2], [.112, .205], [.1, .3], [.094, .48]]
  k.add(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 20), red, 0, 0, 0)
  // The bent head: a quarter turn from upright to level.
  const turn = new T.QuadraticBezierCurve3(new T.Vector3(0, .46, 0), new T.Vector3(0, .64, 0), new T.Vector3(-.17, .64, 0))
  k.add(new T.TubeGeometry(turn, 10, .105, 14), red, 0, 0, 0)
  const crown = k.add(new T.SphereGeometry(.118, 14, 10), red, -.02, .63, 0); crown.scale.set(1.15, .95, 1)
  const flange = k.tube(red, -.18, .64, 0, .128, .128, .03); flange.rotation.z = Math.PI / 2
  const cap = k.tube(red, -.215, .64, 0, .085, .095, .05); cap.rotation.z = Math.PI / 2
  const nut = k.box(red, -.25, .64, 0, .03, .045, .045); nut.rotation.x = .6
  // A lug on the barrel for the chain and the small valve boss on the back of the head.
  k.box(red, 0, .36, -.1, .05, .06, .04)
  const boss = k.tube(red, .06, .66, 0, .04, .04, .06); boss.rotation.z = Math.PI / 2
  return g
}

// A three-light signal head on a plain post, facing -x.
function signal(lit: 0 | 1 | 2) {
  const g = new T.Group(), k = kit(g), post = enamel('#6a706e', .55), black = enamel('#232524', .55)
  k.tube(post, 0, 1.6, 0, .055, .065, 3.2)
  k.add(turned([[0, 0], [.13, 0], [.125, .06], [.085, .09], [.08, .42], [.066, .47]]), post, 0, 0, 0)
  k.box(black, -.08, .26, 0, .012, .24, .07)
  k.tube(post, 0, 3.22, 0, .068, .068, .05)
  // The case in three stacked sections, on two brackets, with the cable run into its foot.
  for (let i = 0; i < 3; i++) k.add(new RoundedBoxGeometry(.2, .29, .32, 2, .035), black, -.14, 3.05 - i * .3, 0)
  k.box(black, -.14, 3.215, 0, .16, .04, .26)
  for (const y of [3.0, 2.5]) k.box(post, -.03, y, 0, .1, .05, .09)
  k.add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.055, 2.0, .02), new T.Vector3(.07, 2.3, .04), new T.Vector3(-.02, 2.3, .09), new T.Vector3(-.12, 2.34, .05)]), 20, .011, 6), black, 0, 0, 0)
  const colours = ['#e33a2a', '#e8a22a', '#3fc26a']
  for (let i = 0; i < 3; i++) {
    const on = i === lit, y = 3.05 - i * .3
    // Ribbed glass: dark and glossy unless lit.
    const lens = k.add(new T.SphereGeometry(.096, 20, 8, 0, Math.PI * 2, 0, .9), new T.MeshStandardMaterial({ color: on ? colours[i] : new T.Color(colours[i]).multiplyScalar(.09), roughness: .15, metalness: .1, emissive: colours[i], emissiveIntensity: on ? 1.4 : 0 }), -.21, y, 0)
    lens.rotation.z = Math.PI / 2
    lens.scale.y = .55
    k.add(new T.TorusGeometry(.1, .012, 6, 24).rotateY(Math.PI / 2), black, -.243, y, 0)
    // A long visor over the top half, lower at its tip.
    const hood = k.add(new T.CylinderGeometry(.112, .125, .2, 18, 1, true, -.25, Math.PI + .5), new T.MeshStandardMaterial({ color: '#141514', roughness: .7, side: T.DoubleSide }), -.34, y - .004, 0)
    hood.rotation.z = Math.PI / 2
  }
  return g
}

// The short post at the corner of the pavement: white above, yellow below.
// A square column with rounded corners, standing on the ground: the plan is side by deep, the height is given.
function column(side: number, deep: number, round: number, height: number) {
  const s = new T.Shape(), x = side / 2, z = deep / 2
  s.moveTo(-x + round, -z); s.lineTo(x - round, -z); s.quadraticCurveTo(x, -z, x, -z + round); s.lineTo(x, z - round); s.quadraticCurveTo(x, z, x - round, z)
  s.lineTo(-x + round, z); s.quadraticCurveTo(-x, z, -x, z - round); s.lineTo(-x, -z + round); s.quadraticCurveTo(-x, -z, -x + round, -z)
  return new T.ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2)
}

// The fat kerb marker of P03: a square concrete post a third of a metre wide, yellow below and white above, scuffed
// where bumpers have caught it.
function kerbPost() {
  const g = new T.Group(), k = kit(g), side = .3
  const paint = (colour: string, seed: number) => new T.MeshStandardMaterial({ roughness: .85, map: drawn(128, 128, c => {
    c.fillStyle = colour; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 70; i++) { const u = (i * 53 + seed * 17) % 128, v = (i * 31 + seed * 7) % 128; c.fillStyle = i % 3 ? 'rgba(40,34,26,.16)' : 'rgba(255,255,245,.14)'; c.fillRect(u, v, 2 + i % 9, 1 + i % 3) }
    // Chips down to the grey concrete and a dirty foot.
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(120,116,108,.8)'; c.fillRect((i * 41 + seed * 29) % 120, (i * 67 + seed) % 120, 3 + i % 6, 2 + i % 4) }
    const foot = c.createLinearGradient(0, 128, 0, 96); foot.addColorStop(0, 'rgba(30,26,20,.5)'); foot.addColorStop(1, 'rgba(30,26,20,0)'); c.fillStyle = foot; c.fillRect(0, 96, 128, 32)
  }) })
  k.add(column(side, side, .05, .58), paint('#cf9c22', 3), 0, 0, 0)
  k.add(column(side, side, .05, .46), paint('#e2dfd4', 5), 0, .58, 0)
  k.add(column(side - .04, side - .04, .06, .03), paint('#d6d3c8', 7), 0, 1.04, 0)
  return g
}

// The orange street bin of P03: a boxy body with rounded corners, a hooded top with a dark mouth on the road side and
// on the pavement side, on a steel post. The white panel's lettering cannot be read in the photograph and is left off.
function litterBin() {
  const g = new T.Group(), k = kit(g), orange = new T.MeshStandardMaterial({ roughness: .55, map: drawn(128, 128, c => {
    c.fillStyle = '#d4601c'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(60,24,8,.14)' : 'rgba(255,214,170,.12)'; c.fillRect((i * 47) % 128, (i * 29) % 128, 1 + i % 3, 6 + i % 20) }
    // Sun-bleached shoulders and a grimy lower edge.
    const fade = c.createLinearGradient(0, 0, 0, 128); fade.addColorStop(0, 'rgba(255,220,180,.2)'); fade.addColorStop(.3, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(40,20,8,.35)'); c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
  }) })
  const dark = tone('#141312', .95), steel = tone('#4a4c4a', .6, 2)
  k.tube(steel, 0, .2, .12, .03, .03, .4)
  k.tube(steel, 0, .01, .12, .09, .09, .02)
  k.add(column(.44, .36, .07, .56), orange, 0, .2, 0)
  // The hood: a short wall with the mouths, then a rounded cap.
  k.add(column(.46, .38, .08, .16), orange, 0, .76, 0)
  const cap = k.add(new T.CylinderGeometry(.19, .19, .46, 16, 1, false, 0, Math.PI), orange, 0, .92, 0)
  cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.scale.set(1, 1, .55)
  for (const s of [-1, 1]) {
    k.box(dark, 0, .84, s * .186, .3, .1, .012)
    k.box(orange, 0, .9, s * .2, .34, .02, .05) // a lip over each mouth
  }
  k.box(tone('#ece7d6', .8, 2), 0, .5, -.183, .26, .16, .008)
  k.box(tone('#b9521a', .6), 0, .21, 0, .46, .03, .38)
  return g
}

// The store's lit box sign: a red band with the store's name over the KENT mark, as lettered in the photograph.
function kentSign() {
  const g = new T.Group(), k = kit(g), iron = tone('#4a4c4a', .6)
  const face = () => new T.MeshStandardMaterial({ roughness: .5, emissive: '#2a2824', map: drawn(512, 410, c => {
    c.fillStyle = '#ece9df'; c.fillRect(0, 0, 512, 410)
    c.fillStyle = '#b3261e'; c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#f4efe2'; c.font = '700 64px "SignBrushEstate", "KaiTi", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'\u{69ae}\u{767c}\u{58eb}\u{591a}'].forEach((ch, i) => c.fillText(ch, 86 + i * 113, 50))
    // The crest: a small gold and blue castle mark over the name.
    c.fillStyle = '#23356a'; c.fillRect(226, 122, 60, 62)
    c.fillStyle = '#c9a040'; c.fillRect(234, 130, 44, 46); c.fillStyle = '#23356a'; c.fillRect(244, 142, 24, 26)
    c.fillStyle = '#1b1a18'; c.font = '700 132px "Arial", "Helvetica", sans-serif'
    ;[...'KENT'].forEach((ch, i) => c.fillText(ch, 94 + i * 108, 290))
    c.strokeStyle = '#8f8c82'; c.lineWidth = 6; c.strokeRect(3, 3, 506, 404)
  }) })
  k.tube(iron, 0, 2.5, 0, .05, .06, 5)
  const box = new T.Mesh(new T.BoxGeometry(.18, 1.2, 1.5), [face(), face(), iron, iron, iron, iron])
  box.position.set(0, 4.1, .92)
  g.add(box)
  for (const y of [3.62, 4.58]) k.box(iron, 0, y, .1, .04, .04, .2)
  const stay = k.box(iron, 0, 4.86, .5, .02, .02, 1.05); stay.rotation.x = -.32
  return g
}

// What the store left at the kerb: buckets, cartons, a foam box and a red carrier bag.
function clutter() {
  const g = new T.Group(), k = kit(g), card = tone('#a8885a', 1, 3)
  for (const [x, colour] of [[-.55, '#2f5f9a'], [-.2, '#b3261e']] as const) {
    const side = k.tube(tone(colour, .5), x, .15, 0, .15, .12, .3, true)
    ;(side.material as T.Material).side = T.DoubleSide
    k.tube(tone(colour, .5), x, .01, 0, .12, .12, .02)
  }
  k.box(card, .2, .14, .02, .4, .28, .3); k.box(card, .2, .4, .0, .36, .24, .28)
  k.box(tone('#e9e7de', .9, 2), .62, .11, -.01, .34, .22, .26)
  const bag = k.add(new T.SphereGeometry(.14, 12, 8), tone('#c22a22', .4), .95, .1, .02)
  bag.scale.set(1, .75, .9)
  return g
}

export function roadKerbside(root: T.Group, blockers: Block[], low: boolean) {
  const group = new T.Group()
  group.name = 'road-kerbside'
  const left: string[] = (globalThis as { roadKerbsideLeftOut?: string[] }).roadKerbsideLeftOut = []
  // Stand a thing at the first clear spot from x eastward, clear of the alley mouth, or leave it out.
  const stand = (model: T.Object3D, name: string, x: number, z: number, hw: number, hd: number, yaw = 0) => {
    for (let step = 0; step < 10; step++) {
      const px = x + step * .6
      if (Math.abs(px) < 3.2 || blockers.some(b => Math.abs(b.x - px) < b.hw + hw + .05 && Math.abs(b.z - z) < b.hd + hd + .05)) continue
      blockers.push({ x: px, z, hw, hd })
      model.position.set(px, z > road.kerb && z < 0 || z < road.farKerb ? .09 : 0, z)
      model.rotation.y = yaw
      model.name = name
      group.add(model)
      return
    }
    // Left out, and named so a capture script can report it: the kerb is full here.
    left.push(name + ' near x ' + x + ': ' + blockers.filter(b => Math.abs(b.x - x) < 8 && Math.abs(b.z - z) < 2).map(b => [b.x, b.z, b.hw, b.hd].map(n => +n.toFixed(1)).join(' ')).join(' | '))
  }
  const kerb = road.kerb + .28
  stand(hydrant(), 'road-hydrant', 29.4, kerb, .16, .16)
  stand(signal(0), 'road-signal-city', 37.6, kerb, .12, .12)
  stand(signal(0), 'road-signal-estate', 36.2, road.farKerb - .35, .12, .12, Math.PI)
  stand(kerbPost(), 'road-kerb-post', 38.4, kerb, .16, .16)
  stand(kentSign(), 'road-kent-sign', 28.2, kerb, .09, .09)
  if (!low) {
    stand(litterBin(), 'road-litter-bin', 36.85, kerb + .02, .26, .2)
    stand(clutter(), 'road-kerb-clutter', -27.5, road.kerb - .28, 1.1, .2)
    stand(hydrant(), 'road-hydrant-estate', -31, road.farKerb - .3, .16, .16, Math.PI)
    stand(litterBin(), 'road-litter-bin-estate', -1.5 - 3, road.farKerb - .34, .26, .2, Math.PI)
  }
  root.add(group)
}
