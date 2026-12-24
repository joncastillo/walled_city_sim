import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Two hooded steel letter boxes on a wall beside a gate post, the lower one padlocked (P10, left edge).
// It faces +z with the wall face at z = 0; y = 0 is midway between the boxes and x = 0 their centre.
export function letterBoxes(o: T.Object3D, { seed = 73, label = '信箱', post = true, upper = '', lift = .1 }: { seed?: number, label?: string, post?: boolean, upper?: string, lift?: number } = {}) {
  const r = random(seed)
  const paint = (s: number, base: string, mark?: (c: CanvasRenderingContext2D) => void) => {
    const map = canvasMap(256, 384, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 384)
      for (let i = 0; i < 80; i++) {
        const x = q() * 256, y = q() * 384, R = 4 + q() * q() * 60, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, i % 3 ? 'rgba(16,14,24,.3)' : 'rgba(214,216,236,.2)'); g.addColorStop(1, 'rgba(80,80,90,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(12,10,18,.4)' : 'rgba(225,225,245,.22)'; c.fillRect(q() * 256, q() * 384, 2, 2) }
      mark?.(c)
    })
    // A low self-lit floor: these fronts face a wall that takes almost no light.
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .5, metalness: .25,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
  }
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
    return part
  }
  const steel = paint(seed, '#7c848c'), dark = new T.MeshStandardMaterial({ color: '#15131c', roughness: .7 }), bright = new T.MeshStandardMaterial({ color: '#c2c4d0', roughness: .35, metalness: .6, emissive: '#c2c4d0', emissiveIntensity: lift * .5 })
  // The hoods take the weather: grey dust and grit on top, rust breaking out along the folds, rain tracks.
  // Their folded geometry is mapped in metres, so the sheet repeats every quarter metre or so.
  const sheet = paint(seed + 3, '#646a6c', c => {
    const q = random(seed + 13)
    for (let i = 0; i < 46; i++) {
      const x = q() * 256, y = q() * 384, R = 3 + q() * q() * 26
      for (const [fill, k] of [['rgba(128,84,46,.55)', 1.5], [i % 3 ? '#4a2a18' : '#76441f', .8]] as const) {
        c.fillStyle = fill; c.beginPath()
        for (let a = 0; a < 9; a++) { const d = R * k * (.5 + q() * .8); c.lineTo(x + Math.cos(a * .7) * d, y + Math.sin(a * .7) * d) }
        c.fill()
      }
      c.fillStyle = 'rgba(112,60,26,.35)'; c.fillRect(x, y, 2 + q() * 4, R * 4)
    }
    for (let i = 0; i < 1800; i++) { c.fillStyle = i % 3 ? 'rgba(58,48,34,.6)' : 'rgba(186,174,146,.45)'; c.fillRect(q() * 256, q() * 384, 1 + q() * 3, 1 + q() * 3) }
  })
  sheet.map!.wrapS = sheet.map!.wrapT = T.RepeatWrapping
  sheet.map!.repeat.set(4, 4)
  sheet.side = T.DoubleSide
  const rusted = new T.MeshStandardMaterial({ color: '#63351c', roughness: .8, metalness: .3, emissive: '#63351c', emissiveIntensity: lift })
  const box = (y: number, h: number, face: T.Material) => {
    slab(0, y, .045, .166, h, .09, steel)
    slab(0, y, .092, .161, h - .008, .004, face)
    // A hood folded from one sheet: pitched top, a turned-down lip and two closing cheeks.
    const profile = new T.Shape([[0, .052], [.15, .012], [.15, -.014], [.142, -.014], [.142, .004], [0, .04]].map(([d, up]) => new T.Vector2(d, up)))
    const hood = new T.Group(); hood.position.set(-.004, y + h / 2 - .004, .004); hood.rotation.z = -.13; o.add(hood)
    const fold = new T.Mesh(new T.ExtrudeGeometry(profile, { depth: .24, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), sheet)
    fold.rotation.y = -Math.PI / 2; fold.position.x = .12; hood.add(fold)
    for (const x of [-.12, .12]) {
      const cheek = new T.Mesh(new T.ShapeGeometry(new T.Shape([[0, .046], [.15, .006], [.15, -.012], [0, -.02]].map(([d, up]) => new T.Vector2(d, up)))), sheet)
      cheek.rotation.y = -Math.PI / 2; cheek.position.x = x; hood.add(cheek)
    }
    slab(-.004, y + h / 2 - .014, .158, .246, .007, .007, bright).rotation.z = -.13
    // The lip is rubbed bright only in places; rust holds along the rest of it.
    for (let x = -.105; x < .09; x += .055 + r() * .08) slab(x, y + h / 2 - .014 - x * .13, .1622, .006 + r() * r() * .04, .0075, .0012, rusted).rotation.z = -.13
    // Rubbed pale edges round the face, and four screws.
    for (const x of [-.081, .081]) slab(x, y, .095, .006, h, .004, bright)
    slab(0, y - h / 2 + .003, .095, .166, .006, .004, bright)
    for (const [x, up] of [[-.06, .38], [.06, .38], [-.06, -.4], [.06, -.4]]) { const screw = new T.Mesh(new T.SphereGeometry(.007, 8, 6), bright); screw.position.set(x, y + up * h, .096); o.add(screw) }
  }
  // Each tenant paints their own door: faded green above, old red oxide below, both chipped back to rust.
  const chips = (c: CanvasRenderingContext2D, s: number) => {
    const q = random(s)
    for (let i = 0; i < 90; i++) {
      const x = i % 2 ? q() * 256 : (i % 4 ? 256 : 0) + (q() - .5) * 26, y = q() * 384
      c.fillStyle = i % 3 ? 'rgba(106,54,22,.9)' : 'rgba(168,166,150,.75)'; c.beginPath(); c.ellipse(x, y, 1 + q() * q() * 9, 1 + q() * q() * 14, q(), 0, 7); c.fill()
    }
    for (let i = 0; i < 22; i++) { c.fillStyle = 'rgba(96,48,18,' + (.2 + q() * .3) + ')'; c.fillRect(q() * 256, q() * 384, 2, 14 + q() * 70) }
  }
  const lettering = (c: CanvasRenderingContext2D, text: string, y: number) => {
    c.textAlign = 'center'; c.font = 'bold 82px "KaiTi", "DFKai-SB", "Noto Serif CJK TC", serif'
    c.fillStyle = 'rgba(20,16,10,.6)'; c.fillText(text, 134, y + 4)
    c.fillStyle = '#e4dcc0'; c.fillText(text, 130, y)
  }
  box(.245, .31, paint(seed + 1, '#5f7a68', c => { chips(c, seed + 11); if (upper) lettering(c, upper, 230) }))
  box(-.215, .34, paint(seed + 2, '#8a4a40', c => {
    chips(c, seed + 12)
    // Four pierced squares to see whether anything has come, and the painted house number.
    for (const x of [98, 158]) { for (const [dx, dy] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) { c.fillStyle = '#d9c9a8'; c.beginPath(); c.arc(x + dx, 219 + dy, 15, 0, 7); c.fill(); c.fillStyle = '#0d0c14'; c.beginPath(); c.arc(x + dx + 1, 220 + dy, 12, 0, 7); c.fill() } }
    lettering(c, label, 346)
  }))
  // Posting slots under riveted brass plates with their sprung flaps.
  const brassed = new T.MeshStandardMaterial({ color: '#b4924e', roughness: .3, metalness: .7, emissive: '#b4924e', emissiveIntensity: lift })
  const slot = (x: number, y: number, w: number) => {
    slab(x, y, .0965, w, .032, .005, brassed)
    slab(x, y + .002, .0995, w - .018, .009, .002, dark)
    const flap = slab(x, y + .011, .103, w - .014, .013, .003, brassed)
    flap.rotation.x = -.5
    for (const s of [-1, 1]) { const rivet = new T.Mesh(new T.SphereGeometry(.0042, 8, 6), bright); rivet.position.set(x + s * (w / 2 - .005), y, .099); o.add(rivet) }
  }
  slot(0, .325, .122)
  slot(.038, -.108, .08)
  // A letter and a folded bill left half posted.
  const paper = (c: string) => new T.MeshStandardMaterial({ roughness: .8, color: '#c8c4b8', map: canvasMap(128, 64, g => {
    g.fillStyle = c; g.fillRect(0, 0, 128, 64)
    g.fillStyle = 'rgba(60,40,30,.55)'
    for (let i = 0; i < 4; i++) g.fillRect(14, 12 + i * 11, 40 + r() * 60, 2)
    g.fillStyle = '#8a3b30'; g.fillRect(100, 8, 18, 22)
  }) })
  slab(-.012, .298, .107, .085, .05, .0015, paper('#d9d2bc')).rotation.set(.28, 0, -.09)
  slab(.047, -.132, .108, .042, .046, .0015, paper('#b9c4c2')).rotation.set(.3, 0, .14)
  // Card holder for the tenant's flat number, a keyhole, and the hinges of each door.
  slab(0, .205, .0965, .09, .048, .004, brassed)
  const card = new T.Mesh(new T.PlaneGeometry(.076, .036), new T.MeshStandardMaterial({ roughness: .7, map: canvasMap(152, 72, g => {
    g.fillStyle = '#d5ccae'; g.fillRect(0, 0, 152, 72)
    g.fillStyle = '#26210f'; g.textAlign = 'center'; g.font = 'bold 40px "KaiTi", "Noto Serif CJK TC", serif'; g.fillText('\u4e8c\u6a13 B', 76, 50)
  }) }))
  card.position.set(0, .205, .0992); o.add(card)
  for (const [x, y] of [[.045, .14], [-.05, -.3]]) {
    const escutcheon = new T.Mesh(new T.CylinderGeometry(.012, .013, .006, 16).rotateX(Math.PI / 2), brassed)
    escutcheon.position.set(x, y, .097); o.add(escutcheon)
    slab(x, y - .002, .1005, .003, .011, .001, dark)
  }
  for (const y of [.15, .34, -.13, -.31]) {
    const knuckle = new T.Mesh(new T.CylinderGeometry(.0055, .0055, .045, 8), bright)
    knuckle.position.set(-.082, y, .096); o.add(knuckle)
  }
  // Hasp, a short chain and the padlock, down the opening side of the lower door.
  slab(.072, -.17, .1, .03, .022, .012, bright)
  for (let i = 0; i < 4; i++) {
    const link = new T.Mesh(new T.TorusGeometry(.008, .0026, 6, 12), bright)
    link.position.set(.072 + (r() - .5) * .006, -.184 - i * .013, .108)
    link.rotation.y = i % 2 ? 1.3 : 0
    o.add(link)
  }
  const body = new T.Mesh(new T.CylinderGeometry(.019, .019, .018, 18).rotateX(Math.PI / 2), brassed); body.position.set(.072, -.252, .112); o.add(body)
  const shackle = new T.Mesh(new T.TorusGeometry(.012, .0036, 6, 14, Math.PI), bright); shackle.position.set(.072, -.236, .112); o.add(shackle)
  slab(.072, -.256, .122, .004, .01, .002, dark)
  // A red rubber band of old circulars tucked behind the hasp.
  slab(-.052, -.112, .104, .036, .09, .006, paper('#c9b98e')).rotation.z = .16
  slab(-.047, -.118, .11, .032, .082, .004, paper('#d6cfbd')).rotation.z = .06
  slab(-.05, -.122, .114, .044, .008, .003, new T.MeshStandardMaterial({ color: '#8c2e24', roughness: .6 }))
  // The chalked figure on the wall above.
  const chalked = new T.Mesh(new T.PlaneGeometry(.08, .12), new T.MeshStandardMaterial({ transparent: true, map: canvasMap(64, 96, c => { c.font = '80px "Segoe Print", cursive'; c.fillStyle = 'rgba(206,208,224,.3)'; c.fillText('9', 14, 74) }) }))
  chalked.position.set(-.07, .52, .004); o.add(chalked)
  // Contact with the jamb: the shade each hood and box throws on it, and the rust its fixings have wept.
  const wall = (w: number, h: number, x: number, y: number, z: number, paint: (c: CanvasRenderingContext2D, q: () => number) => void) => {
    const q = random(seed + 40 + Math.round(y * 100))
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .85, map: canvasMap(128, 256, c => paint(c, q)) }))
    m.position.set(x, y, z)
    o.add(m)
  }
  for (const [y, h] of [[.245, .31], [-.215, .34]]) {
    wall(.29, h + .19, .016, y - .03, .0012, c => {
      c.filter = 'blur(9px)'; c.fillStyle = 'rgba(2,2,5,.72)'; c.fillRect(34, 24, 78, 214); c.fillRect(8, 22, 118, 40); c.filter = 'none'
    })
    wall(.17, .14, 0, y - h / 2 - .07, .0016, (c, q) => {
      for (const x of [14, 30, 98, 112, 56, 70]) {
        const long = 60 + q() * 190, g = c.createLinearGradient(0, 0, 0, long)
        g.addColorStop(0, 'rgba(146,82,38,.85)'); g.addColorStop(1, 'rgba(146,82,38,0)')
        c.fillStyle = g; c.fillRect(x + q() * 8, 0, 2 + q() * 5, long)
      }
    })
  }
  // Rivets hold each hood's folded ends.
  for (const [y, h] of [[.245, .31], [-.215, .34]]) for (const x of [-.096, .09]) {
    const rivet = new T.Mesh(new T.SphereGeometry(.0055, 8, 6), bright)
    rivet.position.set(x, y + h / 2 - .02 - x * .13, .16); o.add(rivet)
  }
  // A bell lead is stapled down the jamb, slack between the staples.
  const lead = [[-.135, .72, .012], [-.122, .45, .02], [-.138, .2, .01], [-.118, -.06, .022], [-.134, -.34, .01], [-.108, -.55, .016], [-.128, -.8, .01]]
  o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(lead.map(p => new T.Vector3(...p))), 60, .0055, 7), new T.MeshStandardMaterial({ color: '#6d6a62', roughness: .55 })))
  for (const [x, y] of [[-.138, .2], [-.134, -.34], [-.122, .45]]) slab(x, y, .016, .022, .008, .008, bright)
  // Bracket between the boxes, screwed to the jamb, and the drip of paint beneath.
  slab(0, .02, .016, .05, .13, .012, steel)
  for (const y of [-.01, .05]) { const screw = new T.Mesh(new T.SphereGeometry(.006, 8, 6), bright); screw.position.set(0, y, .024); o.add(screw) }
  slab(-.11, .25, .02, .025, .3, .04, dark)
  if (!post) return
  // The post and lock rail of the gate to the right.
  slab(.15, 0, -.005, .07, 1.7, .03, dark)
  slab(.185, 0, .01, .022, 1.7, .04, bright)
  slab(.225, 0, -.01, .05, 1.7, .03, dark)
  for (const y of [-.36, -.45, -.56]) { slab(.195, y, .04, .04, .022, .02, dark); slab(.212, y - .02, .045, .012, .03, .012, bright) }
}
