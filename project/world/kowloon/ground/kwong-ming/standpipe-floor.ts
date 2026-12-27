import * as T from 'three'
import { rod, random } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { brokenSlab, puddle, scrap, wad } from '../../../../components/props/ground'
import { canvasMap } from '../../../../materials/canvas-map'

// study-14, the floor before the taps. It is where Mei walks, so everything here lies flat enough to step on.
// Standpipe frame: +x is the viewer's left and +z runs away from the lane.

// Small white wall-tile mosaic, its grout black with use.
function mosaic() {
  const cols = 24, rows = 18, size = 32
  return canvasMap(cols * size, rows * size, c => {
    const r = random(151)
    c.fillStyle = '#4a4438'; c.fillRect(0, 0, cols * size, rows * size)
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const tone = 188 + Math.round((r() - .5) * 46), dot = x % 3 === 1
      c.fillStyle = `rgb(${tone},${tone - 4},${tone - 18})`
      c.fillRect(x * size + 2, y * size + 2, size - 4, size - 4)
      // Every third column carries a dark inset, the laid pattern.
      if (dot) { c.fillStyle = '#4f5146'; c.fillRect(x * size + 10, y * size + 9, 13, 14) }
      if (r() < .09) { c.fillStyle = 'rgba(88,62,34,.5)'; c.fillRect(x * size + 2, y * size + 2, size - 4, size - 4) }
      if (r() < .05) { c.strokeStyle = 'rgba(40,32,22,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x * size + r() * size, y * size); c.lineTo(x * size + r() * size, y * size + size); c.stroke() }
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * cols * size, y = r() * rows * size, R = 20 + r() * r() * 150, s = c.createRadialGradient(x, y, 0, x, y, R)
      s.addColorStop(0, 'rgba(66,48,26,.34)'); s.addColorStop(1, 'rgba(66,48,26,0)')
      c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
  })
}

// Brown-red screed worn through in places, with ragged edges.
function screed() {
  return canvasMap(512, 256, c => {
    const r = random(152)
    c.fillStyle = '#76493c'
    c.beginPath()
    const rim = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, k = .84 + r() * .16; return [256 + Math.cos(a) * 256 * k, 128 + Math.sin(a) * 128 * k] })
    for (let i = 0; i <= rim.length; i++) { const [x, y] = rim[i % rim.length], [nx, ny] = rim[(i + 1) % rim.length]; c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2) }
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 1500; i++) { c.fillStyle = ['rgba(36,22,16,.45)', 'rgba(176,140,122,.3)', 'rgba(96,88,78,.35)'][i % 3]; c.fillRect(r() * 512, r() * 256, 1 + r() * r() * 9, 1 + r() * r() * 7) }
    for (let i = 0; i < 20; i++) {
      const x = r() * 512, y = r() * 256, R = 15 + r() * 70, s = c.createRadialGradient(x, y, 0, x, y, R)
      s.addColorStop(0, i % 2 ? 'rgba(28,18,12,.55)' : 'rgba(122,112,98,.5)'); s.addColorStop(1, 'rgba(60,40,30,0)')
      c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
  })
}

export function standpipeFloor(g: T.Group) {
  const add = (from: number, id: string) => { for (const part of g.children.slice(from)) tag(part, id) }
  const flat = (w: number, d: number, x: number, y: number, z: number, material: T.Material) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), material)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, y, z)
    m.receiveShadow = true
    g.add(m)
  }
  let from = g.children.length
  const tiles = mosaic()
  flat(.6, .45, .6, .0165, -.42, new T.MeshStandardMaterial({ map: tiles, bumpMap: tiles, bumpScale: 1.6, roughness: .24, metalness: .12,
    emissive: '#ffffff', emissiveMap: tiles, emissiveIntensity: .03 }))
  const red = screed()
  flat(.95, .34, .7, .0125, -.77, new T.MeshStandardMaterial({ map: red, bumpMap: red, bumpScale: 1, transparent: true, depthWrite: false, roughness: .32, metalness: .1 }))
  // Black water lies where the ledge drains off at the doorway end.
  const black = puddle(.72, .5, 153, .8)
  black.position.set(1.45, .005, -.42)
  g.add(black)
  add(from, 'lane-standpipe-floor')

  // The flat slab in the foreground: cracked grey concrete with black wet patches and what has dropped on it.
  from = g.children.length
  const slab = brokenSlab(1.3, .44, .022, 154, '#8d877a', .38, .12)
  // Grey trowelled concrete with black water soaked into one end and along the near side.
  const skin = canvasMap(512, 512, c => {
    const q = random(168)
    c.fillStyle = '#6c6a62'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 130; i++) {
      const x = q() * 512, y = q() * 512, R = 8 + q() * q() * 110, s = c.createRadialGradient(x, y, 0, x, y, R)
      s.addColorStop(0, ['rgba(34,32,28,.6)', 'rgba(172,166,150,.32)', 'rgba(98,80,56,.3)', 'rgba(20,20,20,.45)'][i % 4]); s.addColorStop(1, 'rgba(100,96,88,0)')
      c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 2400; i++) { c.fillStyle = i % 2 ? 'rgba(28,26,22,.35)' : 'rgba(196,190,176,.3)'; c.fillRect(q() * 512, q() * 512, 1 + q() * 1.6, 1 + q() * 1.6) }
  })
  const finish = new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: 1.2, roughness: .36, metalness: .12 })
  // The lane's batching keeps one material a mesh, so the sides take the top's.
  slab.traverse(o => { if (o instanceof T.Mesh && Array.isArray(o.material)) { o.material = finish; o.geometry.clearGroups() } })
  slab.position.set(-.78, 0, -.84)
  g.add(slab)
  for (const [x, z, w, d, seed] of [[-.3, -.93, .42, .24, 155], [-1.2, -.78, .34, .3, 156]]) {
    const patch = puddle(w, d, seed, .7)
    patch.position.set(x, .0265, z)
    g.add(patch)
  }
  const top = .021
  const lay = (piece: T.Object3D, x: number, z: number, yaw = 0, y = top) => { piece.position.set(x, y, z); piece.rotation.y = yaw; g.add(piece) }
  // A screwed-up white wad of plaster and paper, with smaller crumbs round it.
  lay(wad(.052, '#d8d3c0', 157), -1.17, -.93, .7)
  lay(wad(.011, '#cfc9b6', 158), -.93, -1.0)
  lay(wad(.009, '#c4bca6', 159), -.5, -.99, 1.3)
  const r = random(160)
  for (let i = 0; i < 34; i++) lay(wad(.0025 + r() * r() * .006, ['#b9b19c', '#8a806c', '#d6d0bd'][i % 3], i + 161), -1.38 + r() * 1.2, -1.02 + r() * .34, r() * 6)
  lay(scrap('paper', 162), -.9, -1.06, .5, top + .003)
  lay(scrap('card', 163), -1.28, -1.02, -.4, top + .004)
  // A flat white splash of limewash.
  const lime = canvasMap(128, 128, c => {
    const q = random(164)
    c.fillStyle = 'rgba(226,222,206,.92)'
    c.beginPath()
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, k = 20 + q() * 30; c.lineTo(64 + Math.cos(a) * k, 64 + Math.sin(a) * k) }
    c.fill()
    for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(q() * 128, q() * 128, .8 + q() * 2.6, 0, 7); c.fill() }
  })
  flat(.12, .1, -1.33, .028, -.9, new T.MeshStandardMaterial({ map: lime, transparent: true, depthWrite: false, roughness: .7 }))
  // A broken piece of brown board lies along the back of the slab, and a pale rod along its near corner.
  const board = new T.Shape([[-.31, -.05], [-.1, -.066], [.16, -.048], [.31, -.056], [.27, .042], [.04, .058], [-.18, .044], [-.3, .052]].map(([x, z]) => new T.Vector2(x, z)))
  const tan = new T.Mesh(new T.ExtrudeGeometry(board, { depth: .008, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 1 }).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#76644c', roughness: .7 }))
  lay(tan, -.55, -.69, .05, top + .003)
  rod(g, [-.13, .0285, -1.02], [-.16, .0285, -.68], .0065, new T.MeshStandardMaterial({ color: '#cfc9b4', roughness: .5 }), 10)
  add(from, 'lane-standpipe-slab')

  // Black hose looped on the floor before the post, joined by a grey collar.
  from = g.children.length
  const loops: [number, number, number][][] = [
    [[.62, .02, -.6], [.42, .024, -.47], [.24, .03, -.5], [.08, .024, -.66], [-.02, .022, -.86], [-.1, .044, -1.02]],
    [[.56, .02, -.74], [.36, .022, -.62], [.2, .046, -.55], [.14, .022, -.4], [.24, .06, -.31], [.3, .2, -.3], [.36, .5, -.27]],
  ]
  for (const path of loops) for (const part of hose(g, path, .019, '#141417')) tag(part, 'lane-hoses')
  const collar = new T.MeshStandardMaterial({ color: '#9a9c94', roughness: .34, metalness: .65 })
  rod(g, [.205, .032, -.515], [.165, .031, -.555], .0245, collar, 16)
  rod(g, [.2, .032, -.52], [.19, .0318, -.53], .027, collar, 16)
  // The thick hose crosses the corner by the ledge, behind the wire basket and clear of the can.
  hose(g, [[1.93, .2, -.16], [1.83, .06, -.19], [1.66, .031, -.188], [1.49, .031, -.19], [1.36, .031, -.25], [1.12, .03, -.43], [.98, .03, -.7], [1.04, .03, -.98]], .029, '#111114', { joint: .34 })
  add(from, 'lane-hoses')

  // A thin riser holds the rail on this side, with its union near the floor.
  from = g.children.length
  const galv = new T.MeshStandardMaterial({ color: '#757a74', roughness: .4, metalness: .65 })
  rod(g, [.43, .01, -.26], [.43, .75, -.26], .0145, galv, 14)
  rod(g, [.43, .075, -.26], [.43, .125, -.26], .022, galv, 6)
  for (const y of [.068, .132]) rod(g, [.43, y - .006, -.26], [.43, y + .006, -.26], .0185, galv, 14)
  add(from, 'tap')

  // Behind the post: a red and white woven bag with a brown bundle on it, a lid and a hose.
  from = g.children.length
  const weave = canvasMap(256, 128, c => {
    const q = random(165)
    c.fillStyle = '#9c2a20'; c.fillRect(0, 0, 256, 128)
    for (let x = 14; x < 256; x += 44) { c.fillStyle = '#cfc8b2'; c.fillRect(x, 0, 11, 128); c.fillStyle = '#2f3e62'; c.fillRect(x + 15, 0, 4, 128) }
    for (let y = 0; y < 128; y += 4) for (let x = (y / 4 % 2) * 4; x < 256; x += 8) { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x, y, 4, 4) }
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(52,36,18,.35)'; c.fillRect(q() * 256, 128 - q() * q() * 128, 2 + q() * 7, 2 + q() * 5) }
  })
  const sack = new T.SphereGeometry(.11, 28, 18), p = sack.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / .11, y = p.getY(i) / .11, z = p.getZ(i) / .11
    const crease = 1 + .09 * Math.sin(x * 9 + y * 5) * Math.sin(z * 8 - y * 3)
    p.setXYZ(i, Math.sign(x) * Math.abs(x) ** .7 * .115 * crease, Math.max(-.55, y) * .09 * crease + .0495, Math.sign(z) * Math.abs(z) ** .7 * .08 * crease)
  }
  sack.computeVertexNormals()
  const bag = new T.Mesh(sack, new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: 1.5, roughness: .6,
    emissive: '#ffffff', emissiveMap: weave, emissiveIntensity: .06 }))
  lay(bag, -.36, .53, .3, .08)
  lay(wad(.058, '#5c4028', 166), -.35, .53, 1.1, .205)
  const enamel = new T.MeshStandardMaterial({ color: '#b9b4a0', roughness: .28, metalness: .2 })
  const lid = new T.Mesh(new T.LatheGeometry([[0, .03], [.02, .029], [.07, .022], [.105, .008], [.12, .012], [.125, .004], [.11, 0], [0, 0]].map(([x, y]) => new T.Vector2(x, y)), 32), enamel)
  lay(lid, -.31, .32, 0, .001)
  lay(wad(.012, '#2a2a28', 167), -.31, .32, 0, .028)
  add(from, 'lane-standpipe-bag')
  from = g.children.length
  hose(g, [[-.14, .11, .62], [-.28, .112, .43], [-.47, .03, .26], [-.52, .022, .1], [-.36, .022, .0], [-.14, .022, .04]], .018, '#151518')
  add(from, 'lane-hoses')
}
