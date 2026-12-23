import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Two hooded steel letter boxes on a wall beside a gate post, the lower one padlocked (P10, left edge).
// It faces +z with the wall face at z = 0; y = 0 is midway between the boxes and x = 0 their centre.
export function letterBoxes(o: T.Object3D, { seed = 73, label = '信箱', post = true, upper = '' }: { seed?: number, label?: string, post?: boolean, upper?: string } = {}) {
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
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .55, metalness: .3 })
  }
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
    return part
  }
  const steel = paint(seed, '#6b6e7a'), dark = new T.MeshStandardMaterial({ color: '#15131c', roughness: .7 }), bright = new T.MeshStandardMaterial({ color: '#c2c4d0', roughness: .35, metalness: .6 })
  const box = (y: number, h: number, face: T.Material) => {
    slab(0, y, .045, .166, h, .09, steel)
    slab(0, y, .092, .161, h - .008, .004, face)
    // A hood folded from one sheet: pitched top, a turned-down lip and two closing cheeks.
    const profile = new T.Shape([[0, .052], [.15, .012], [.15, -.014], [.142, -.014], [.142, .004], [0, .04]].map(([d, up]) => new T.Vector2(d, up)))
    const hood = new T.Group(); hood.position.set(-.004, y + h / 2 - .004, .004); hood.rotation.z = -.13; o.add(hood)
    const fold = new T.Mesh(new T.ExtrudeGeometry(profile, { depth: .24, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), steel)
    fold.rotation.y = -Math.PI / 2; fold.position.x = .12; hood.add(fold)
    for (const x of [-.12, .12]) {
      const cheek = new T.Mesh(new T.ShapeGeometry(new T.Shape([[0, .046], [.15, .006], [.15, -.012], [0, -.02]].map(([d, up]) => new T.Vector2(d, up)))), steel)
      cheek.rotation.y = -Math.PI / 2; cheek.position.x = x; steel.side = T.DoubleSide; hood.add(cheek)
    }
    slab(-.004, y + h / 2 - .014, .158, .246, .007, .007, bright).rotation.z = -.13
    // Rubbed pale edges round the face, and four screws.
    for (const x of [-.081, .081]) slab(x, y, .095, .006, h, .004, bright)
    slab(0, y - h / 2 + .003, .095, .166, .006, .004, bright)
    for (const [x, up] of [[-.06, .38], [.06, .38], [-.06, -.4], [.06, -.4]]) { const screw = new T.Mesh(new T.SphereGeometry(.007, 8, 6), bright); screw.position.set(x, y + up * h, .096); o.add(screw) }
  }
  box(.245, .31, paint(seed + 1, '#777a86', upper ? c => { c.fillStyle = 'rgba(30,28,70,.8)'; c.textAlign = 'center'; c.font = 'bold 62px "KaiTi", "DFKai-SB", serif'; c.fillText(upper, 130, 230) } : undefined))
  box(-.215, .34, paint(seed + 2, '#6e717e', c => {
    // Four pierced squares and the faded characters.
    c.fillStyle = '#0d0c14'
    for (const x of [98, 158]) { for (const [dx, dy] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) { c.beginPath(); c.arc(x + dx, 258 + dy, 14, 0, 7); c.fill() } c.fillStyle = '#8b8ea6'; c.beginPath(); c.arc(x, 258, 8, 0, 7); c.fill(); c.fillStyle = '#0d0c14' }
    c.fillStyle = 'rgba(30,28,70,.8)'; c.textAlign = 'center'; c.font = 'bold 62px "KaiTi", "DFKai-SB", serif'; c.fillText(label, 130, 346)
  }))
  // Posting slots under riveted brass plates with their sprung flaps.
  const brassed = new T.MeshStandardMaterial({ color: '#9a7d45', roughness: .34, metalness: .75 })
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
  const paper = (c: string) => new T.MeshStandardMaterial({ roughness: .8, map: canvasMap(128, 64, g => {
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
  // Hasp, chain and padlock.
  slab(-.004, -.07, .1, .05, .03, .012, dark)
  for (let i = 0; i < 9; i++) {
    const link = new T.Mesh(new T.TorusGeometry(.008, .0028, 6, 12), bright)
    link.position.set(-.006 + (r() - .5) * .008, -.085 - i * .016, .108)
    link.rotation.y = i % 2 ? 1.3 : 0
    o.add(link)
  }
  slab(-.012, -.245, .11, .036, .05, .026, dark)
  // A knot of rag and string left tied to the hasp.
  const rag = new T.MeshStandardMaterial({ color: '#34302e', roughness: 1 })
  for (let i = 0; i < 26; i++) slab(-.006 + (r() - .5) * .036, -.1 - r() * r() * .1, .112 + r() * .008, .008 + r() * .012, .012 + r() * .03, .006, rag).rotation.z = (r() - .5) * 1.4
  // The padlock body with its shackle, and a chalked figure on the wall above.
  slab(-.01, -.222, .112, .042, .034, .02, steel)
  const shackle = new T.Mesh(new T.TorusGeometry(.015, .004, 6, 14, Math.PI), bright); shackle.position.set(-.01, -.205, .112); o.add(shackle)
  const chalked = new T.Mesh(new T.PlaneGeometry(.08, .12), new T.MeshStandardMaterial({ transparent: true, map: canvasMap(64, 96, c => { c.font = '80px "Segoe Print", cursive'; c.fillStyle = 'rgba(206,208,224,.3)'; c.fillText('9', 14, 74) }) }))
  chalked.position.set(-.07, .52, .004); o.add(chalked)
  // Bracket between the boxes and the drip of paint beneath.
  slab(0, .02, .03, .07, .13, .03, steel)
  slab(-.11, .25, .02, .025, .3, .04, dark)
  if (!post) return
  // The post and lock rail of the gate to the right.
  slab(.15, 0, -.005, .07, 1.7, .03, dark)
  slab(.185, 0, .01, .022, 1.7, .04, bright)
  slab(.225, 0, -.01, .05, 1.7, .03, dark)
  for (const y of [-.36, -.45, -.56]) { slab(.195, y, .04, .04, .022, .02, dark); slab(.212, y - .02, .045, .012, .03, .012, bright) }
}
