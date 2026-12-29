import * as T from 'three'
import { box, grime, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The parts of the lit shop panel in the lane that are not its picture or its steel case. Metres, facing +Z.
// In noodle-front.ts the latch reaches world x = .890. Leave 3 mm behind the case.
export const panelBack = .887
const post = panelBack - .91
const wall = panelBack - .97
const wide = .428, high = 1.008
// The retaining bead leaves a .415 by .995 opening. Allow for the hood when looking up the lane.
const printHeight = .95, printWidth = printHeight * 680 / 1600

// How far forward the acrylic stands at a point. It is trapped flat at its edges and has bowed and rippled
// from years of heat off the tubes, so a passing reflection bends across it.
function lie(x: number, y: number) {
  const held = (1 - (2 * x / wide) ** 8) * (1 - (2 * y / high) ** 8)
  return .033 + held * (.0012 + .0007 * Math.sin(y * 9.5 + x * 4) + .00035 * Math.sin(x * 37 - y * 6) * Math.sin(y * 23))
}

// A dull film of soot and grease that rain and a passing cloth have left unevenly. Bright is dull.
function film() {
  const map = canvasMap(128, 320, c => {
    const r = random(191)
    c.fillStyle = 'rgb(115,115,115)'; c.fillRect(0, 0, 128, 320)
    for (let i = 0; i < 90; i++) {
      const x = r() * 128, y = r() * 320, R = 4 + r() * r() * 40, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(200,200,200,.4)' : 'rgba(70,70,70,.5)'); g.addColorStop(1, 'rgba(115,115,115,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(190,190,190,.3)'; c.fillRect(r() * 128, r() * 60, 1, 20 + r() * r() * 200) }
    const foot = c.createLinearGradient(0, 250, 0, 320)
    foot.addColorStop(0, 'rgba(200,200,200,0)'); foot.addColorStop(1, 'rgba(200,200,200,.8)')
    c.fillStyle = foot; c.fillRect(0, 250, 128, 70)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  map.colorSpace = T.NoColorSpace
  return map
}

export function acrylicFace(picture: T.Texture) {
  const shape = new T.PlaneGeometry(wide, high, 24, 56), at = shape.attributes.position
  // Extend the edge colour under the bead, keeping the whole painted guide in the opening.
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    shape.attributes.uv.setXY(i, .5 + x / printWidth, .5 + y / printHeight)
    at.setZ(i, lie(x, y))
  }
  shape.computeVertexNormals()
  // It glows by itself and keeps a soft shine.
  return new T.Mesh(shape, new T.MeshStandardMaterial({ map: picture, color: '#5a5048', roughness: .62,
    roughnessMap: film(), emissive: '#ffd9ac', emissiveMap: picture, emissiveIntensity: .24 }))
}

// A strip laid along a run of points on the face, standing `lift` clear of the acrylic.
function ribbon(o: T.Object3D, from: [number, number], to: [number, number], width: number, lift: number, material: T.Material) {
  const dx = to[0] - from[0], dy = to[1] - from[1], long = Math.hypot(dx, dy)
  const shape = new T.PlaneGeometry(long, width, Math.max(2, Math.ceil(long / .008)), 1), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + long / 2, v = at.getY(i)
    const x = from[0] + (dx * u - dy * v) / long, y = from[1] + (dy * u + dx * v) / long
    at.setXYZ(i, x, y, lie(x, y) + lift)
  }
  shape.computeVertexNormals()
  o.add(new T.Mesh(shape, material))
}

// The crack in the lower corner and the brown parcel tape over it, where the picture has them.
// Positions are those of tools/signs/guide-lo-heung-chai.mjs, which draws 680 by 1600 pixels.
export function crackAndTape(o: T.Object3D) {
  const spot = (px: number, py: number): [number, number] => [(px / 680 - .5) * printWidth, (.5 - py / 1600) * printHeight]
  // The broken edges catch the light as a hair-thin pale line.
  const edge = new T.MeshStandardMaterial({ color: '#e8c590', roughness: .12, transparent: true, opacity: .4, depthWrite: false })
  const crack = [[672, 1333], [622, 1362], [590, 1356], [548, 1412], [505, 1430], [480, 1492], [455, 1586]]
  crack.slice(1).forEach(([px, py], i) => ribbon(o, spot(crack[i][0], crack[i][1]), spot(px, py), .0009, .00025, edge))

  const creases = canvasMap(256, 64, c => {
    const r = random(192)
    c.fillStyle = '#7d5226'; c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = i % 3 ? 'rgba(52,28,8,.35)' : 'rgba(214,166,104,.4)'
      c.beginPath(); c.ellipse(r() * 256, r() * 64, 2 + r() * 26, .6 + r() * 2.6, (r() - .5) * .9, 0, 7); c.fill()
    }
    c.fillStyle = 'rgba(40,22,8,.55)'; c.fillRect(0, 0, 256, 4); c.fillRect(0, 60, 256, 4)
  })
  const shape = new T.PlaneGeometry(.128, .034, 32, 6), at = shape.attributes.position, r = random(193)
  const torn = Array.from({ length: 14 }, () => (r() - .5) * .007)
  const [cx, cy] = spot(540, 1415), turn = -.72, cos = Math.cos(turn), sin = Math.sin(turn)
  for (let i = 0; i < at.count; i++) {
    let u = at.getX(i)
    const v = at.getY(i), end = u / .064, row = Math.round((v / .034 + .5) * 6)
    if (Math.abs(end) > .999) u += torn[row + (end > 0 ? 7 : 0)]
    const x = cx + u * cos - v * sin, y = cy + u * sin + v * cos
    // It has wrinkled, and one corner has let go.
    const loose = Math.max(0, end - .6) * Math.max(0, v / .017) * .007
    at.setXYZ(i, x, y, lie(x, y) + .0007 + .00035 * Math.abs(Math.sin(u * 170 + v * 90)) + loose)
  }
  shape.computeVertexNormals()
  o.add(new T.Mesh(shape, new T.MeshStandardMaterial({ map: creases, roughness: .24, transparent: true, opacity: .86,
    side: T.DoubleSide, emissive: '#ffb060', emissiveMap: creases, emissiveIntensity: .07 })))
}

// What holds the panel to the two window posts: four bent iron ears with coach screws, rust run down the posts
// from the lower pair, and rain held under the case.
export function panelFixings(o: T.Object3D) {
  // One bent strip per ear. The return sits just outside the 236 mm half-width of the case.
  const back = post + .0006
  const strip = new T.Shape()
  strip.moveTo(.237, .018)
  strip.lineTo(.237, back + .008)
  strip.absarc(.245, back + .008, .008, Math.PI, 1.5 * Math.PI, false)
  strip.lineTo(.269, back)
  strip.lineTo(.269, back + .004)
  strip.lineTo(.245, back + .004)
  strip.absarc(.245, back + .008, .004, 1.5 * Math.PI, Math.PI, true)
  strip.lineTo(.241, .018)
  strip.closePath()
  const ear = new T.ExtrudeGeometry(strip, { depth: .03, bevelEnabled: false, curveSegments: 4 })
  ear.rotateX(Math.PI / 2).translate(0, .015, 0)
  const iron = new T.MeshStandardMaterial({ color: '#634733', map: grime, metalness: .28, roughness: .67 })
  const head = new T.MeshStandardMaterial({ color: '#887360', map: grime, metalness: .48, roughness: .48 })
  // The lower right screw must sit below the latch at world y = 1.30.
  const lower = -.45
  for (const s of [-1, 1]) for (const y of [lower, .4]) {
    const part = new T.Mesh(ear, iron)
    part.rotation.z = s < 0 ? Math.PI : 0
    part.position.y = y
    o.add(part)
    const x = s * .256
    rod(o, [x, y, back + .0042], [x, y, back + .0058], .009, iron, 14)
    rod(o, [x, y, back + .006], [x, y, back + .011], .007, head, 6)
  }
  const stain = canvasMap(32, 192, c => {
    const r = random(83)
    for (let i = 0; i < 26; i++) {
      const x = 16 + (r() - .5) * r() * 26, long = 30 + r() * r() * 160
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(112,52,18,.6)'); run.addColorStop(1, 'rgba(112,52,18,0)')
      c.fillStyle = run; c.fillRect(x, 0, 1 + r() * 2.5, long)
    }
  })
  const run = new T.MeshStandardMaterial({ map: stain, roughness: .8, transparent: true, depthWrite: false })
  for (const s of [-1, 1]) {
    const mark = new T.Mesh(new T.PlaneGeometry(.022, .14), run)
    mark.position.set(s * .256, lower - .085, post + .0006)
    o.add(mark)
  }
  const water = new T.MeshPhongMaterial({ color: '#8a9290', transparent: true, opacity: .5, shininess: 120,
    specular: '#e8d8b8', depthWrite: false })
  const r = random(37)
  for (let i = 0; i < 7; i++) {
    const radius = .0024 + r() * .0016
    const bead = new T.Mesh(new T.SphereGeometry(radius, 8, 6, 0, Math.PI * 2, Math.PI / 3, Math.PI * 2 / 3), water)
    bead.scale.y = 1.4
    bead.position.set((i - 3 + r() - .5) * .058, -.5262 - radius * .7, .012 + r() * .022)
    o.add(bead)
  }
}

// The joint box on the wall behind, and the cable clipped up from it to where it passes into the wall.
export function leadIn(panel: T.Object3D) {
  // Keep the fittings relative to the render when adjusting the stand-off.
  const o = new T.Group()
  o.position.z = wall
  panel.add(o)
  const plastic = '#56564c', lid = '#626258', screw = '#8a7458', cable = '#191714', clip = '#7d7a6e'
  box(o, [.17, .705, .0117], [.07, .075, .022], plastic)
  box(o, [.17, .705, .0239], [.058, .063, .002], lid)
  for (const x of [-.022, .022]) rod(o, [.17 + x, .705, .0251], [.17 + x, .705, .0269], .004, screw, 8)
  // Screwed glands where the cable goes in and comes out.
  for (const [from, to] of [[.659, .6673], [.7427, .751]]) rod(o, [.17, from, .01], [.17, to, .01], .0095, cable, 8)
  wire(o, [[.17, .7515, .01], [.175, .84, .0075], [.171, .925, .0075], [.19, .955, .009], [.19, .993, .029],
    [.168, 1.002, .039], [.168, 1.002, .0185]], .006, cable)
  for (const [x, y] of [[.175, .84], [.171, .918]]) {
    box(o, [x, y, .0155], [.026, .008, .002], clip)
    for (const s of [-1, 1]) box(o, [x + s * .0105, y, .0074], [.005, .008, .0138], clip)
  }
  // A short sleeve through the render, packed round with cement.
  rod(o, [.168, 1.002, .0037], [.168, 1.002, .018], .011, '#7a766a', 12)
  rod(o, [.168, 1.002, .0003], [.168, 1.002, .0035], .022, '#8d877a', 9)
}
