// The sloped rice trays with their price slats, after P39: six plank trays on a panelled stand, a tin
// scoop and spilt grain. P39 shows the trays, heaps and slats. The joinery and grades of rice are inferred.
import { T, box, rod, place, random, canvasMap } from './kit'
import { art } from './art'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'

// Long grains lying every way, with the shadow between them.
const finishes = new Map<string, T.MeshStandardMaterial>()
function grain(tone: string) {
  let made = finishes.get(tone)
  if (made) return made
  const paint = (relief: boolean) => canvasMap(512, 384, c => {
    const s = random(61)
    c.fillStyle = relief ? '#404040' : '#8d846c'
    c.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 5200; i++) {
      const x = s() * 512, y = s() * 384, turn = s() * Math.PI
      for (const [dy, fill] of [[1.6, relief ? '#202020' : '#6a604a66'], [0, relief ? ['#a0a0a0', '#d0d0d0', '#f0f0f0'][i % 3] : [tone, '#f1ecdc', '#cfc7ad'][i % 3]]] as const) {
        c.fillStyle = fill
        c.beginPath()
        c.ellipse(x, y + dy, 5.4, 1.9, turn, 0, Math.PI * 2)
        c.fill()
      }
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  finishes.set(tone, made = new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: .9, roughness: .75 }))
  return made
}

// The surface of the rice in a tray: nearly level, poured into a cone towards the back and scooped at the front.
function surface(x: number, z: number, seed: number) {
  const cone = Math.max(0, 1 - Math.hypot(x / .14, (z + .012) / .096))
  const dip = Math.max(0, 1 - Math.hypot((x - .05 * Math.sin(seed * 2.3)) / .06, (z - .06) / .04))
  return .014 + .052 * cone ** .9 * (1 - .12 * cone ** 4) - .008 * dip + .0022 * Math.sin(x * 91 + seed) * Math.sin(z * 103 - seed) + .001 * Math.sin(x * 260) * Math.sin(z * 230 + seed)
}

export function riceTrays(g: T.Object3D, r: () => number) {
  const wood = reclaimed(2), rail = reclaimed(3), dark = '#2a1c10'

  // The stand: a panelled front between square legs, under the tipped trays.
  box(g, [.62, .36, -1.18], [.98, .6, .42], wood)
  for (const x of [.13, .45, .79, 1.11]) box(g, [x, .34, -.962], [.04, .68, .022], rail)
  for (const y of [.075, .64]) box(g, [.62, y, -.962], [1.02, .055, .016], rail)
  for (const x of [.135, 1.105]) for (const z of [-.985, -1.375]) box(g, [x, .03, z], [.055, .06, .055], dark)
  box(g, [.62, .675, -1.18], [1.04, .024, .46], rail)

  const tones = ['#ded7c0', '#e8e4d6', '#d6c9a4', '#e4ddc8', '#dcd6c4', '#ebe7da']
  const seedShape = new T.OctahedronGeometry(1, 0), spot = new T.Object3D()
  for (let i = 0; i < 6; i++) {
    const x = .24 + (i % 3) * .36, row = Math.floor(i / 3), z = -.99 - row * .24, y = .68 + row * .1
    // A plank tray tipped towards the buyer, with a worn front lip and nailed corners.
    const tray = place(g, new T.Group(), x, y + .045, z)
    tray.rotation.x = .34
    tray.scale.set(1.12, 1.25, 1.15)
    box(tray, [0, -.02, 0], [.32, .03, .23], wood)
    for (const e of [-1, 1]) box(tray, [e * .155, .012, 0], [.014, .056, .23], rail)
    for (const e of [-1, 1]) box(tray, [0, .012, e * .11], [.3, .056, .014], rail)
    for (const ex of [-.155, .155]) for (const ez of [-.103, .103]) rod(tray, [ex, .039, ez], [ex, .0425, ez], .003, '#3a352c', 8)

    const heap = new T.PlaneGeometry(.296, .206, 56, 40).rotateX(-Math.PI / 2), at = heap.attributes.position
    for (let j = 0; j < at.count; j++) at.setY(j, surface(at.getX(j), at.getZ(j), i))
    heap.computeVertexNormals()
    tray.add(new T.Mesh(heap, grain(tones[i])))
    // Loose grains stand proud of the pile and break up its outline.
    const loose = new T.InstancedMesh(seedShape, new T.MeshStandardMaterial({ color: tones[i], roughness: .6 }), 700), s = random(800 + i)
    for (let k = 0; k < 700; k++) {
      const px = (s() - .5) * .28, pz = (s() - .5) * .19
      spot.position.set(px, surface(px, pz, i) + .001, pz)
      spot.rotation.set((s() - .5) * .9, s() * 6.3, (s() - .5) * .9)
      spot.scale.set(.0036, .0012, .0013)
      spot.updateMatrix()
      loose.setMatrixAt(k, spot.matrix)
    }
    loose.raycast = () => {}
    tray.add(loose)

    if (i < 4) {
      const slat = place(g, new T.Group(), x + .09, y + .224, z - .03, -.1)
      slat.rotation.z = (r() - .5) * .14
      box(slat, [0, 0, -.004], [.056, .26, .006], '#c9b98e')
      place(slat, art('tag-' + (i + 1), .05, .25), 0, .002, 0)
    }
  }

  // A turned-handle tin scoop left in the front tray, and rice spilt along the frame.
  const tin = glossy({ color: '#9a9c94', side: T.DoubleSide }, .5)
  const scoop = place(g, new T.Group(), .34, .766, -.95, .7)
  scoop.rotation.z = .2
  place(scoop, new T.Mesh(new T.CylinderGeometry(.038, .034, .1, 16, 1, true, Math.PI, Math.PI), tin), 0, 0, 0).rotation.z = Math.PI / 2
  place(scoop, new T.Mesh(new T.CircleGeometry(.036, 16, Math.PI, Math.PI), tin), -.05, 0, 0, -Math.PI / 2)
  rod(scoop, [-.05, -.008, 0], [-.14, .012, 0], .011, '#6b4a2a', 10)
  rod(scoop, [-.14, .012, 0], [-.152, .015, 0], .015, '#6b4a2a', 10)
  const corn = new T.InstancedMesh(seedShape, new T.MeshStandardMaterial({ color: '#e2dcc4', roughness: .8 }), 420), q = random(622)
  for (let i = 0; i < 420; i++) {
    spot.position.set(.12 + q() * 1.04, .689, -.955 + q() * q() * .05)
    spot.rotation.set(0, q() * 6.3, 0)
    spot.scale.set(.0055, .0022, .0024)
    spot.updateMatrix()
    corn.setMatrixAt(i, spot.matrix)
  }
  g.add(corn)
}
